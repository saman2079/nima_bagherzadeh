# Roadmap

Status legend: [ ] todo, [~] in progress, [x] done

## Phase 0 — Foundation

- [x] Repo scaffolded (Next.js 16, Tailwind 4)
- [x] Context docs (`CLAUDE.md`, `docs/`)
- [x] Core packages installed
- [x] Design tokens, Persian font (Vazirmatn), RTL root layout
- [x] Folder structure (`app/(site)`, `app/admin`, `components`, `lib`, `prisma`)

Phase 0 complete. Next: Phase 1.

## Phase 1 — Public site (mock data)

- [x] Home: cinematic hero (reel/poster), featured work, latest articles
- [x] About
- [x] Articles list + article page (typography, video series block)
- [x] Work/Showreel page
- [x] Video player component (provider-agnostic wrapper)
- [x] Header, footer, page transitions, 404

Phase 1 complete.

## Phase 2 — Data layer

- [x] Prisma schema: `Post`, `Video`, `PostVideo` (ordered), `Setting` (`Media` comes with uploads in phase 3)
- [x] Hand-written first migration `prisma/migrations/20261214000000_init` (Prisma CLI not available in the cloud session)
- [x] `lib/db.ts` (lazy PrismaClient + pg adapter) and `lib/data.ts` (cached getters, tags `posts`/`videos`)
- [x] Pages switched from mock data to the database
- [x] Vercel build applies the migration (`prisma migrate deploy`); first deploy with the migration is READY
- [x] Demo content seeded into the production database (3 articles, 4 videos, ordered links; videos use provider `mock`). Delete or edit them from the admin panel once it exists. `npm run db:seed` re-creates them.
- [ ] Phase 3 admin calls `revalidateTag("posts", "max")` after changes

## Phase 3 — Admin panel

- [ ] Admin login (single user, hashed password in env)
- [ ] Route protection (proxy/middleware + server-side checks)
- [ ] Article CRUD with Tiptap editor
- [ ] Image upload (R2 or Blob)
- [ ] Settings page

## Phase 4 — Video pipeline

- [ ] Choose provider (see open questions)
- [ ] Direct browser upload with signed URL, processing status
- [ ] Player with HLS, poster, captions later
- [ ] Attach/reorder videos on an article; inline video block in editor

## Phase 5 — Polish and launch

- [ ] SEO: metadata, OG images, sitemap, RSS, JSON-LD
- [ ] Performance and accessibility pass
- [ ] Deploy on Vercel, domain, analytics
- [ ] Optional: English version
