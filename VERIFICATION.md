# Verification

Verified locally on Windows with Node.js 24 and installed Chrome:

- TypeScript check passed.
- 16 core/protocol tests passed: password hashing, origin validation, domain validation, concurrent JSON writes, rollback/corruption behavior, actual SMTP receive with MIME attachment, relay denial, authentication and sender checks, queued local delivery, API enqueue idempotency, expired lease recovery, expired message handling, external delivery disabled behavior, disabled mailbox rejection, private MX address blocking, and JSON-only durable files.
- Production build passed without filesystem tracing warnings after excluding runtime data from tracing.
- Browser journey passed against an isolated Next.js/SMTP instance and temporary JSON database: login, create domain and mailbox, compose and receive a local message, receive SMTP with an attachment, create scoped API key, idempotent API submission, unauthorized sender rejection, message status polling, unauthenticated admin API denial and foreign-origin rejection.
- Browser layout checks passed at widths 1440, 1024, 768, 390 and 360 with no document overflow. Desktop/mobile screenshots were inspected; mobile navigation was checked after its transition completed.

No live Internet mail delivery or Gmail/Outlook Inbox placement has been verified. See README and SECURITY for remaining limitations. Deployment health is checked separately for the installed instance; installing a web service is not validation of public SMTP deliverability.
