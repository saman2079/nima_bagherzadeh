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
