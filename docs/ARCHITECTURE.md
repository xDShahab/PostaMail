# JSON mail engine architecture

## Processes

The Next.js server exposes the admin interface and HTTP sending API. An independent TypeScript process hosts receiving SMTP, authenticated submission SMTP and a queue loop. Both coordinate through `proper-lockfile` and the same JSON document. `smtp-server` handles SMTP protocol framing; `mailparser` parses MIME; `nodemailer` generates outgoing MIME and DKIM signatures. These are protocol libraries, not external mail engines or databases.

`src/lib/store.ts` owns persistence. It uses a restricted directory, transaction-scoped lock, JSON serialization, a uniquely named temporary JSON document, file fsync, atomic rename and Linux directory fsync. No secret values belong in source control. The schema version is checked before modifying data. Schema migration tooling is not yet implemented.

## SMTP boundaries

- Inbound listener: no AUTH, accepts only existing enabled local recipients, never relays external recipients. Envelope recipients determine delivery. It is not a trusted submission endpoint.
- Submission listener: requires mailbox username/password, restricts envelope sender to that mailbox, queues delivery to at most 20 recipients. Public auth requires STARTTLS; plaintext auth is allowed only on explicitly configured loopback development listeners.
- The worker handles local recipients transactionally. For external recipients it uses an optional configured relay or direct public IPv4 MX resolution. Private/reserved MX addresses are blocked and the connection uses the validated address to avoid DNS rebinding between validation and connection.
- A receiving transaction is acknowledged only after all recipient writes commit. Messages are limited to 10 MiB on SMTP; quotas include stored text/HTML and attachment bytes.

## Queue semantics

Jobs have durable attempts, next attempt time, expiry, lease and per-recipient acceptance. Local delivery and recipient acceptance are committed together. An expired processing lease is recoverable. Retries use exponential backoff and currently stop after five attempts. A single worker is supported.

SMTP cannot offer exactly-once remote delivery: a process can crash after a remote server accepts a message and before local persistence records that acceptance. A retry in that window can duplicate mail. A stable Message-ID is used for retries, but receiver deduplication is not guaranteed. The API's idempotency key prevents duplicate **enqueueing**, not this remote acknowledgement ambiguity.

Jobs waiting in the queue expire before starting an attempt. A bounded attempt may cross the expiry deadline once network delivery has started. Partial external delivery is reported through recipient progress and cannot be rolled back. Future work includes permanent/transient failure classification, per-recipient terminal states, DSN handling and queue-retention controls.

## Scope and next work

This is a functioning local development slice. Before production: independent security review; inbound SPF/DKIM/DMARC evaluation; spam/abuse controls; stricter connection/resource controls; backup/restore automation and recovery drills; queue maintenance and per-message pagination; richer MIME preservation; comprehensive DKIM interoperability and public SMTP tests; TLS renewal; observability; and deployment testing on Linux. IMAP/POP3, end-user accounts, aliases, forwarding/SRS, templates, signed webhooks and mailbox import are not yet implemented.

All permanent state remains JSON under this design. If storage grows, split messages into individually indexed JSON files with a transaction journal instead of silently introducing SQL or a proprietary engine. Monolithic JSON capacity is an explicit limitation of the first implementation.
