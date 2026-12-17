import "../lib/env";
import { readFile } from "node:fs/promises";
import { createMailServer } from "./server";
import { processOne } from "./worker";
const host = process.env.SMTP_BIND || "127.0.0.1";
const tls = process.env.SMTP_TLS_KEY && process.env.SMTP_TLS_CERT ? { key: await readFile(process.env.SMTP_TLS_KEY), cert: await readFile(process.env.SMTP_TLS_CERT) } : undefined;
if (host !== "127.0.0.1" && host !== "::1" && !tls) throw new Error("Public SMTP binding requires SMTP_TLS_KEY and SMTP_TLS_CERT");
if (process.env.SMTP_IMPLICIT_PORT && !tls) throw new Error("Implicit TLS submission requires SMTP_TLS_KEY and SMTP_TLS_CERT");
const inbound = createMailServer({ submission: false, tls });
const submission = createMailServer({ submission: true, tls, allowInsecureLocal: !tls && (host === "127.0.0.1" || host === "::1") });
const implicit = process.env.SMTP_IMPLICIT_PORT && tls ? createMailServer({ submission: true, tls, secure: true }) : undefined;
function serverError(label: string, error: Error) {
  console.error(`${label}:`, error.message);
  // A bad client TLS handshake must not change the process's eventual exit code.
  // Binding failures are fatal: systemd must not report a worker with no listener as healthy.
  if (["EADDRINUSE", "EACCES"].includes((error as NodeJS.ErrnoException).code || "")) process.exit(1);
}
inbound.on("error", error => serverError("Inbound SMTP", error));
submission.on("error", error => serverError("Submission SMTP", error));
implicit?.on("error", error => serverError("Implicit TLS SMTP", error));
inbound.listen(Number(process.env.SMTP_INBOUND_PORT || 2525), host, () => console.log(`Inbound SMTP listening on ${host}:${process.env.SMTP_INBOUND_PORT || 2525}`));
submission.listen(Number(process.env.SMTP_SUBMISSION_PORT || 2587), host, () => console.log(`Submission SMTP listening on ${host}:${process.env.SMTP_SUBMISSION_PORT || 2587}`));
implicit?.listen(Number(process.env.SMTP_IMPLICIT_PORT), host, () => console.log(`TLS submission listening on ${host}:${process.env.SMTP_IMPLICIT_PORT}`));
process.on("SIGHUP", () => { void (async () => { if (!process.env.SMTP_TLS_KEY || !process.env.SMTP_TLS_CERT) return; const context = { key: await readFile(process.env.SMTP_TLS_KEY), cert: await readFile(process.env.SMTP_TLS_CERT) }; for (const server of [inbound, submission, implicit]) server?.updateSecureContext(context); console.log("SMTP TLS certificate reloaded"); })().catch(error => console.error("TLS reload failed:", error.message)); });
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => { stopping = true; inbound.close(); submission.close(); implicit?.close(); });
while (!stopping) { try { await processOne(); } catch (error) { console.error("Queue worker:", error instanceof Error ? error.message : "Failed"); } await new Promise(resolve => setTimeout(resolve, 1500)); }
