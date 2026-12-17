# Verification

Verified locally on Windows with Node.js 24 and installed Chrome:

- TypeScript check passed.
- 27 core/protocol/security tests passed: the original persistence and SMTP checks, plus safe HTML rendering, active-content removal, blocked remote images, CID raster attachments, fatal bind-error handling, validated STARTTLS, implicit TLS, inbound SPF/DKIM/DMARC, DMARC reject behavior, permanent recipient failure handling, and DKIM-signed outbound MIME interoperability.
- Production build passed without filesystem tracing warnings after excluding runtime data from tracing.
- Browser journey passed against an isolated Next.js/SMTP instance and temporary JSON database: login, create domain and mailbox, compose and receive a local message, receive SMTP with an attachment, display an HTML-only email in a sandboxed iframe, block scripts and remote images, create scoped API key, idempotent API submission, unauthorized sender rejection, message status polling, unauthenticated admin API denial and foreign-origin rejection.
- Browser layout checks passed at widths 1440, 1024, 768, 390 and 360 with no document overflow. Desktop/mobile screenshots were inspected; mobile navigation was checked after its transition completed.

Also verified on Ubuntu 24.04 with Node.js 22: production build, the core/protocol suite as the unprivileged service account, systemd startup, secure administrator login, and actual local queue delivery between the deployed web and mail processes. The deployed data directory and JSON document are restricted to their service owner. Public HTTPS is served by Nginx with a trusted IP certificate and an independent hourly renewal timer.

## Live Internet checks — 2026-12-17

- DNS records for defenderx.ir, shahabsanei.ir and mallyaragent.ir resolve with valid MX, SPF, DKIM and DMARC. DKIM public keys match the instance's actual signing keys.
- Inbound receiving is reachable on public port 25. An actual external service message arrived at info@defenderx.ir and its HTML-only body was verified in the live browser after the rendering fix.
- A separate network sent a DKIM-signed diagnostic over validated STARTTLS to the public receiving listener. The received JSON message shows DKIM pass and DMARC pass. SPF fail in this intentionally external-source test is expected; aligned DKIM authenticates the message.
- Public authenticated submission was verified over port 587 STARTTLS and port 465 implicit TLS with certificate hostname validation enabled.
- An authenticated SMTP test and an HTTPS API test from info@defenderx.ir were both accepted by the external destination in their first queue attempts. Temporary test access was revoked afterwards.
- [Mail-Tester report](https://mail-tester.com/test-7r7qp7z63): SMTP test score 8.9/10; SPF pass, valid DKIM signature, DMARC pass, not blocklisted. The report flags mismatching reverse DNS and a missing SPF record for the HELO hostname. This score is a point-in-time diagnostic, not an Inbox-placement guarantee.
- Remaining infrastructure work: the host must set PTR for 185.252.84.194 to mail.defenderx.ir. Its current value is host.sindad.net and does not forward-resolve to this server IP. Adding a PTR record inside an ordinary domain's Arvan DNS zone does not change the IP owner's reverse zone.

Gmail was tested against the owner-authorized connected Gmail account on 2026-12-17. The first message was accepted by Gmail, but its actual Gmail label was SPAM. Gmail Authentication-Results showed SPF pass, DKIM pass and DMARC pass, and the receiving hop used TLS 1.3. A second message after the redesign deployment was sent over validated public SMTP submission (587 STARTTLS), processed by the production worker and observed with Gmail label INBOX. Its From header carried the mailbox display name, it included plain text and HTML alternatives, and Gmail recorded SPF pass, DKIM pass, DMARC pass and TLS 1.3. No Gmail labels, contacts or allowlists were changed. This is a point-in-time result for one recipient; it does not prove that the formatting change alone caused the different classification or establish future placement. Authentication alone does not establish Inbox placement. Outlook testing was canceled by the user. See README and SECURITY for further operational limitations.

## Interface redesign

- Public landing page at `/`, administrator workspace at `/app`, transparent PostaMail logo and locally hosted fonts.
- Three browser tests passed: interactive landing tabs, FAQ and navigation; real pending-request skeleton; full SMTP/API/webmail journey with HTML isolation.
- Landing overflow checks passed at 1440, 1024, 768, 390, 360 and 320 pixels. Workspace checks passed at 1440, 1024, 768, 390 and 360 pixels.
- Desktop landing, login, workspace and mobile screenshots inspected. Motion respects reduced-motion preference. The outbound relay test also verifies the mailbox display name in the signed From header.

- Production redesign deployed on Ubuntu; both services and certificate timer active. All 27 protocol tests passed again as the unprivileged service account. Public HTTPS landing, administrator login at /app, optimized image/static requests and responsive widths passed a live browser smoke test with no browser errors or failed same-origin requests. GitHub CI for redesign commit 8d735a5 passed.

## Contextual help and static website

- Every administrator section includes a keyboard-accessible expandable guide with three steps, examples and relevant limitations. The browser journey opens and verifies all seven guides before testing domain/mailbox creation, SMTP and API.
- Persian documentation is provided in README.fa.md and linked from the English README.
- A separate static Next.js export reuses the landing component at sites/pages. Local browser verification served it under /PostaMail/ after the repository rename: interactive domain preview, logo and all loaded assets passed; the administrator link resolves to the production HTTPS /app URL and the 360px layout has no document overflow.
- GitHub Pages is configured for Actions deployment. The dashboard URL is a public repository variable; server secrets and runtime JSON are not exported.
