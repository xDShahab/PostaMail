# Contributing

Use Node.js 24 LTS and `npm ci`. Keep all durable product/mail data in JSON and retain standalone self-hosting without required proprietary services. Interface changes should support Persian RTL, keyboard access, mobile layouts and reduced motion. Bundled fonts should work offline.

Before opening a pull request, run `npm run typecheck`, `npm test`, `npm run build`, and the browser journey when relevant. Add protocol or state-integrity coverage for changes to SMTP, the queue, authentication or persistence. Use isolated temporary data in tests. Do not include production data or secrets in screenshots or fixtures.

Describe the user-visible result, relevant implementation decisions, checks run and known limits. Submissions are licensed under the project's AGPL-3.0-only license.
