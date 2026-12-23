# Moving to the client's shared hosting

The client already paid for a year of WordPress-style hosting (DirectAdmin). It has **no Node.js**, so this
Next.js app cannot run there. The current app (Vercel) stays live and untouched; the host version is built
next to it, piece by piece, and the domain is switched only when it is ready. No deadline.

## Target

Static public site + PHP API/admin + MySQL, all on the client's host. (If the backend should stay on
Vercel instead, stop after stage 2.)

## Stages

- [x] 0. Data contract: `GET /api/public/content` returns all public data as JSON (`version: 1`).
- [ ] 1. Static public site built from that JSON (no admin, no server code).
- [ ] 2. GitHub Action: build and upload over FTP (secrets `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD`, set by the owner in GitHub, never in chat or code). After this the public site is on the host and the admin still runs on Vercel.
- [ ] 3. PHP + MySQL: schema, data import, the same JSON contract served by PHP.
- [ ] 4. PHP admin panel (login, articles, videos, settings, uploads).
- [ ] 5. Cinema hall presence in PHP, file storage, final switch.

## Open questions

- PHP and MySQL versions on the host; disk space and monthly traffic limits.
- Where videos live in the end (host disk/traffic limits vs. keeping Vercel Blob).
- Domain name.
