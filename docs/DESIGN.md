# Design guide

Mood: cinematic blue hour. Deep navy darkness, soft light, large imagery, minimal, no clutter.

## Palette (dark only)

| Token | Hex | Use |
| --- | --- | --- |
| `bg` | `#071321` | page background (Midnight Navy) |
| `surface` | `#0B1220` / `#142B43` | gradient base / cards (Dusk Blue) |
| `surface-2` | `#151F30` | section backgrounds |
| `text` | `#E8EDF5` | main text |
| `text-muted` | `#9AA8BA` | secondary text |
| `haze` | `#7596B5` | links, highlights (Blue Haze) |
| `steel` | `#426786` | complementary blue, borders, hover |
| `accent` | `#D6A45D` | gold accent, used sparingly (CTA, active state) |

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
