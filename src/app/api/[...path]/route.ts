import { NextRequest, NextResponse } from "next/server";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { z } from "zod";
import { transaction, audit } from "@/lib/store";
import { AppError, assert, digest, guardOrigin, hashPassword, secret, verifyPassword } from "@/lib/security";
import { domainName, mailInput, password } from "@/lib/validation";
import { checkDns, records, connectionSettings, serverDiagnostics } from "@/lib/dns";
import { enqueue, usedBytes } from "@/lib/mail";
import type { Database } from "@/lib/types";
import { emailDocument } from "@/lib/email-html";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function admin(request: NextRequest, db: Database) { const token = request.cookies.get("mail_session")?.value; assert(token && db.sessions.some(s => s.hash === digest(token) && Date.parse(s.expiresAt) > Date.now()), 401, "ابتدا وارد حساب مدیر شوید."); }
async function body(request: NextRequest) { const raw = await request.text(); assert(Buffer.byteLength(raw) < 700000, 413, "حجم درخواست بیش از حد مجاز است."); try { return JSON.parse(raw); } catch { throw new AppError(400, "JSON نامعتبر است."); } }
async function handle(request: NextRequest) {
  try {
    const route = request.nextUrl.pathname.replace(/^\/api\//, "");
    if (route === "session" && request.method === "GET") return NextResponse.json(await transaction(db => { const token = request.cookies.get("mail_session")?.value; return { configured: !!db.admin, authenticated: !!token && db.sessions.some(s => s.hash === digest(token) && Date.parse(s.expiresAt) > Date.now()) }; }));
    if (route === "login" && request.method === "POST") {
      guardOrigin(request); const input = z.object({ email: z.email(), password: z.string().max(128) }).parse(await body(request)); const token = secret();
      const result = await transaction(db => {
        const key = "admin"; const attempt = db.loginAttempts[key];
        if (attempt && attempt.until > Date.now() && attempt.count >= 10) return { error: "تعداد تلاش‌ها زیاد است. ۱۵ دقیقه دیگر دوباره امتحان کنید.", status: 429 };
        if (!db.admin || input.email.toLowerCase() !== db.admin.email.toLowerCase() || !verifyPassword(input.password, db.admin.passwordHash)) {
          db.loginAttempts[key] = { count: attempt && attempt.until > Date.now() ? attempt.count + 1 : 1, until: attempt && attempt.until > Date.now() ? attempt.until : Date.now() + 900000 };
          return { error: "ایمیل یا رمز عبور درست نیست.", status: 401 };
        }
        delete db.loginAttempts[key]; db.sessions = db.sessions.filter(s => Date.parse(s.expiresAt) > Date.now()).slice(-19); db.sessions.push({ hash: digest(token), expiresAt: new Date(Date.now() + 86400000).toISOString() }); audit(db, "login", "Administrator signed in"); return { status: 200 };
      });
      if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status });
      const response = NextResponse.json({ ok: true }); response.cookies.set("mail_session", token, { httpOnly: true, sameSite: "strict", secure: process.env.COOKIE_SECURE === "true", maxAge: 86400, path: "/" }); return response;
    }
    if (route === "v1/messages") {
      const auth = request.headers.get("authorization")?.replace(/^Bearer /, ""); assert(auth, 401, "API key required");
      const data = request.method === "POST" ? mailInput.extend({ from: z.email() }).omit({ mailboxId: true }).parse(await body(request)) : null;
      const result = await transaction(db => {
        const key = db.apiKeys.find(k => k.hash === digest(auth)); assert(key, 401, "Invalid API key"); key.lastUsedAt = new Date().toISOString();
        if (request.method === "GET") { const job = db.jobs.find(j => j.id === request.nextUrl.searchParams.get("id") && j.apiKeyId === key.id); assert(job, 404, "Message not found"); return { id: job.id, status: job.status, error: job.error, recipients: job.recipients }; }
        assert(data, 405, "Method not allowed"); const domain = db.domains.find(d => d.id === key.domainId); const box = db.mailboxes.find(b => b.address === data.from.toLowerCase() && b.address.split("@")[1] === domain?.name); assert(box, 403, "Sender not permitted");
        const idem = request.headers.get("idempotency-key") || undefined; assert(!idem || idem.length <= 200, 400, "Idempotency key too long");
        const job = enqueue(db, { ...data, mailboxId: box.id, apiKeyId: key.id, idempotencyKey: idem }); return { id: job.id, status: job.status };
      }); return NextResponse.json(result, { status: data ? 202 : 200 });
    }
    if (request.method === "POST") guardOrigin(request);
    if (route === "messages/body" && request.method === "GET") {
      const message = await transaction(db => { admin(request, db); const msg = db.messages.find(m => m.id === request.nextUrl.searchParams.get("id")); assert(msg, 404, "پیام پیدا نشد."); return msg; });
      return NextResponse.json({ html: emailDocument(message.html || "", message.attachments, request.nextUrl.searchParams.get("remote") === "true") }, { headers: { "Cache-Control": "no-store" } });
    }
    if (route === "state" && request.method === "GET") return NextResponse.json(await transaction(db => {
      admin(request, db); return { admin: db.admin?.email, domains: db.domains.map(({ privateKey, ...d }) => ({ ...d, records: records({ ...d, privateKey }) })), mailboxes: db.mailboxes.map(({ passwordHash: _, ...m }) => ({ ...m, usedBytes: usedBytes(db, m.id) })), messages: db.messages.map(({ html, ...m }) => ({ ...m, hasHtml: !!html })), jobs: db.jobs.map(({ attachments: _, ...j }) => j), apiKeys: db.apiKeys.map(({ hash: _, ...k }) => k), audit: db.audit.slice(0, 30), hostname: process.env.MAIL_HOSTNAME || "localhost", connection: connectionSettings(), transport: process.env.SMTP_RELAY_HOST ? "relay" : process.env.MAIL_ALLOW_DIRECT === "true" ? "direct" : "local-only" };
    }));
    assert(request.method === "POST", 404, "مسیر پیدا نشد."); const input = await body(request);
    if (route === "server/check") { await transaction(db => admin(request, db)); return NextResponse.json(await serverDiagnostics()); }
    if (route === "dns/check") {
      const domain = await transaction(db => { admin(request, db); const d = db.domains.find(d => d.id === input.id); assert(d, 404, "دامنه پیدا نشد."); return d; });
      const result = await checkDns(domain); await transaction(db => { admin(request, db); const d = db.domains.find(d => d.id === domain.id); if (d) d.dns = result; }); return NextResponse.json(result);
    }
    const result = await transaction(db => {
      admin(request, db);
      if (route === "logout") { const hash = digest(request.cookies.get("mail_session")!.value); db.sessions = db.sessions.filter(s => s.hash !== hash); return { ok: true }; }
      if (route === "domains") {
        const name = domainName.parse(input.name); assert(!db.domains.some(d => d.name === name), 409, "این دامنه قبلاً اضافه شده است.");
        const keys = generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
        db.domains.push({ id: randomUUID(), name, createdAt: new Date().toISOString(), selector: "mail", publicKey: keys.publicKey.replace(/-----[^-]+-----|\s/g, ""), privateKey: keys.privateKey }); audit(db, "domain.created", name); return { ok: true };
      }
      if (route === "mailboxes") {
        const value = z.object({ domainId: z.string().uuid(), local: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{0,63}$/), name: z.string().trim().min(1).max(100), password, quotaMb: z.coerce.number().int().min(10).max(102400).default(1024) }).parse(input);
        const domain = db.domains.find(d => d.id === value.domainId); assert(domain, 404, "دامنه پیدا نشد."); const address = `${value.local}@${domain.name}`; assert(!db.mailboxes.some(b => b.address === address), 409, "این صندوق از قبل وجود دارد.");
        db.mailboxes.push({ id: randomUUID(), address, name: value.name, passwordHash: hashPassword(value.password), enabled: true, quotaMb: value.quotaMb, createdAt: new Date().toISOString() }); audit(db, "mailbox.created", address); return { ok: true };
      }
      if (route === "mailboxes/update") { const value = z.object({ id: z.string().uuid(), enabled: z.boolean().optional(), password: password.optional() }).parse(input); const box = db.mailboxes.find(b => b.id === value.id); assert(box, 404, "صندوق پیدا نشد."); if (value.enabled !== undefined) box.enabled = value.enabled; if (value.password) box.passwordHash = hashPassword(value.password); audit(db, "mailbox.updated", box.address); return { ok: true }; }
      if (route === "messages/send") { const value = mailInput.parse(input); const job = enqueue(db, value); return { id: job.id, status: job.status }; }
      if (route === "messages/update") { const value = z.object({ id: z.string().uuid(), read: z.boolean().optional(), folder: z.enum(["inbox", "sent", "trash", "drafts", "spam"]).optional() }).parse(input); const msg = db.messages.find(m => m.id === value.id); assert(msg, 404, "پیام پیدا نشد."); if (value.read !== undefined) msg.read = value.read; if (value.folder) msg.folder = value.folder; return { ok: true }; }
      if (route === "keys") { const value = z.object({ name: z.string().min(1).max(80), domainId: z.string().uuid() }).parse(input); assert(db.domains.some(d => d.id === value.domainId), 404, "دامنه پیدا نشد."); const token = `jm_${secret()}`; db.apiKeys.push({ id: randomUUID(), ...value, hash: digest(token), prefix: token.slice(0, 10), createdAt: new Date().toISOString() }); audit(db, "key.created", value.name); return { token }; }
      if (route === "keys/revoke") { db.apiKeys = db.apiKeys.filter(k => k.id !== input.id); audit(db, "key.revoked", "API key revoked"); return { ok: true }; }
      throw new AppError(404, "مسیر پیدا نشد.");
    });
    const response = NextResponse.json(result); if (route === "logout") response.cookies.delete("mail_session"); return response;
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message || "داده نامعتبر است." }, { status: 400 });
    if (error instanceof AppError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Request failed:", error instanceof Error ? error.message : "unknown"); return NextResponse.json({ error: "عملیات انجام نشد. گزارش سرویس را بررسی کنید." }, { status: 500 });
  }
}
export { handle as GET, handle as POST };
