Optional 3D models for the cinema hall (components/video/Cinema3D.tsx). If a file is missing the procedural version is used.

hall.glb  (replaces the whole procedural room)
  - a mesh whose name contains "screen" gets the live video texture (UVs in glTF convention)
  - empty/any nodes named Seat_0 ... Seat_14 mark the seats (row-major, 5 per row, 3 rows); Seat_12 is the viewer's seat
  - an empty node named "Viewer" (or "Camera"/"Eye") sets the camera eye position
  - lights are added by the code (they follow the film colours); baked lighting in the model is fine, keep it dark
  - keep it under ~3 MB (Draco/meshopt compression is not wired yet, ask before relying on it)

person.glb  (replaces the cute procedural figure)
  - origin at the seat cushion, about 1.1 units tall, facing -Z (towards the screen), low-poly
