Optional 3D models for the cinema hall (components/video/Cinema3D.tsx).

- `hall.glb`   : replaces the procedural room. Optional named nodes: `Screen` (a flat mesh, gets the video texture) and
                 `Seat_0` ... `Seat_14` (empty/any objects whose position marks each seat; seat 12 is the viewer).
- `person.glb` : replaces the procedural cute figure (origin at the seat, ~1.1 units tall, facing -Z / the screen).

If a file is missing the procedural version is used. Keep files small (< 2 MB, Draco/meshopt compressed if possible).
