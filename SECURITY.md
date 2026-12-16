# Security policy

This project is an early development preview. Keep the defaults bound to loopback. A public open-source repository is not a claim that the service is safe to operate as an Internet mail provider.

Do not publish passwords, SMTP credentials, API tokens, private keys, `.env` files, runtime `data/`, or unredacted email content in issues or pull requests. Report a suspected vulnerability through the maintainer's GitHub profile contact channels; use GitHub private vulnerability reporting when enabled. No dedicated security response SLA is currently provided.

Implemented boundaries include administrator-only web APIs, HttpOnly SameSite sessions, same-origin mutation checks, hashed passwords/tokens, submission sender restrictions, no unauthenticated SMTP relay, local mailbox checks, quotas, sending limits and public-MX network checks. HTML email is sanitized server-side and rendered inside a sandboxed iframe with restrictive CSP. Remote images require an explicit reader action.

Known limitations include missing advanced spam filtering, no MFA, a single-admin model, no encrypted-at-rest JSON store, no independently reviewed production hardening, no full Internet delivery verification and no large-volume resource validation. Global admin login throttling can temporarily lock out the administrator. Sensitive audit/body data has no automatic retention policy yet.

For public hosting use a dedicated unprivileged process user, TLS reverse proxy, secure cookies, protected local storage, off-host encrypted backups and restricted network access. Never expose the development server or preview account on a public interface. Do not use the local preview password in production.
