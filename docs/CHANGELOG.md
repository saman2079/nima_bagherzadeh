# Changelog (detailed, newest first)

## Host edition becomes a separate project (docs only)
- `docs/HOSTING.md` rewritten as the handoff: separate PHP + MySQL repo `nima_bagherzadeh_host`, host limits, what to port and from where, stages, risks. This Next.js app stays on Vercel.

## Hosting migration, stage 0 (plan + data contract)
- New `docs/HOSTING.md`: staged plan to move to the client's DirectAdmin host (no Node.js) while the Vercel app stays live.
- New `app/api/public/content/route.ts`: public read-only JSON of published posts, videos and site settings (`version: 1`), using the existing cached getters. Additive; nothing else changes.

## Fix: hero photo invisible on desktop/tablet
- Cause: `PortraitStage` root always has `relative`, and `HeroPhoto` passed `absolute` + sizing classes into it; Tailwind's `relative` wins over `absolute`, so on `md+` (`md:h-auto`) the box collapsed to height 0 (all its children are absolute). Phones worked only because `h-[66%]` gave it a height.
- `HeroPhoto.tsx` now places the stage with its own absolutely positioned wrapper (carrying the masks and sizes) and renders `<PortraitStage className="h-full w-full" />` inside. Rule: never pass positioning classes to `PortraitStage`.

## Typeface: TRY Vesterbro
- Owner supplied `TRYVesterbro` (Light 300, Regular 400, Medium 500, Bold 700, ExtraBold 800, Poster 900). Checked with fontTools: it covers Latin and Persian letters and Persian digits (only ZWNJ has no glyph, the browser still handles it). Files live in `app/fonts/`, loaded with `next/font/local` in `app/layout.tsx` as `--font-vesterbro`; it is the first family in `body` and `--font-sans`, Vazirmatn stays as the per-glyph fallback. Hero title uses ExtraBold (`font-extrabold`); `font-black` gives Poster.

## Editable site: socials, texts, hero photo + light placement
- New settings (all in the `Setting` table, no migration): `contact` (instagram, telegram, youtube, aparat, whatsapp, phone, email), `hero` (photo, focusX/Y, zoom, lightX/Y, spread, side), `content` (all fixed texts). `lib/site-settings.ts` holds types, defaults, pure parsers, cached getters (`getContact/getHero/getContent`, tag `settings`) and an uncached admin read. `profile` keeps `bio` only; old `instagram`/`photo` keys still work as fallbacks.
- Admin (`/admin/settings`, `components/admin/SiteSettingsForms.tsx`, actions `saveContent/saveHero/saveContact`, `saveProfile` now merges only `bio`): sections for site texts, hero photo, socials/contact, about text, cinematic background. Hero editor: upload, phone/desktop preview, click the face to aim the light cone, sliders for photo position, zoom and cone width, choose the top corner the light comes from.
- `components/site/PortraitStage.tsx` (shared by the live hero and the admin preview): explicit pixel layout (cover + zoom + focus) so every photo is framed the same way everywhere; cone angle is computed from the apex corner to the chosen face point; dust motes are placed inside the cone. `HeroPhoto.tsx` now only places the stage: phone = top 66 %, desktop = left 58 % (text stays on the right, so the face is never covered; this fixes the half-cropped desktop hero).
- Public: `SocialLinks.tsx` (inline brand icons, tel/mailto) in the footer and on About; `Footer` is async and reads settings; `Header` takes `brandName`; home hero/steps/section titles and About title/fallback come from `content`; About portrait uses the hero photo.

## Real video quality switching + cleaner room sound
- DB: `Video.qualities Json?` (`[{label,url}]`), hand-written migration `20261217000000_video_qualities`. `lib/data.ts` `parseQualities`, `Video.qualities?`, admin `VideoForm` has an "other qualities" editor (label + URL + upload per rendition), `saveVideo` validates with zod.
- `Cinema3D.tsx`: quality button (shown when renditions exist) opens a menu: Auto / each rendition / Original. Switching swaps `video.src` and restores position and play state. Auto picks the biggest rendition that fits screen size and connection (`navigator.connection`, save-data). Without renditions the chip only shows the detected height. Real switching needs the admin to upload several encodes (no server-side transcoding yet).
- Audio: reverb wet 0.26 -> 0.34 but cleaner: 28 ms pre-delay, wet high-passed at 220 Hz and low-passed at 6.5 kHz, decorrelated stereo IR with a 30 ms build-up (2.2 s), highshelf cut -5 -> -3 dB, compressor ratio 3.5 -> 2.6 (less pumping, better quality).

## Hero v4: the cone reveals the face
- Earlier clip-path + blur beam had hard edges (blur is clipped by clip-path) and missed the face. `HeroPhoto.tsx` rewritten: the portrait is stacked twice, a dim copy (0.22, the room in the dark) and a bright copy visible only through a soft conic mask from the top-right corner (the cone). Lamp start flutters the cone on (opacity only), so the face appears out of the dark where the light falls. Haze layer uses the same mask; dust motes are placed inside the cone. Removed the white warm overlay / hot-spot.

## Hero v3: old-cinema light shaft
- Removed the centred cone and the viewfinder HUD (`ViewfinderHud.tsx` deleted): too heavy and cluttered.
- `HeroPhoto.tsx`: a soft, slightly hazy shaft from the projector booth at the top right (clip-path + one static blur, only opacity animated by the lamp-start loop), a gentle highlight on the lit side of the face, 14 dust motes drifting inside the shaft (`.mote`, transform/opacity only), darker far side (left) for directional lighting.
- Header is solid again (hero showed through it). Home: hero 88 svh, steps strip is one compact glass list with more space above, `pb-28` on phones so the tab bar never covers content.

## Build fix + hero layout with the real photo
- Vercel build failed: a bad line deletion left a duplicated `return () => ...` block in `HeroPhoto.tsx` (parse error). Fixed.
- Hero on phones: photo pinned to the top 66 % (mask fades into the page), text block starts at 50 svh so the face is never covered; title 2.25 rem. Desktop keeps the full-bleed portrait with a left-fading mask.

## Natural projector, SEO, cover upload
- `HeroPhoto.tsx`: no weave, dust, scratch or dips any more. Lamp start = brightness climbs over ~3.4 s with a smoothed flutter that fades out (picture stays faintly readable, never below 0.14), warm tint fades, then steady with ~1 % slow drift. Grain is static.
- SEO (phase 5 start): `metadataBase` + OpenGraph defaults and RSS link in `app/layout.tsx`, `app/robots.ts`, `app/sitemap.ts` (pages, articles, videos), `app/feed.xml/route.ts` (RSS 2.0). Base URL from `NEXT_PUBLIC_SITE_URL` or `VERCEL_PROJECT_PRODUCTION_URL`.
- `PostForm`: cover image upload (Vercel Blob) with preview.

## Performance pass + viewfinder hero
- Removed everything that forces expensive repaints: `backdrop-filter` (glass is now gradient + border only, header/tab bar are near-solid), aurora animation (static now), blend modes on sheen and grain, `-webkit-box-reflect` on the about portrait, hero streak animation, per-frame CSS `filter` in `HeroPhoto` (now opacity + transform + a warm overlay div only).
- Hero redesign: bottom-aligned lower-third composition, smaller title, quiet text link instead of a second pill, `ViewfinderHud` camera overlay (corner brackets, blinking REC dot in `ember`, running 24 fps timecode, 24 FPS / 1/48 / ISO 800 readout, centre crosshair).

## Realistic projector hero + no chrome in the hall
- `HeroPhoto.tsx` is now a client component with one rAF loop at 24 fps (no CSS blink): lamp strike (weak warm irregular flashes, picture stays faintly visible), then steady running with +-3% brightness noise, gate weave (<1.6 px), rare shutter dips, plus bulb hot-spot, cone, grain, one-frame dust specks and an occasional vertical scratch. Reduced motion: static.
- Header and Footer are not rendered on `/watch/*` (`Header` returns null, `HideOnWatch` wraps the Footer).

## Hero projector portrait + hall fix
- Bug: `(site)/template.tsx` animated `transform`, which trapped the `position: fixed` cinema hall inside the page box (footer showed under it, canvas mis-sized). `.page-in` is now opacity-only. Rule: never put transform/filter/translate on ancestors of fixed full-screen UI.
- Removed the mirrored `.reflect` text under the hero title (looked like stray text); reflection stays only on the about portrait.
- New `Profile.photo` (lib/data.ts, lib/admin-data.ts, `saveProfile` zod, `ProfileForm` with upload via FileUpload). `components/site/HeroPhoto.tsx` shows it full-bleed behind the hero with a CSS projector flicker (`.hero-photo`, `.hero-beam`, `.hero-grain` in globals.css), then a faint shimmer. Reduced motion: static.

Short status lives in `ROADMAP.md`; decisions and structure in `CONTEXT.md`; look and feel in `DESIGN.md`. This file records what changed, file by file.

## Visual refresh v2: blue-hour film look (commit 232bd80)
- `app/globals.css`: palette moved to ink navy `#050C18`, surface `#081426/#0F2240`, haze `#6FA3D8`, steel `#2F5C8F`, accent gold `#E0B070`, new tokens `electric #2F6BFF`, `cyan #5CC8FF`, `ember #E5484D`. Added `body::before` aurora, `.glass`, `.sheen`, `.lift`, `.reflect`/`.reflect-sm` (box-reflect), `.streak`, `.btn-glow`, `.page-in`; all disabled for reduced motion.
- `components/site/PointerLight.tsx` (new, mounted in `app/(site)/layout.tsx`): pointer/finger highlight via `--mx/--my`.
- `app/(site)/template.tsx` (new): fade/rise on every navigation.
- `components/site/Header.tsx`: glowing brand dot; mobile tab bar uses `.glass`, active tab glows cyan.
- `components/site/Poster.tsx`, `PostCard.tsx`, `components/video/VideoPlayer.tsx`: new tones, glass cards with sheen/lift, glowing play button.
- `app/(site)/page.tsx`: new hero (cobalt glow, gold gradient text, reflection, streak), 3-step "how to watch" strip, eyebrow labels. Work/Articles pages got eyebrow labels, About portrait reflection, article page got a back link.

## Hall v4.3 (b7eb69e)
- `Cinema3D.tsx`: audio now = clear direct stereo (0.85) + HRTF layer (0.4) + rear surround + sub; direct path is panned against head turns (`StereoPannerNode`). Reverb wet 0.55 -> 0.26.
- Tap on the picture toggles the controls (touch no longer wakes them); mouse movement still does. Double tap right/left = +/-10 s with a flash indicator.
- Info button opens a bottom sheet (title, description, link to the article). Rolling credits removed; the end screen is a small bar (replay / read article / exit) over the lit hall.
- `CinemaTheater.tsx`: shows black until 2D/3D is decided, so the old curtain screen never flashes before the 3D hall.

## Hall v4.2 (5311f08) and v4.1 (8a24a25, 2797236, 01dd6d3)
- Speakers wider (+-4.2 m), rear louder, exaggerated head turn; backdrop-blur removed over the canvas (big mobile perf cost); second fallback stage lowers pixel ratio to ~0.6 when still below 30 fps; controls lower on screen; title only when paused.
- Ceiling lamps are real emissive meshes (nodes named like `light`), tap a lamp or the bulb button to toggle house lights; hall much darker with lights off (ambient 0.08, hemi 0.06) and film-colour spill (point lights + tinted ambient) dominates. Shadows: spot light from the screen, 512 map, refreshed every 4th frame; touch devices cap pixel ratio at 1.25; FX toggle + auto downgrade under 30 fps.
- 3D audio first version (HRTF panners, listener follows the camera).

## Hall v4 phone pass (5b516af, 30faf55)
- Drag-to-look replaces pointer parallax, "recenter" button, picture mode = fullscreen + landscape lock on phones, shadows, reflections (RoomEnvironment), projector beam shader, glow plane, quality badge, cinema-sound pill, simpler info line.
- Fixed a Vercel type error (ShaderMaterial assigned to a MeshBasicMaterial slot). Mobile navigation: hamburger removed, floating bottom tab bar.

## Earlier
See `ROADMAP.md` for phases 0-3 (foundation, site, data layer, admin), WebGL background, 3D hall, GLB compression, upload, presence.
