import "../lib/env";
import { readFile } from "node:fs/promises";
import { createMailServer } from "./server";
import { processOne } from "./worker";
const host = process.env.SMTP_BIND || "127.0.0.1";
const tls = process.env.SMTP_TLS_KEY && process.env.SMTP_TLS_CERT ? { key: await readFile(process.env.SMTP_TLS_KEY), cert: await readFile(process.env.SMTP_TLS_CERT) } : undefined;
if (host !== "127.0.0.1" && host !== "::1" && !tls) throw new Error("Public SMTP binding requires SMTP_TLS_KEY and SMTP_TLS_CERT");
const inbound = createMailServer({ submission: false, tls });
const submission = createMailServer({ submission: true, tls, allowInsecureLocal: !tls && (host === "127.0.0.1" || host === "::1") });
inbound.on("error", error => { console.error("Inbound SMTP:", error.message); process.exitCode = 1; });
submission.on("error", error => { console.error("Submission SMTP:", error.message); process.exitCode = 1; });
inbound.listen(Number(process.env.SMTP_INBOUND_PORT || 2525), host, () => console.log(`Inbound SMTP listening on ${host}:${process.env.SMTP_INBOUND_PORT || 2525}`));
submission.listen(Number(process.env.SMTP_SUBMISSION_PORT || 2587), host, () => console.log(`Submission SMTP listening on ${host}:${process.env.SMTP_SUBMISSION_PORT || 2587}`));
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => { stopping = true; inbound.close(); submission.close(); });
while (!stopping) { try { await processOne(); } catch (error) { console.error("Queue worker:", error instanceof Error ? error.message : "Failed"); } await new Promise(resolve => setTimeout(resolve, 1500)); }
