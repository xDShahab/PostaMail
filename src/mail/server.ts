import { SMTPServer, type SMTPServerSession } from "smtp-server";
import { simpleParser } from "mailparser";
import { randomUUID } from "node:crypto";
import { transaction, audit } from "../lib/store";
import { verifyPassword, AppError } from "../lib/security";
import { deliver, enqueue } from "../lib/mail";
import type { Attachment } from "../lib/types";
type Options = { submission: boolean; tls?: { key: Buffer; cert: Buffer }; allowInsecureLocal?: boolean };
function smtpError(message: string, responseCode = 550) { return Object.assign(new Error(message), { responseCode }); }
export function createMailServer(options: Options) {
  const connections = new Map<string, { count: number; until: number }>();
  return new SMTPServer({
    name: process.env.MAIL_HOSTNAME || "localhost", banner: "PostaMail JSON mail service", size: 10 * 1024 * 1024,
    authOptional: !options.submission, disabledCommands: options.submission ? [] : ["AUTH"],
    allowInsecureAuth: !!options.allowInsecureLocal, hideSTARTTLS: !options.tls, ...(options.tls || {}),
    onConnect(session, cb) {
      const now = Date.now(); for (const [key, value] of connections) if (value.until < now) connections.delete(key);
      const ip = session.remoteAddress; const entry = connections.get(ip) || { count: 0, until: now + 60000 }; entry.count++; connections.set(ip, entry);
      cb(entry.count > 30 || connections.size > 10000 ? smtpError("Too many connections", 421) : undefined);
    },
    onAuth(auth, _session, callback) {
      if (!auth.username || !auth.password) return callback(smtpError("Username and password required", 535));
      const username = auth.username.toLowerCase(); const password = auth.password;
      transaction(db => { const box = db.mailboxes.find(b => b.address === username && b.enabled); return box && verifyPassword(password, box.passwordHash) ? box.id : null; })
        .then(id => id ? callback(null, { user: id }) : callback(smtpError("Invalid credentials", 535))).catch(() => callback(smtpError("Storage unavailable", 451)));
    },
    onMailFrom(address, session, callback) {
      if (!options.submission) return callback();
      transaction(db => db.mailboxes.some(b => b.id === session.user && b.enabled && b.address === address.address.toLowerCase()))
        .then(ok => callback(ok ? undefined : smtpError("Sender is not authorized", 553))).catch(() => callback(smtpError("Storage unavailable", 451)));
    },
    onRcptTo(address, session, callback) {
      if (session.envelope.rcptTo.length >= 20) return callback(smtpError("Too many recipients", 452));
      if (options.submission && session.user) return callback();
      transaction(db => db.mailboxes.some(b => b.address === address.address.toLowerCase() && b.enabled))
        .then(ok => callback(ok ? undefined : smtpError("Unknown local recipient; relaying denied", 550))).catch(() => callback(smtpError("Storage unavailable", 451)));
    },
    onData(stream, session: SMTPServerSession, callback) {
      simpleParser(stream, { skipHtmlToText: false, skipImageLinks: true }).then(async parsed => {
        if (stream.sizeExceeded) throw smtpError("Message too large", 552);
        const attachments: Attachment[] = parsed.attachments.map(a => ({ id: randomUUID(), filename: a.filename || "attachment", contentType: a.contentType, size: a.size, content: a.content.toString("base64") }));
        const from = session.envelope.mailFrom ? session.envelope.mailFrom.address : "";
        const to = [...new Set(session.envelope.rcptTo.map(r => r.address.toLowerCase()))];
        await transaction(db => {
          if (options.submission) { enqueue(db, { mailboxId: String(session.user), to, subject: parsed.subject || "(no subject)", text: parsed.text || "", attachments }); }
          else {
            // The complete SMTP transaction is committed once, including all recipients.
            for (const recipient of to) {
              const box = db.mailboxes.find(b => b.address === recipient && b.enabled);
              if (!box) throw smtpError("Mailbox unavailable", 550);
              deliver(db, box.id, { from, to, subject: parsed.subject || "(no subject)", text: parsed.text || "", html: typeof parsed.html === "string" ? parsed.html : undefined, attachments, messageId: parsed.messageId });
            }
            audit(db, "message.received", `${to.length} local recipient(s)`);
          }
        });
      }).then(() => callback()).catch((error: AppError & { responseCode?: number }) => callback(smtpError(error.status === 429 ? "Submission rate exceeded" : error.message, error.responseCode || (error.status && error.status >= 450 && error.status <= 599 ? error.status : 451))));
    },
  });
}
