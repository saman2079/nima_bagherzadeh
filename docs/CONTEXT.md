# Project context

## What

A personal website for **Nima Bagherzadeh**, who currently manages Instagram accounts and is moving his career toward filmmaking and videography. The site is his professional identity: a cinematic portfolio plus a blog.

## Content model

- **Articles** (blog): rich text, cover image, tags, publish status.
- **Videos**: short films, behind-the-scenes, tutorials. Typical length 1 to 5 minutes, longer ones possible later.
- An article can have an **ordered series of videos** attached, and can also embed a video inline in its body.
- Videos can also be shown standalone (showreel / work page).

## Stack (decided)

- Next.js (App Router) full-stack. No separate backend. Admin panel lives at `/admin` in the same app.
- TypeScript, Tailwind CSS 4.
- Postgres + Prisma (hosting provider TBD, Prisma Postgres or Neon).
- Single-admin auth: `jose` (JWT cookie) + `bcryptjs`. No public sign-up.
- Rich text editor: Tiptap (RTL), content stored as JSON, rendered server-side with `@tiptap/html`.
- Validation: `zod`.
- Motion: `motion` (subtle only).

## Project structure

```
app/
  layout.tsx        root layout (lang=fa, dir=rtl, Vazirmatn)
  globals.css       design tokens (see docs/DESIGN.md)
  (site)/           public pages (home placeholder for now)
  admin/            admin panel (placeholder, built in phase 3)
components/ui/      shared UI pieces
lib/utils.ts        cn() helper (clsx + tailwind-merge)
prisma/             schema + migrations (phase 2)
.env.example        env vars needed per phase
```

## Video strategy

Never host video files on the app server (Vercel body limits, no transcoding). Use a video platform that provides HLS adaptive streaming and posters, and upload **directly from the admin's browser** to the platform via signed upload URL.

Candidates: Bunny Stream, Cloudflare Stream, Mux. If the audience is mostly in Iran, consider an Iran-friendly host (e.g. ArvanCloud VOD). The `Video` model stores a provider name and provider video id so the provider can be swapped.

## Open questions

- Main audience: Iran or international? (decides the video provider)
- Persian only, or Persian + English later?
- Production domain.

## Admin panel scope (keep simple)

- Login
- Articles: list, create, edit, publish/unpublish, delete
- Videos: upload, title, description, poster, attach to articles in order
- Media (images) upload
- Basic site settings (bio, social links)
