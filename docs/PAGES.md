# Publishing the public landing on GitHub Pages

The full mail workspace runs on a private Linux server. GitHub Pages serves the static introduction only; its administrator links point to the owner-configured HTTPS server. No database, mailbox data, environment files, SMTP daemon or admin routes are exported.

## Repository setup

1. In GitHub Settings → Pages, select **GitHub Actions** as the source.
2. In Settings → Secrets and variables → Actions → Variables, create `POSTAMAIL_DASHBOARD_URL` with the full HTTPS administrator URL, including `/app`.
3. Push to `main`, or run **Publish landing to GitHub Pages** manually. The workflow builds `sites/pages`, uploads `sites/pages/out` and deploys with the Pages OIDC token.

The repository name becomes the base path. For this repository the public URL is https://xdshahab.github.io/PostaMail-Web-App/. The workflow does not modify the mail server or its DNS.

## Local export

From the repository root, after `npm ci`:

```sh
POSTAMAIL_DASHBOARD_URL=https://postamail.example.com/app \
PAGES_BASE_PATH=/PostaMail-Web-App npm run build:pages
```

PowerShell:

```powershell
$env:POSTAMAIL_DASHBOARD_URL = 'https://postamail.example.com/app'
$env:PAGES_BASE_PATH = '/PostaMail-Web-App'
npm run build:pages
```

Serve `sites/pages/out` under that base path to preview it. `NEXT_PUBLIC_*` values are intentionally public and compiled into the landing; do not put credentials in the dashboard URL. Fonts and the logo are bundled into the output. The export reuses the main landing component, so the two introductions stay consistent.
