# GLB Export (Part 6)
All packs: `blender -b --python tools/blender/export_showroom_glb.py -- --pack all --items-dir ~/workspace/ai-house/items --out-dir public/models`
One pack: `--pack core-living-foyer-puja`. Then `npm run manifest:models` (sizes/sha256/status; pending = proxy, zero 404).
Optional: `npm run optimize:models` (@gltf-transform/cli if installed).
Inspect: `blender -b <file.blend> --python tools/blender/inspect_blend.py`
Budgets: core ≤4MB/120k tris, others ≤2.2/1.8MB/80k, total ≤15MB target. Material names preserved for upgradeLoadedMaterials; textures downscaled 1024 hero/512 else; DRACO level 6.
Missing textures: procedural nodes drop in glTF by design — Three.js library materials replace by name. Check export_report.json warnings.
