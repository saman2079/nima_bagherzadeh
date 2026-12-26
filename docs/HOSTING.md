# Host edition (PHP + MySQL): handoff

Read this first when starting work on the host edition.

## Decision (2026-12-26)

- **Two separate projects.** This repo (`saman2079/nima_bagherzadeh`, Next.js on Vercel) stays as it is.
- The host edition is a **new project** in `saman2079/nima_bagherzadeh_host` (private). The owner creates it
  by hand with a README (Claude's GitHub access got 403 on repo creation) and gives Claude access to it.
- It must look and behave like the current site and admin. The client's host has **no Node.js**, so it is
  written in **PHP + MySQL**. Do not copy the Next.js app into it; read this repo and port from it.
- No deadline: piece by piece. The owner does not know PHP, so keep the code simple and explain in plain Persian.

## Host (as given by the owner)

- DirectAdmin, Linux, Nginx + Apache, no Node.js Selector. PHP 8 (exact minor version still unknown) and MySQL.
- 8 GB disk, 250 GB traffic/month, up to 5000 unique visitors/day, largest database 500 MB.
- 100 databases / subdomains / FTP accounts / e-mail accounts, free SSL, daily database backup, free `.ir` domain.

## Proposed approach (told to the owner, not yet objected to)

- PHP renders the public pages on the server: admin changes show immediately and SEO stays good.
- Plain PHP 8, no framework, PDO prepared statements, nothing that needs a build on the host.
- JavaScript only for interactive parts (3D hall, hero light, effects), shipped as static files. Anything that
  needs Node (compiling CSS/JS) runs in GitHub Actions, never on the host.
- Test on a subdomain (`test.<domain>`) with its own database; GitHub Actions uploads over FTP; then move to the
  main domain. FTP credentials are GitHub Actions secrets (`FTP_HOST`, `FTP_USER`, `FTP_PASSWORD`) set by the
  owner, never in chat or code.

## What to port (where it lives here)

| Feature | Source |
| --- | --- |
| Palette, typography, motion | `app/globals.css`, `docs/DESIGN.md` |
| Fonts (TRY Vesterbro 300-900), Vazirmatn fallback | `app/fonts/`, `app/layout.tsx` |
| Pages: home, work, articles, article, about, watch, 404 | `app/(site)/`, `app/not-found.tsx` |
| Header + mobile tab bar, footer, social icons, cards | `components/site/` |
| Hero portrait with cone of light | `components/site/PortraitStage.tsx`, `HeroPhoto.tsx` |
| Cinema hall: 3D player, 2D fallback, sound, quality menu | `components/video/`, `public/models/hall.glb` |
| Live seats in the hall | `app/api/presence/route.ts`, `components/video/usePresence.ts` |
| Editable settings (texts, hero, contact, bio, background video) and defaults | `lib/site-settings.ts`, `lib/data.ts` |
| Admin: login, articles, videos + series, settings, uploads | `app/admin/`, `components/admin/` |
| Sitemap, robots, RSS, OpenGraph | `app/sitemap.ts`, `app/robots.ts`, `app/feed.xml/`, `app/layout.tsx` |
| Database model | `prisma/schema.prisma` (Post, Video, PostVideo ordered, Setting key->JSON, Presence) |

## Data

- `GET https://nima-bagherzadeh.vercel.app/api/public/content` returns published posts, videos and settings
  (`version: 1`), usable for the first import. No drafts, unpublished videos or credentials. Not verified on the
  deployment yet.
- Article bodies are Tiptap JSON (`lib/richtext.ts`); PHP needs a renderer for it, and the new admin an editor.
- Media files currently sit on Vercel Blob; copy them to the host (or decide to keep them there).

## Watch out

- Traffic and disk are small for video: a 100 MB film costs 250 GB after about 2500 full views. Upload compressed
  H.264 files; check PHP's upload size limit early.
- An Iranian host may refuse FTP from GitHub's servers: test the upload before building on it (not checked yet).
- Admin password must be a strong one and a real e-mail before hand-over.

## Stages

- [x] 0. Plan and data endpoint (in this repo).
- [ ] 1. New repo skeleton, FTP deploy to the test subdomain ("hello" page proves PHP version and upload).
- [ ] 2. MySQL schema + first data import.
- [ ] 3. Public pages in PHP with the same design.
- [ ] 4. Admin panel (login, articles, videos, settings, uploads).
- [ ] 5. Cinema hall + presence.
- [ ] 6. SEO files, media move, final switch to the main domain.

## Still unknown

PHP minor version, domain name, where videos live in the end.
