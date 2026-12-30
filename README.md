# AI House Showroom

Browser 3D showroom of a 3,250 sq.ft. 3 BHK apartment, Concept 2: Modern Italian Opulence. Vite, TypeScript and Three.js. Everything is served locally: no external requests.

## Run it

Needs Node 20 or newer.

    npm install
    npm run dev        # development server
    npm run build      # unpacks models, writes interactables.json, type-checks, builds dist/
    npm run preview    # serves dist/ at http://localhost:4173

`dist/` is a static site. It must be served over http; opening `dist/index.html` as a file will not work.

## Controls

| Input | Action |
|---|---|
| Drag, wheel, pinch | Orbit and zoom |
| Click a room (tap, then Enter, on a phone) | Fly into it |
| W A S D, or click the floor | Walk (walk mode) |
| Tab | Next room (walk mode) |
| O / C | Open / close all doors; click a door for just that one |
| M | Next mood: day, golden, night |
| L / Shift+L | Lamps on or off / tour loop |
| [ and ] | Move the sun |
| R | Photoreal comparison |
| H | Hide the controls |
| Space, arrows, Esc | Pause tour, previous/next stop, exit |

URL options: `?welcome=0` skips the welcome card, `?randomness=0` turns off material variation, `?low=1` uses lighter effects, `?tour=1` starts the tour.

## Tests

Tests use the installed Google Chrome and need `npm run build` first.

    npm test                  # 50 behaviour checks
    npm run test:loading      # loading screen: normal, missing model, slow line, no workers
    npm run test:walk         # walkability only (same as scripts/audit-walkability.mjs)
    npm run shots             # screenshots into out/verify_shots
    npm run report            # debug audit, walk test, network table into out/report-data.json

`window.__SHOWROOM_DEBUG__` exposes `getTourState`, `getPhotorealState`, `getFinalAudit` and `runWalkTest`.

## Where things are

- `src/data/layout.ts`: the single source for rooms, walls, doors and glass. The 3D shell, 2D plan and walk grid are all built from it.
- `src/assets/heroSwap.ts`, `zoneSwap.ts`: where each model part is placed, moved or left out.
- `src/materials/texturePaint.ts`: procedural textures, painted in background workers.
- `src/scene/warmUp.ts`: builds shaders before the first frame, so the page does not freeze.
- `src/showroomConfig.ts`: contact link, blank by default.

## Still to be produced in Blender

Blender was not installed on the build machine. With it:

    node tools/render/export-scene.mjs
    blender -b --factory-startup -P tools/render/render_cycles.py -- out/cycles 128

This renders the 11 live camera views. Save them to `public/renders/` and set their status in `renders.json`. These two scripts: the export has been run, the render has not.

    blender -b scene.blend --python tools/blender/bake_lightmaps.py -- --out public/lightmaps

This bakes lightmaps. Set each one to `ready` in `public/lightmaps/manifest.json`; until then nothing is fetched.

## Phone or headset on the same Wi-Fi

    npm run build && npm run serve:https

Open the printed address and accept the self-signed certificate warning. Needs `openssl`.

## Deploy

Nothing has been deployed. On Vercel, import the folder with build command `npm run build` and output `dist`; `vercel.json` sets caching and security headers. If the address differs from the one in `index.html`, update `og:url` and `og:image`. Files under `/models` are cached for a year, so rename a model if you change it after going live.
