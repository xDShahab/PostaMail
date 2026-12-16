import { lookup, resolveMx } from "node:dns/promises";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";
import { transaction, audit } from "../lib/store";
import { deliver } from "../lib/mail";
import type { Job } from "../lib/types";

export function isPublicIp(ip: string) {
  if (ip.includes(":")) return false; // Direct IPv6 is intentionally disabled until separately validated.
  const p = ip.split(".").map(Number); if (p.length !== 4 || p.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return !(p[0] === 0 || p[0] === 10 || p[0] === 127 || p[0] >= 224 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && (p[1] === 168 || p[1] === 0 || p[1] === 2)) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || (p[0] === 198 && (p[1] === 18 || p[1] === 19 || p[1] === 51)) || (p[0] === 203 && p[1] === 0 && p[2] === 113));
}
async function external(job: Job, recipient: string) {
  const domain = await transaction(db => db.domains.find(d => d.name === job.from.split("@")[1]));
  if (!domain) throw new Error("Sender domain no longer exists");
  const message = { from: job.from, to: recipient, subject: job.subject, text: job.text, messageId: `<${job.id}@${domain.name}>`, date: new Date(job.createdAt), attachments: job.attachments.map(a => ({ filename: a.filename, contentType: a.contentType, content: Buffer.from(a.content, "base64") })), dkim: { domainName: domain.name, keySelector: domain.selector, privateKey: domain.privateKey } };
  const relay = process.env.SMTP_RELAY_HOST;
  if (relay) {
    const transport = nodemailer.createTransport({ host: relay, port: Number(process.env.SMTP_RELAY_PORT || 587), secure: process.env.SMTP_RELAY_SECURE === "true", requireTLS: process.env.SMTP_RELAY_REQUIRE_TLS !== "false", auth: process.env.SMTP_RELAY_USER ? { user: process.env.SMTP_RELAY_USER, pass: process.env.SMTP_RELAY_PASSWORD } : undefined, connectionTimeout: 10000, socketTimeout: 20000, greetingTimeout: 10000 });
    const result = await transport.sendMail(message); if (!result.accepted.length) throw new Error("Relay rejected recipient"); return;
  }
  if (process.env.MAIL_ALLOW_DIRECT !== "true") throw new Error("External delivery disabled. Configure direct delivery or an SMTP relay.");
  const recipientDomain = recipient.split("@")[1];
  let mx: { priority: number; exchange: string }[];
  try { mx = await resolveMx(recipientDomain); } catch (e) { if ((e as NodeJS.ErrnoException).code === "ENODATA") mx = [{ priority: 0, exchange: recipientDomain }]; else throw e; }
  if (!mx.length) mx = [{ priority: 0, exchange: recipientDomain }];
  if (mx.some(m => !m.exchange || m.exchange === ".")) throw new Error("Recipient domain does not accept email (null MX)");
  let last: unknown;
  for (const target of mx.sort((a, b) => a.priority - b.priority).slice(0, 5)) {
    try {
      const addresses = await lookup(target.exchange, { all: true, family: 4 });
      if (!addresses.length || addresses.some(a => !isPublicIp(a.address))) throw new Error("MX resolves to a non-public network");
      const transport = nodemailer.createTransport({ host: addresses[0].address, port: 25, name: process.env.MAIL_HOSTNAME, tls: { servername: target.exchange, minVersion: "TLSv1.2" }, connectionTimeout: 10000, socketTimeout: 20000, greetingTimeout: 10000 });
      const result = await transport.sendMail(message); if (!result.accepted.length) throw new Error("Recipient rejected"); return;
    } catch (error) { last = error; }
  }
  throw last || new Error("No usable MX host");
}
export async function processOne() {
  const job = await transaction(db => {
    const now = Date.now(); const candidate = db.jobs.find(j => (j.status === "queued" && Date.parse(j.nextAttemptAt) <= now) || (j.status === "processing" && Date.parse(j.leaseUntil || "1970") <= now));
    if (!candidate) return null;
    const sender = db.mailboxes.find(b => b.id === candidate.mailboxId && b.enabled);
    if (Date.parse(candidate.expiresAt) <= now || !sender) { candidate.status = "failed"; candidate.error = sender ? "Message expired before delivery" : "Sender mailbox disabled"; return null; }
    candidate.status = "processing"; candidate.attempts++; candidate.leaseUntil = new Date(now + 600000).toISOString(); return structuredClone(candidate);
  });
  if (!job) return false;
  const errors: string[] = [];
  for (const recipient of job.to) {
    if (job.recipients[recipient] === "accepted") continue;
    try {
      const local = await transaction(db => {
        const domain = db.domains.find(d => d.name === recipient.split("@")[1]); if (!domain) return false;
        const box = db.mailboxes.find(b => b.address === recipient && b.enabled); if (!box) throw new Error("Unknown local recipient");
        deliver(db, box.id, { from: job.from, to: job.to, subject: job.subject, text: job.text, attachments: job.attachments, messageId: `<${job.id}@${domain.name}>` });
        const stored = db.jobs.find(j => j.id === job.id)!; stored.recipients[recipient] = "accepted"; return true;
      });
      if (!local) { await external(job, recipient); await transaction(db => { db.jobs.find(j => j.id === job.id)!.recipients[recipient] = "accepted"; }); }
    } catch (error) { errors.push(`${recipient}: ${error instanceof Error ? error.message : "Delivery failed"}`); }
  }
  await transaction(db => {
    const stored = db.jobs.find(j => j.id === job.id)!;
    if (errors.length) { stored.error = errors.join("; ").slice(0, 2000); stored.status = stored.attempts >= 5 ? "failed" : "queued"; stored.nextAttemptAt = new Date(Date.now() + Math.min(3600000, 30000 * 2 ** stored.attempts)).toISOString(); }
    else {
      stored.status = "accepted"; delete stored.error;
      if (!db.messages.some(m => m.folder === "sent" && m.messageId === job.id)) db.messages.unshift({ id: randomUUID(), mailboxId: job.mailboxId, folder: "sent", from: job.from, to: job.to, subject: job.subject, text: job.text, attachments: job.attachments, read: true, createdAt: new Date().toISOString(), messageId: job.id });
      audit(db, "message.accepted", `${job.to.length} recipient(s)`);
    }
    delete stored.leaseUntil;
  }); return true;
}
