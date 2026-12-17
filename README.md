# PostaMail

**English · [فارسی](README.fa.md)**

[Public project introduction](https://xdshahab.github.io/PostaMail-Web-App/) · [Administrator workspace on the reference server](https://185.252.84.194/app)

An open-source, self-hosted mail workspace built with Next.js, React and TypeScript. **All durable application and mail data is stored in JSON**: domains, mailbox password hashes, sessions, API keys, messages, base64 attachments, delivery jobs and audit events. There is no SQL database, Redis, Stalwart, Postfix or hosted control plane.

> **Development preview, not a production-ready public mail server.** Local SMTP, webmail and API delivery work and are covered by protocol and browser tests. Advanced spam filtering and further operational hardening remain in progress. Internet delivery also depends on the hosting network, PTR and sender reputation. See [SECURITY.md](SECURITY.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run locally

Requires Node.js 24 LTS (or a compatible newer Node release) and npm.

```sh
git clone https://github.com/xDShahab/PostaMail-Web-App.git
cd PostaMail-Web-App
npm ci
cp .env.example .env.local
npm run setup
npm run dev
```

PowerShell: use `Copy-Item .env.example .env.local` instead of `cp`. Setup prompts for an administrator email and a password of at least 12 characters. Password entry in this initial CLI is visible; use a private terminal. `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables are also supported for automation. No default administrator credentials are shipped.

Open **http://127.0.0.1:3000** for the public project landing page, then **http://127.0.0.1:3000/app** for the administrator workspace. In a separate terminal:

```sh
npm run mail
```

The mail process runs a receiving SMTP listener on `127.0.0.1:2525`, an authenticated submission listener on `127.0.0.1:2587`, and the persistent queue worker. Both processes must use the same `DATA_DIR` and filesystem. They load `.env.local` / `.env`. The web UI and API can enqueue messages while the worker is stopped; delivery resumes when it starts.

### Try a complete local flow

1. Add `example.test` in Domains. A test domain needs no public DNS for local delivery.
2. Create `hello@example.test` and `support@example.test` with separate mailbox passwords.
3. Compose a message from one mailbox to the other.
4. Open Delivery log, then Inbox. The worker writes the received message and a Sent copy.
5. Use the full mailbox address and its password to send via SMTP AUTH on port `2587`.
6. External applications can deliver an inbound test message to a local mailbox on port `2525`, without authentication. Nonlocal recipients are rejected on that listener.

The admin webmail currently manages all mailboxes. Separate end-user webmail login, IMAP and POP3 are not implemented.

## Included

- Public Persian single-page introduction with interactive product preview, installation commands and FAQ; administrator workspace at `/app`.
- Responsive light interface, original PostaMail logo, locally bundled Vazirmatn / Space Grotesk / JetBrains Mono fonts, request-driven skeleton loaders and reduced-motion support. See [visual identity](docs/BRAND.md).
- Domain and subdomain registration, generated 2048-bit RSA DKIM keys and DNS record checks.
- Mailbox creation, enable/disable, quota checks and password reset.
- Inbox, Sent, Trash, search, replies, read/unread and inbound attachment download.
- SMTP receiving and authenticated submission; unauthenticated relaying is denied.
- JSON-backed delivery queue with retry backoff, expiry, restart recovery and recipient progress.
- Domain-scoped API keys, revocation, per-mailbox sending limits and idempotent API requests.
- Local domain delivery; optional configured SMTP relay or explicitly enabled direct IPv4 MX delivery.
- Administrator sessions, scrypt password hashes, origin validation and bounded audit history.

HTML-only messages render in a sanitized, sandboxed iframe with a restrictive Content Security Policy. Scripts, forms, embedded frames and CSS network URLs are removed. Remote images are blocked until the reader explicitly enables them. CID raster attachments are supported for newly received messages. SMTP submission preserves HTML and attachments; the sending API supports optional HTML alongside plain text. Attachment composition in the web UI and templates are not implemented yet.

## Sending API

Create an active sender mailbox and an API key scoped to its domain. Keep the key on your application's backend.

```sh
curl http://127.0.0.1:3000/api/v1/messages \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -H 'Idempotency-Key: login-attempt-unique-id' \
  -H 'Content-Type: application/json' \
  --data '{"from":"hello@example.test","to":["support@example.test"],"subject":"Your login code","text":"Your code is 482193","expiresInMinutes":5}'
```

Returns HTTP `202` with `{ "id": "...", "status": "queued" }`. Check progress with:

```sh
curl 'http://127.0.0.1:3000/api/v1/messages?id=MESSAGE_ID' \
  -H 'Authorization: Bearer YOUR_API_KEY'
```

States: `queued`, `processing`, `accepted`, `failed`. `accepted` means all recipients were accepted by a local mailbox or the next SMTP server; it does **not** prove Inbox placement, reading or eventual delivery beyond a relay. Later bounce ingestion and signed delivery webhooks are not implemented. Repeating an idempotency key with the same sender and payload returns the same job. Reusing it for different recipients/subject/text returns `409`.

OTP generation and verification belong to the calling authentication service. `expiresInMinutes` prevents a job that has already expired when claimed from starting delivery; email is asynchronous and cannot retract a message already handed to a remote server.

## Configuration and public hosting

See [.env.example](.env.example). External delivery is disabled by default. Local delivery still works. For a relay set `SMTP_RELAY_HOST` and its credentials; for independent direct delivery set `MAIL_ALLOW_DIRECT=true`.

An eventual public deployment needs a real hostname, direct A/MX records, PTR configured by the host, SPF/DKIM/DMARC, TLS certificates and port 25 reachability. Standard submission uses 587. Set `SMTP_TLS_KEY` and `SMTP_TLS_CERT` before binding SMTP beyond loopback. `APP_URL` must match the browser's HTTPS origin and `COOKIE_SECURE=true` must be set behind a TLS reverse proxy. Preserve the actual Host header. DNS checks are diagnostics; they do not prove ownership or Internet deliverability.

Do not configure wildcard web proxies/CDN HTTP proxying for the SMTP host. Installing the source on a server does not configure DNS, TLS, firewall or sender reputation.

## Storage, backup and scale

`DATA_DIR/database.json` is private runtime data. It contains email bodies, attachments and DKIM private keys; never commit or serve it over HTTP. Passwords and API/session tokens are hashed. Protect the directory and backups as sensitive data.

Writers use a cross-process file lock, write to a unique JSON temporary file, fsync, atomic rename, and directory fsync on Linux. Failed transactions leave the previous database intact. Invalid JSON causes an error rather than resetting the database. Mail is acknowledged only after the transaction succeeds. The lock directory is transient coordination state, not a database.

For a consistent backup, stop both the web and mail processes, copy the data directory and private configuration to protected storage, then restart. Test restoration on a separate instance. Do not copy the JSON file while it is being rewritten using tools that ignore atomic rename semantics. Use one host, local storage and **one mail worker**. NFS, network filesystems and multi-host replicas are unsupported. This preview rewrites one JSON document on each transaction, including reads; it is intended for small installations, not large mail volumes.

## Development checks

```sh
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Browser tests launch an isolated application, SMTP service and temporary JSON database; they do not modify local preview accounts. They use installed Chrome by default. Set `PLAYWRIGHT_CHANNEL=msedge` to use Edge, or install a compatible browser. Screenshots are written to `artifacts/`. Test credentials are synthetic fixtures only.

## Static project website

The public landing can be exported independently to GitHub Pages. The complete webmail, SMTP and JSON backend continue running on your own server. See [Pages deployment](docs/PAGES.md) for the workflow and public dashboard URL variable.

## License and contributions

AGPL-3.0-only. See [LICENSE](LICENSE), [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Third-party dependencies retain their own licenses. There are no mandatory cloud subscriptions or outbound telemetry. The optional relay is controlled by the instance owner.

## Public SMTP

Public receiving uses port 25 with STARTTLS. Authenticated submission uses 587 with required STARTTLS before AUTH; set SMTP_IMPLICIT_PORT=465 for implicit TLS. MAIL_VERIFY_INBOUND=true evaluates SPF, DKIM and DMARC against the actual peer IP and original MIME. A DMARC reject failure is rejected before committing; quarantine failures go to Spam. This is sender authentication, not a complete spam filter. SIGHUP reloads renewed certificates without interrupting the worker. See deploy/postamail-cert-deploy.sh. MAIL_DNS_SERVERS optionally sets bounded recursive DNS resolution. Permanent SMTP 5xx recipient failures are terminal; accepted recipients are retained and are not resent.
