import { randomUUID } from "node:crypto";
import { transaction, audit } from "./store";
import { assert } from "./security";
import type { Database, Job, Message, Attachment } from "./types";
export function usedBytes(db: Database, mailboxId: string) { return db.messages.filter(m => m.mailboxId === mailboxId).reduce((n, m) => n + Buffer.byteLength(m.text) + Buffer.byteLength(m.html || "") + m.attachments.reduce((s, a) => s + a.size, 0), 0); }
export function deliver(db: Database, mailboxId: string, input: Pick<Message, "from" | "to" | "subject" | "text" | "html" | "attachments" | "messageId" | "replyTo" | "envelopeFrom" | "authentication">) {
  const box = db.mailboxes.find(b => b.id === mailboxId && b.enabled);
  assert(box, 550, "Mailbox unavailable");
  const size = Buffer.byteLength(input.text) + Buffer.byteLength(input.html || "") + input.attachments.reduce((s, a) => s + a.size, 0);
  assert(usedBytes(db, box.id) + size <= box.quotaMb * 1024 * 1024, 552, "Mailbox quota exceeded");
  db.messages.unshift({ ...input, id: randomUUID(), mailboxId, folder: input.authentication?.dmarc === "fail" && input.authentication.policy === "quarantine" ? "spam" : "inbox", read: false, createdAt: new Date().toISOString() });
}
export function enqueue(db: Database, input: {mailboxId: string; to: string[]; subject: string; text: string; html?: string; attachments?: Attachment[]; expiresInMinutes?: number; idempotencyKey?: string; apiKeyId?: string}) {
  const box = db.mailboxes.find(b => b.id === input.mailboxId && b.enabled);
  assert(box, 400, "صندوق فرستنده فعال نیست.");
  if (input.idempotencyKey) {
    const previous = db.jobs.find(j => j.idempotencyKey === input.idempotencyKey && j.apiKeyId === input.apiKeyId && j.mailboxId === input.mailboxId);
    if (previous) { assert(JSON.stringify(previous.to) === JSON.stringify(input.to) && previous.subject === input.subject && previous.text === input.text && previous.html === input.html, 409, "کلید تکرار برای پیام دیگری استفاده شده است."); return previous; }
  }
  const recent = db.jobs.filter(j => j.mailboxId === box.id && Date.parse(j.createdAt) > Date.now() - 3600000);
  assert(recent.length < Number(process.env.SEND_LIMIT_PER_HOUR || 100), 429, "سقف ارسال ساعتی این صندوق پر شده است.");
  const now = new Date().toISOString();
  const job: Job = { id: randomUUID(), mailboxId: box.id, from: box.address, to: [...new Set(input.to.map(v => v.toLowerCase()))], subject: input.subject, text: input.text, html: input.html, attachments: input.attachments || [], status: "queued", attempts: 0, nextAttemptAt: now, createdAt: now, expiresAt: new Date(Date.now() + (input.expiresInMinutes || 1440) * 60000).toISOString(), recipients: {}, idempotencyKey: input.idempotencyKey, apiKeyId: input.apiKeyId };
  db.jobs.unshift(job); audit(db, "message.queued", `${box.address} → ${job.to.length} recipient(s)`); return job;
}
export async function queueMessage(input: Parameters<typeof enqueue>[1]) { return transaction(db => enqueue(db, input)); }
