import { Resolver } from "node:dns/promises";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import { transaction, audit } from "../lib/store";
import { deliver } from "../lib/mail";
import type { Job } from "../lib/types";
class DeliveryError extends Error { constructor(message: string, public permanent = false) { super(message); } }
function permanent(error: unknown) { return error instanceof DeliveryError ? error.permanent : Number((error as { responseCode?: number }).responseCode) >= 500; }
function resolver() { const dns = new Resolver({ timeout: 3000, tries: 2 }); if (process.env.MAIL_DNS_SERVERS) dns.setServers(process.env.MAIL_DNS_SERVERS.split(",").map(v => v.trim()).filter(Boolean)); return dns; }

export function isPublicIp(ip: string) {
  if (ip.includes(":")) return false; // Direct IPv6 is intentionally disabled until separately validated.
  const p = ip.split(".").map(Number); if (p.length !== 4 || p.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return !(p[0] === 0 || p[0] === 10 || p[0] === 127 || p[0] >= 224 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && (p[1] === 168 || p[1] === 0 || p[1] === 2)) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || (p[0] === 198 && (p[1] === 18 || p[1] === 19 || p[1] === 51)) || (p[0] === 203 && p[1] === 0 && p[2] === 113));
}
export async function deliverExternal(job: Job, recipient: string) {
  const domain = await transaction(db => db.domains.find(d => d.name === job.from.split("@")[1]));
  if (!domain) throw new DeliveryError("Sender domain no longer exists", true);
  const sender = await transaction(db => db.mailboxes.find(b => b.id === job.mailboxId && b.address === job.from));
  const message = { from: sender?.name ? { address: job.from, name: sender.name } : job.from, to: recipient, subject: job.subject, text: job.text, html: job.html, messageId: `<${job.id}@${domain.name}>`, date: new Date(job.createdAt), attachments: job.attachments.map(a => ({ filename: a.filename, contentType: a.contentType, content: Buffer.from(a.content, "base64") })), dkim: { domainName: domain.name, keySelector: domain.selector, privateKey: domain.privateKey } };
  const relay = process.env.SMTP_RELAY_HOST;
  if (relay) {
    const transport = nodemailer.createTransport({ host: relay, port: Number(process.env.SMTP_RELAY_PORT || 587), secure: process.env.SMTP_RELAY_SECURE === "true", requireTLS: process.env.SMTP_RELAY_REQUIRE_TLS !== "false", auth: process.env.SMTP_RELAY_USER ? { user: process.env.SMTP_RELAY_USER, pass: process.env.SMTP_RELAY_PASSWORD } : undefined, connectionTimeout: 10000, socketTimeout: 20000, greetingTimeout: 10000 });
    const result = await transport.sendMail(message); if (!result.accepted.length) throw new Error("Relay rejected recipient"); return;
  }
  if (process.env.MAIL_ALLOW_DIRECT !== "true") throw new Error("External delivery disabled. Configure direct delivery or an SMTP relay.");
  const recipientDomain = recipient.split("@")[1];
  const dns = resolver();
  let mx: { priority: number; exchange: string }[];
  try { mx = await dns.resolveMx(recipientDomain); } catch (e) { if ((e as NodeJS.ErrnoException).code === "ENODATA") mx = [{ priority: 0, exchange: recipientDomain }]; else if ((e as NodeJS.ErrnoException).code === "ENOTFOUND") throw new DeliveryError("Recipient domain does not exist", true); else throw e; }
  if (!mx.length) mx = [{ priority: 0, exchange: recipientDomain }];
  if (mx.some(m => !m.exchange || m.exchange === ".")) throw new DeliveryError("Recipient domain does not accept email (null MX)", true);
  let last: unknown;
  for (const target of mx.sort((a, b) => a.priority - b.priority).slice(0, 5)) {
    try {
      const addresses = await dns.resolve4(target.exchange);
      if (!addresses.length || addresses.some(a => !isPublicIp(a))) throw new DeliveryError("MX resolves to a non-public network", true);
      const transport = nodemailer.createTransport({ host: addresses[0], port: 25, name: process.env.MAIL_HOSTNAME, requireTLS: process.env.SMTP_REQUIRE_TLS_OUTBOUND === "true", tls: { servername: target.exchange, minVersion: "TLSv1.2" }, connectionTimeout: 10000, socketTimeout: 20000, greetingTimeout: 10000 });
      const result = await transport.sendMail(message); if (!result.accepted.length) throw new Error("Recipient rejected"); return;
    } catch (error) { if (permanent(error)) throw error; last = error; }
  }
  throw last || new Error("No usable MX host");
}
export async function processOne() {
  const job = await transaction(db => {
    const now = Date.now(); const candidate = db.jobs.find(j => (j.status === "queued" && Date.parse(j.nextAttemptAt) <= now) || (j.status === "processing" && Date.parse(j.leaseUntil || "1970") <= now));
    if (!candidate) return null;
    const sender = db.mailboxes.find(b => b.id === candidate.mailboxId && b.enabled);
    if (Date.parse(candidate.expiresAt) <= now || !sender) { candidate.status = "failed"; candidate.error = sender ? "Message expired before delivery" : "Sender mailbox disabled"; for (const recipient of candidate.to) if (!candidate.recipients[recipient]) candidate.recipients[recipient] = "failed"; return null; }
    candidate.status = "processing"; candidate.attempts++; candidate.leaseUntil = new Date(now + 600000).toISOString(); return structuredClone(candidate);
  });
  if (!job) return false;
  for (const recipient of job.to) {
    if (job.recipients[recipient]) continue;
    try {
      if (Date.now() >= Date.parse(job.expiresAt)) throw new DeliveryError("Message expired before recipient delivery", true);
      const local = await transaction(db => {
        const domain = db.domains.find(d => d.name === recipient.split("@")[1]); if (!domain) return false;
        const box = db.mailboxes.find(b => b.address === recipient && b.enabled); if (!box) throw new DeliveryError("Unknown local recipient", true);
        deliver(db, box.id, { from: job.from, to: job.to, subject: job.subject, text: job.text, html: job.html, attachments: job.attachments, messageId: `<${job.id}@${domain.name}>` });
        const stored = db.jobs.find(j => j.id === job.id)!; stored.recipients[recipient] = "accepted"; return true;
      });
      if (!local) { await deliverExternal(job, recipient); await transaction(db => { const stored = db.jobs.find(j => j.id === job.id)!; stored.recipients[recipient] = "accepted"; if (stored.recipientErrors) delete stored.recipientErrors[recipient]; }); }
    } catch (error) { await transaction(db => { const stored = db.jobs.find(j => j.id === job.id)!; stored.recipientErrors ||= {}; stored.recipientErrors[recipient] = (error instanceof Error ? error.message : "Delivery failed").slice(0, 1000); if (permanent(error)) stored.recipients[recipient] = "failed"; }); }
  }
  await transaction(db => {
    const stored = db.jobs.find(j => j.id === job.id)!;
    if (stored.attempts >= 5) for (const recipient of stored.to) if (!stored.recipients[recipient]) stored.recipients[recipient] = "failed";
    const pending = stored.to.some(recipient => !stored.recipients[recipient]);
    const rejected = stored.to.some(recipient => stored.recipients[recipient] === "failed");
    stored.status = pending ? "queued" : rejected ? "failed" : "accepted";
    if (pending || rejected) stored.error = Object.entries(stored.recipientErrors || {}).map(([address, reason]) => `${address}: ${reason}`).join("; ").slice(0, 2000);
    else delete stored.error;
    if (pending) stored.nextAttemptAt = new Date(Date.now() + Math.min(3600000, 30000 * 2 ** stored.attempts)).toISOString();
    if (!pending) {
      if (Object.values(stored.recipients).includes("accepted") && !db.messages.some(m => m.folder === "sent" && m.messageId === job.id)) db.messages.unshift({ id: randomUUID(), mailboxId: job.mailboxId, folder: "sent", from: job.from, to: job.to, subject: job.subject, text: job.text, html: job.html, attachments: job.attachments, read: true, createdAt: new Date().toISOString(), messageId: job.id });
      audit(db, `message.${stored.status}`, `${Object.values(stored.recipients).filter(v => v === "accepted").length}/${job.to.length} recipient(s) accepted`);
    }
    delete stored.leaseUntil;
  }); return true;
}
