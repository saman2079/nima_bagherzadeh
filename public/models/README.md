Optional 3D models for the cinema hall (components/video/Cinema3D.tsx). If a file is missing the procedural (box) hall is used.

hall.glb  (current file: "Cinema/Movie Theater interior", 15 MB, mm units, node scale 0.001)
  Cinema3D.tsx contains the layout of THIS model (screen box `wall_screen`, 6 rows x 7 seats, door at the back wall, camera path
  and seat coordinates). If you replace the file with a different hall, update the layout block (search `hallMode`) too.
  The 15 MB size is heavy for phones; compress later (gltf-transform / meshopt / Draco) or reduce geometry.

person.glb  (replaces the cute procedural figure)
  origin at the seat cushion, about 1.1 units tall, low-poly; the code rotates it to face the screen.

Compression: hall.glb in the repo is already optimized with `python3 scripts/optimize-glb.py original.glb public/models/hall.glb`
(dedup, 16-bit quantized positions via KHR_mesh_quantization, no UVs, merged vertices on over-detailed small objects): 15 MB -> ~5 MB.
