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
- [x] Admin mutations call `updateTag(...)` (Server Actions) so the public site refreshes immediately

## Phase 3 — Admin panel

Stage 3a (code pushed, needs env vars `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `AUTH_SECRET` on Vercel to log in):

- [x] Admin login (single user, scrypt-hashed password in env, JWT cookie via `jose`)
- [x] Route protection (`proxy.ts` + `requireAdmin()` in every page and Server Action)
- [x] Article CRUD with Tiptap editor (body is a Tiptap JSON doc; legacy `string[]` still readable)
- [x] Video CRUD (source types: embed iframe URL, direct file URL, sample) and ordered series per article
- [x] Settings page (about text + Instagram link, stored in `Setting` key `profile`, shown on `/about`)

Stage 3b (todo):

- [ ] Image upload for covers and inline images (Vercel Blob or R2; tell the owner before installing any package)

## Cinematic layer (prototype, after phase 3)

- [x] `components/site/CinematicLayer.tsx`: fixed raw-WebGL canvas behind the site; optional short looping video (admin Settings, `Setting` key `cinematic`) graded in a shader (blue-hour, grain, vignette, scroll/mouse parallax); shader-only animated fallback without video; nothing rendered on reduced motion, screens < 768px or no WebGL
- [ ] Needs a real 10-20 s loop to judge; section transitions and poster fallback for mobile are todo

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

## Cinema hall (video page)

- [x] `/watch/[id]`: clicking any video card enters a cinema hall (`components/video/CinemaTheater.tsx`): lights fade, curtains open, projector beam + dust, glowing screen, seat silhouettes. Reduced motion skips the intro.
- [ ] Ambilight from the film frame, sound-reactive extras, series navigation (next episode), upload (needs storage decision: Vercel Blob proposed)

## Cinema hall 3D (phased)

- [x] Phase A: `components/video/Cinema3D.tsx` (three.js, lazy): small 3x5-seat hall, video/demo picture on the screen, picture colours sampled every ~90ms to drive point lights (reflection on room, seats and people), projector beam + dust, walk-in intro, mouse look-around, procedural cute figures, optional `public/models/hall.glb` and `person.glb` (see `public/models/README.md`). Used for providers `file` and `mock`; `embed` videos, reduced motion and no-WebGL keep the 2D theater. `?demo=1` fills sample seats.
- [ ] Phase B: real presence. Visitors watching the same video take seats (heartbeat table in Postgres, polling ~5s, hand-written migration), figures appear/disappear live, colour chosen per visitor.
- [ ] Phase C: polish with real GLB models, sound, ambilight on the seats' faces, mobile controls (touch look-around)

- [x] Phase A fixes: screen z-fighting (checker pattern) fixed, much brighter fill/sconce/stair lighting, portrait-phone field of view, GLB hook by node names (`Screen`, `Seat_n`, `Viewer`, see `public/models/README.md`). Procedural hall is still box-based; a real modeled `hall.glb` is the way to a truly premium look.

- [x] Real hall: `public/models/hall.glb` (owner supplied, 6 rows x 7 seats) wired in: camera walks in through the door, down the aisle, sits in row 3, house lights fade, video starts, screen colours light the room. Todo: compress the 15 MB model, tune light levels on a real phone.

## Upload (stage 3b/4 start)

- [x] `@vercel/blob` installed, Blob store `nima-videos` (public, iad1) connected to the project; admin video form uploads video/poster straight from the browser (`app/api/admin/upload/route.ts` issues tokens, admin only, 1 GB max), duration read in the browser.
- [ ] Transcoding/HLS (not done: files play as-is, so upload web-friendly H.264 mp4), cover/inline image upload in the article editor, delete unused blobs

## Cinema hall v2

- [x] Cinematic sound (Web Audio: bass shelf, softened highs, generated room reverb, compressor; toggle button), bigger picture plane (4.07 m wide) and narrower FOV, "only picture" button (camera glides to the screen), skip-intro button.
- [x] Film end: house lights come up, article text rolls like end credits (`?from=<slug>` + `/api/post-text/[slug]`), replay button dims the lights and restarts.
- [x] Articles: video cards offer "watch in the hall" and "quick play beside the text"; text-only readers just read the article.
- [ ] Credits styling pass, mobile controls polish

## Cinema hall presence (phase B)

- [x] `Presence` table (migration `20261215000000_presence`, hand-written), `/api/presence` heartbeat (claims a free seat 0..41 except 19, TTL 25s, colour from a hash of an anonymous browser id), `usePresence` hook polls every 6s; other visitors appear as figures in their seats, a counter shows how many are in the hall. `?demo=1` still forces sample people.
- [ ] Polling is ~1 request / 6s / viewer; move to a realtime channel if traffic grows. Optional: names/emoji reactions.

## Cinema hall v3

- [x] `hall.glb` compressed 15 MB -> 5 MB (`scripts/optimize-glb.py`, no external tools). Next level would be meshopt/Draco.
- [x] Cinema sound made clearly audible (stronger bass shelf, presence peak, dark 2.6 s reverb tail, compressor; toggle bypasses the whole chain).
- [x] Camera walk shortened to 8 s, no head-bob, always aimed at the screen (the left-right swing was dizzy). Video starts at the half-way point of the walk.
- [x] Player: +/-10 s, speed (0.75x-2x), volume, time labels, auto-hiding controls, keyboard (space/k, arrows, j/l, m, f, c).

## Cinema hall v4 (phone pass)

- [x] Drag to look around (left/right/up/down) replaces pointer parallax; "سمت پرده" recenters. Picture mode (phones): fullscreen + landscape lock, picture fills the view with a soft vignette.
- [x] Real-time shadows (spot light from the screen, shadow-casting seats/people), image-based reflections, projector beam shader, glow around the screen that follows the film colour; "جلوه‌های گرافیکی" toggle with automatic fallback below ~26 fps.
- [x] Player: cinema-sound pill with ON/OFF label next to the controls, file quality badge (from video height), shorter info line.

- [x] Hall v4.1: perf (dpr cap 1.25 on touch, 512 shadow map refreshed every 4th frame, fps fallback <30), ceiling lamps are real emissive meshes (tap a lamp or the bulb button to toggle house lights), stronger film-colour spill when lights are off, credits overlay without blur.
- [x] Hall darker when house lights are off (ambient 0.08, hemi 0.06); screen-colour spill is the main light.
- [x] 3D audio: L/R channels from HRTF speakers behind the screen, side signal (L-R, delayed) from rear speakers, non-directional sub, listener follows the camera (also while looking around).
- [x] Hall v4.2: stronger 3D audio (wider speakers, louder rear, exaggerated head turn), double-tap left/right = -/+10 s, backdrop-blur removed over the canvas (perf), 2nd-stage resolution fallback, controls lower, title only when paused, smoother seek bar.
- [x] Hall v4.3: clearer audio (direct stereo + 40% HRTF, head-turn pan), echo 0.26, tap toggles controls (touch), no 2D-curtain flash before 3D, no rolling credits (end card with replay/article/exit), info bottom sheet for description + article link.
- [x] Visual refresh v2 (palette, aurora, glass, pointer sheen, reflections, page transitions, 3-step home guide). Next: real covers/posters via upload, admin visual polish, UX pass on remaining pages.
- [x] Hero projector portrait (photo uploaded in admin settings); fixed hall layout broken by the page transition.
- [x] Phase 5 start: sitemap, robots, RSS, OpenGraph defaults; cover upload in the article form. Todo: per-article OG image, JSON-LD, inline images in the editor, a11y/perf audit, domain, analytics.
- [x] Quality switching (multi-rendition) + cleaner, slightly roomier cinema reverb. Todo: server-side transcoding/HLS.
- [x] Admin: socials/contact, editable site texts, hero photo framing + light aiming. Todo: per-page SEO texts, editable article/work page intros.

## Host edition (separate repo)

- [~] PHP + MySQL project `nima_bagherzadeh_host`; stages and handoff in `docs/HOSTING.md`. Stage 0 done.
