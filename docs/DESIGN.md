# Design guide

Mood: cinematic blue hour. Deep navy darkness, soft light, large imagery, minimal, no clutter.

## Palette (dark only)

| Token | Hex | Use |
| --- | --- | --- |
| `bg` | `#050C18` | page background (ink navy) |
| `surface` | `#081426` / `#0F2240` | gradient base / cards |
| `surface-2` | `#0D1A30` | section backgrounds |
| `text` | `#E8EDF5` | main text |
| `text-muted` | `#94A7C2` | secondary text |
| `haze` | `#6FA3D8` | links, highlights (Blue Haze) |
| `steel` | `#2F5C8F` | complementary blue, borders, hover |
| `electric` | `#2F6BFF` | cobalt glow (aurora, step badges) |
| `cyan` | `#5CC8FF` | eyebrows, active nav glow, light spill |
| `ember` | `#E5484D` | tiny warm-red highlight (live/recording marks), rare |
| `accent` | `#E0B070` | gold accent, used sparingly (CTA, active state) |

Background: deep navy with a subtle sunset-blue gradient. Soft, controlled shadows and light.

## Typography

- Persian: Vazirmatn. Latin fallback: system sans.
- White / light-gray text on dark. Generous line height for Persian body text (1.9).

## Layout and motion

- RTL by default (`dir="rtl"`, `lang="fa"`). Use logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`).
- Big cinematic images and video posters, wide sections.
- Animations: fine and slow (fade, slight translate, 300 to 600 ms). Respect `prefers-reduced-motion`.
- Minimal: no extra decoration.

## Components (phase 1)

- `Poster`: gradient placeholder with 4 tones, used for covers/posters until real images exist. Accepts `image` to show a real one.
- `Reveal`: fade + 16px rise on scroll, 600 ms, once. Disabled with reduced motion.
- `VideoPlayer`: rounded card, 16:9, centered play button (accent on hover), duration chip at the bottom start corner.
- Cards: `border-white/10`, `bg-card/60`, hover border `steel`, title turns `accent` on hover.
- Primary button: pill, `bg-accent text-bg`. Secondary: pill, `border-white/20`.
- Header: sticky, `bg-bg/70` with backdrop blur, active link in `accent`.

## Admin panel (phase 3)

Reuses the site tokens: `bg-card/50` cards with `border-steel/30`, accent-gold primary buttons (`components/admin/ui.ts`), muted/haze text, no motion. Article typography lives in the `.rich` class in `app/globals.css` (shared by the public renderer and the editor).

## Cinematic layer

Fixed canvas (`-z-10`) behind all pages. Shader darkens the video to 50% over Midnight Navy, adds vignette and subtle grain (0.045). Disabled for `prefers-reduced-motion` and narrow screens. The video file must be hosted somewhere with CORS enabled (same-origin or `Access-Control-Allow-Origin`), otherwise the texture upload fails and the shader-only look is used.

## Cinema hall

Full-viewport black room, curtains #3a0f14/#5a1820, projector beam from Haze/Accent, screen glow rgba(117,150,181,.35). Intro ~3s, skipped for reduced motion.

## 3D hall

Dark blue walls (#16263a), maroon seats (#6a1c26), curtains #3a0f14; all colour in the room comes from the film (average screen colour -> two point lights + a ceiling light). Intro walk-in 4s.

## Hall lighting (v4)

Screen-coloured light drives a shadow-casting spot, glow plane and beam; CSS vignette over the canvas; accents stay gold #D6A45D, UI chips use bg/60 + backdrop blur.

## Navigation

Phone: no hamburger/sidebar; floating pill tab bar (icons + labels) fixed 16px above the bottom edge, hidden on /watch. Desktop keeps the top header links.

## Visual refresh v2 (blue-hour film look)

Reference: director on a blue-lit set (electric cobalt, teal haze, near-black navy, one warm red accent).
- Palette: more saturated and colder than v1 (see table). Gold stays the only warm CTA colour.
- `body::before` aurora: 3 soft radial glows (cobalt top-right, cyan bottom-left, faint gold bottom) drifting for 26 s. Off for reduced motion.
- `.glass`: faint white gradient fill, hairline border, inset top highlight, blur(10px). Used on cards, tab bar, secondary buttons. Not used over the WebGL hall.
- `.sheen` + `PointerLight`: a blue specular highlight follows the finger/pointer over cards (`--mx/--my`).
- `.lift`: cards rise 4 px with a cobalt shadow on hover. `.btn-glow`: gold CTA glow.
- `.reflect` / `.reflect-sm`: `-webkit-box-reflect` glossy floor under the hero title and the about portrait (Chromium/Android).
- `.streak`: slow lens-flare streak across the hero. `template.tsx`: `.page-in` fade/rise on every navigation.
- UX: three-step strip on the home page (pick a video, watch in the hall, read the article), eyebrow labels on section/page headings, "all articles" back link on articles, floating bottom tab bar on phones.

- Hero: personal photo full-bleed behind the text, turned on by a flickering projector (3.4 s, then a faint hum), with a light cone and animated grain. Photo comes from admin Settings (`Profile.photo`).
- Rule: no transform/filter on ancestors of fixed full-screen UI (the hall).
- Hero flicker is realistic, not a blink: lamp strike, 24 fps noise, gate weave, dust/scratch, hot-spot. No header/footer/tab bar inside the hall.
- Perf rule: no backdrop-filter, blend modes or per-frame filters on large areas; animate only opacity/transform. Glass = gradient + hairline border.
- Hero = camera viewfinder HUD + lower-third text over the projector portrait.
- Hero light = directional shaft from the top-right projector booth (old cinema look), drifting dust, lit-side highlight; no centred cone, no HUD.
- Hero: dark photo + conic-mask "lit" copy = the face is revealed only inside the projector cone (soft edges, top-right apex).
- Hero photo: placed by explicit math (cover + zoom + focus), cone aimed at an admin-picked face point; desktop photo on the left 58 %, text on the right.

## Typography update

Primary font is now TRY Vesterbro (weights 300/400/500/700/800/900 = Light/Regular/Medium/Bold/ExtraBold/Poster), with Vazirmatn as fallback. Hero title ExtraBold.
