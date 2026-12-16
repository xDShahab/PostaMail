# Linux service deployment

Templates assume a dedicated `postamail` system user, a read-only checkout at `/opt/postamail`, private JSON data at `/var/lib/postamail`, and a root-owned environment file at `/etc/postamail/postamail.env` (root:postamail, mode 0640). Do not use preview credentials. Node must be at `/usr/bin/node`; adjust the units if using another path.

Install dependencies and build with `npm ci` and `npm run build`. Run `npm test` and create the administrator against the final DATA_DIR before opening access. The service account needs write permission only to `/var/lib/postamail` and `/opt/postamail/.next/cache`. Install the units into `/etc/systemd/system`, run `systemctl daemon-reload`, then `systemctl enable --now postamail-web postamail-mail`.

Example private environment file:

```ini
DATA_DIR=/var/lib/postamail
APP_URL=https://YOUR_SERVER_IP
COOKIE_SECURE=true
MAIL_HOSTNAME=localhost
SMTP_BIND=127.0.0.1
SMTP_INBOUND_PORT=2525
SMTP_SUBMISSION_PORT=2587
MAIL_ALLOW_DIRECT=false
SEND_LIMIT_PER_HOUR=100
```

This runs the web application and a loopback-only SMTP development service. It does not expose a production mail server. Keep external delivery disabled until DNS, TLS, sender identity and abuse controls are ready.

Use a separate Nginx virtual host for the selected IP/domain. `nginx.conf.example` preserves domain-based sites and routes the selected IP only. Always run `nginx -t` before reloading. Use HTTPS for administrator access.

IP certificates are available from Let's Encrypt using the shortlived profile and a compatible ACME client; they need frequent automatic renewal. Use an isolated client/config directory so existing certificate renewals are unaffected. Test the HTTP challenge path externally, issue a staging certificate first, then a trusted certificate. Configure an hourly renewal timer and a deploy hook that runs `nginx -t && systemctl reload nginx`. See [Let's Encrypt's Certbot instructions](https://letsencrypt.org/2026/03/11/shorter-certs-certbot.html).

For updates: fetch/pull only with a clean checkout, back up JSON and configuration, install the lockfile dependencies, build and run checks, then restart the two PostaMail units. Keep the prior commit and backup available for rollback. Never overwrite the live JSON with local preview data.
