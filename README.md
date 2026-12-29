# AI House Showroom
3,250 sq.ft. 3BHK apartment — Concept 2: Modern Italian Opulence. Three.js cutaway showroom (Parts 1-6: scaffold, asset loader, PBR/lighting, camera/tour/walk, look-dev hotfix + animated doors/cutaway/concepts, GLB export pipeline + 7 DRACO packs 8.38MB).
Run: npm install && npm run dev
Live: https://ai-house-showroom.vercel.app
Randomness/imperfection pass (living-room proof, local only pending approval):
seeded per-slab marble tone/roughness + masked wall/fabric noise + subtle
grain/vignette, in src/materials/randomness.ts. A/B switch: ?randomness=0
disables the whole pass in the same build.

## Level 2 (Better HTML pass)
Assumptions: existing Vercel multi-pack DRACO GLB architecture kept (no base64
single-file inline); puja empty, dining no pendant, 39v2 chimney, Room1 no WC,
Room2 no tub, gaming sofa dx+0.25 preserved; contact blank by default
(src/showroomConfig.ts); lightmaps pending until baked (zero 404 fallback).
Features: dual daylight+lamps lightmap pipeline, interactables.json +
proximity/click doors (O/C), navgrid click-floor A* + Tab standing spots +
20cm walk test, 2D SVG plan (click-jump, Save as SVG), 6-category finishes,
sun arc [/] + lamps L + walk-only sky, welcome card, WebXR Enter VR when
supported.
- Bake lightmaps: blender -b scene.blend --python tools/blender/bake_lightmaps.py -- --out public/lightmaps
  (never recalculate normals on open walls; then set manifest status ready)
- Walkability: node scripts/audit-walkability.mjs  /  __SHOWROOM_DEBUG__.runWalkTest()
- Self-test + screenshots: npm run build && python3 -m http.server 4173 --directory dist & node scripts/selftest.mjs
- Phone/Quest HTTPS: npm run build && node scripts/serve-https.mjs  (https://<LAN-IP>:8443)
Bugs fixed this pass: L reassigned lamps (Shift+L loop), pending lightmaps
fetch nothing, appliance doors without interiors locked closed.

Layout correction 2026-12-29: Kitchen and Puja separate rooms, solid walls, no connection. Puja NE bx5.85-8.2 by2.3-4.1, only entry from Drawing doorway by4.1 bx6.9-7.9; not entrance, not kitchen. Utility SE.

Layout correction: Kitchen entry only from Drawing/DrawingWest beside Puja, doorway by4.1 bx4.8-5.7; Puja entry by4.1 bx6.9-7.9. Kitchen-Puja wall solid, foyer-utility wall solid.
