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
- Single-admin auth: `jose` (JWT cookie) + password hashing with `node:crypto` scrypt (`lib/password.ts`; `bcryptjs` is installed but unused). No public sign-up.
- Rich text editor: Tiptap (RTL), content stored as JSON, rendered server-side with `@tiptap/html`.
- Validation: `zod`.
- Motion: `motion` (subtle only).

## Project structure

```
app/
  generated/            Prisma client (gitignored)
  layout.tsx            root layout (lang=fa, dir=rtl, Vazirmatn)
  globals.css           design tokens (see docs/DESIGN.md)
  not-found.tsx         404
  (site)/               public site (Header + Footer layout)
    page.tsx            home: hero, featured work, latest articles
    articles/           list + [slug] detail (video series block)
    work/               all videos
    about/              about page (placeholder copy)
  admin/                admin panel: (auth)/login, (panel)/ posts, videos, settings; actions.ts holds all Server Actions
components/
  site/                 Header, Footer, Reveal (motion), Poster (gradient placeholder), PostCard
  video/VideoPlayer.tsx provider-agnostic player wrapper (real embed in phase 4)
lib/
  utils.ts              cn() helper (clsx + tailwind-merge)
  format.ts             Persian date and duration formatting
  types.ts              Post / Video shapes used by the UI
  db.ts                 lazy PrismaClient (pg adapter)
  data.ts               cached DB getters (use cache + tags)
  mock-data.ts          SAMPLE content for the seed script only
prisma/                 schema.prisma, migrations/, seed.ts
prisma.config.ts        Prisma CLI config (schema path, migrations, seed)
.env.example            env vars needed per phase
```

## Data access convention

- Pages call async getters from `lib/data.ts` (`getPosts`, `getPost`, `getVideos`, `getVideosForPost`). They are `"use cache"` functions with `cacheLife("hours")` and tags (`posts`, `post:<slug>`, `videos`), required because Cache Components is on. Admin Server Actions call `updateTag("posts" | "videos" | "settings" | "post:<slug>")` for immediate refresh (`revalidateTag` needs a 2nd argument in this Next version).
- `lib/types.ts` holds the `Post` / `Video` shapes the UI uses; `lib/data.ts` maps Prisma rows to them. `tone` is only for the gradient placeholder.
- `lib/db.ts`: lazy singleton `PrismaClient` with `@prisma/adapter-pg`. Runtime uses `DATABASE_URL_POOLED`, falling back to `DATABASE_URL`. CLI/migrations use `DATABASE_URL` (`prisma.config.ts`).
- `lib/mock-data.ts` now only holds SAMPLE content used by `prisma/seed.ts`.
- Generated client lives in `app/generated/prisma` (gitignored, created by `postinstall: prisma generate`).
- `build` script = `prisma migrate deploy && next build`, so every Vercel deploy applies pending migrations.
- `generateStaticParams` for `/articles/[slug]` returns a placeholder slug when the DB is empty (Cache Components needs at least one param).
- Post `body` is a Tiptap JSON document (`lib/richtext.ts`: `normalizeBody` also converts legacy `string[]`). Public pages render it with `components/site/RichText.tsx` (no `dangerouslySetInnerHTML`, URL allowlist); the admin editor is `components/admin/RichEditor.tsx`.
- Database: Prisma Postgres `prisma-postgres-coffee-sail` (created through the Vercel integration, us-east-1). It currently holds DEMO content (ids `p1..p3`, `v1..v4`, video provider `mock`), not real content.
- Cached pages only change after `revalidateTag` or a redeploy (`cacheLife("hours")`); after editing data by SQL, redeploy.

## Hosting and rendering notes

- The client's own host (DirectAdmin, no Node.js) gets a separate PHP + MySQL edition in its own repo (`nima_bagherzadeh_host`); this app stays on Vercel. Handoff in `docs/HOSTING.md`. `GET /api/public/content` is the data contract between the current app and the host version: keep it in step with the models.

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

## Admin auth (phase 3)

- Env vars: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` (format `scrypt:N:r:p:salt:hash`, make one with `npm run admin:hash -- "password"`), `AUTH_SECRET` (>= 32 chars).
- `lib/session.ts` (jose JWT, usable in `proxy.ts`), `lib/auth.ts` (`requireAdmin`, cookie `admin_session`, httpOnly, 7 days), `proxy.ts` guards `/admin/*` except `/admin/login`.
- Every admin page and Server Action calls `requireAdmin()` itself (proxy alone is not enough: Server Actions are POSTs to the page route).
- Admin layout gates inside `<Suspense>` because `cookies()` is request-time data under Cache Components.
- `lib/admin-data.ts` = uncached admin reads (drafts included). Video playback: provider `file` renders `<video>`, `embed` renders an iframe.

## Cinematic layer

`getCinematicVideoUrl()` (cached, tag `settings`) feeds `CinematicLayer` in `app/(site)/layout.tsx`. Admin sets the URL in Settings; stored in `Setting` key `cinematic`.

## Video pages

Video cards link to `/watch/<id>` (cinema hall). `getVideo(id)` is a cached getter (tag `videos`). Provider `file` plays in a `<video>`, `embed` in an iframe.

## 3D cinema

Dependencies: `three` + `@types/three` (installed via the npm sandbox, owner-approved). `CinemaTheater` picks `Cinema3D` when WebGL is available, no reduced motion and provider is `file`/`mock`. GLB hooks: `/models/hall.glb` (nodes `Screen`), `/models/person.glb`.

The 3D hall loads `public/models/hall.glb` (15 MB, owner supplied). Its layout (screen plane, seat grid, camera path) is hard-coded in `Cinema3D.tsx` (`hallMode` block). Viewer seat index = 19 (row 3, seat 6); other seats 0..41 are for the presence phase.

## Uploads

Vercel Blob (store `nima-videos`, env `BLOB_READ_WRITE_TOKEN` added by the store connection). Videos uploaded from the admin become provider `file` with the blob URL in `embedUrl`; they play in the 3D hall and the 2D theater.

## Presence

Model `Presence` (videoId, visitorId, seat, color, lastSeen), unique on (videoId, visitorId) and (videoId, seat). Only anonymous random ids; rows expire after 25s without a heartbeat.

## Cinema hall v4 notes

- Cinema3D: drag-to-look camera (no pointer parallax), picture mode = fullscreen + landscape lock on phones, spot light shadows from the screen, PMREM RoomEnvironment reflections, projector beam shader, screen glow plane, FX toggle with auto-fallback under ~26 fps, quality badge and sound pill in the player.

- Header.tsx: desktop top links + mobile floating bottom tab bar (Instagram/Telegram style). Footer has extra bottom padding on phones.

- Look and feel: blue-hour film palette (tokens in `app/globals.css`), glass/sheen/reflection utilities, `PointerLight`, `(site)/template.tsx` page transition. See `docs/DESIGN.md` and `docs/CHANGELOG.md`.
- `Setting` key `profile` now holds `{ bio, instagram, photo }`; `photo` feeds `HeroPhoto` on the home page.
- `Video.qualities` (JSON) holds extra renditions; Cinema3D offers Auto/each/Original. Transcoding is manual (upload several encodes).
- Settings keys: `profile` {bio}, `contact`, `hero`, `content`, `cinematic` (see `lib/site-settings.ts`). Everything editable lives in /admin/settings.
