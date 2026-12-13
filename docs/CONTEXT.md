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
  layout.tsx            root layout (lang=fa, dir=rtl, Vazirmatn)
  globals.css           design tokens (see docs/DESIGN.md)
  not-found.tsx         404
  (site)/               public site (Header + Footer layout)
    page.tsx            home: hero, featured work, latest articles
    articles/           list + [slug] detail (video series block)
    work/               all videos
    about/              about page (placeholder copy)
  admin/                admin panel (placeholder, built in phase 3)
components/
  site/                 Header, Footer, Reveal (motion), Poster (gradient placeholder), PostCard
  video/VideoPlayer.tsx provider-agnostic player wrapper (real embed in phase 4)
lib/
  utils.ts              cn() helper (clsx + tailwind-merge)
  format.ts             Persian date and duration formatting
  mock-data.ts          MOCK posts/videos, async getters (swap for Prisma in phase 2)
prisma/                 schema + migrations (phase 2)
.env.example            env vars needed per phase
```

## Data access convention

Pages call async getters from `lib/mock-data.ts` (`getPosts`, `getPost`, `getVideos`, `getVideosForPost`). Phase 2 replaces their bodies with Prisma queries and keeps the signatures, so pages do not change. Types `Post` and `Video` mirror the future Prisma models (`tone` is only for the gradient placeholder).

## Hosting and rendering notes

- Vercel project `nima-bagherzadeh`, auto-deploys `master`. Env vars come from the Vercel Prisma Postgres integration: `DATABASE_URL`, `DATABASE_URL_POOLED`, `POSTGRES_URL`, `PRISMA_DATABASE_URL`.
- Next.js config has `cacheComponents: true` and `partialPrefetching: true`. Server Components must not read unstable values (`new Date()`, `Date.now()`, `Math.random()`) while prerendering. The footer therefore has no year.
- Prisma: using Prisma ORM 7 (`prisma@7`, `@prisma/client@7`, `@prisma/adapter-pg`, `pg`) because Prisma 8 (`latest`) is still a release candidate without `schema.prisma`/`migrate`.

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
