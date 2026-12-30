# Verification report

Production build tested in Google Chrome (headless, RTX 4050 laptop) on 30 December 2026. Screenshots: `out/verify_shots/` (44).

## Summary
- `tsc --noEmit` and `npm run build`: clean.
- Behaviour checks: 50 of 50. Loading checks: 4 of 4.
- Console errors, warnings, failed or external requests: none, except in the test that blocks a model on purpose.
- First view on a cold browser: about 4 s when the PC is otherwise idle (8 s before the loading work), 7.4 s in one run with other tests going. Measured from a local server, so real download time comes on top.

## Checklist
| Requirement | Result | Note |
|---|---|---|
| Puja room empty, no duplicate | PASS | Checked in screenshots |
| Kitchen and puja separate, both entered from the drawing side | PASS | |
| Dining: oval table, 8 chairs, no pendant | PASS | |
| Kitchen: chimney, counter, pantry, herringbone | PASS | |
| Dressing without WC, closet without tub, full washroom | PASS | |
| Bed 3 gaming sofa clear of wall and walkway | PARTIAL | Clear in the walk test. `bed3SofaDxVerified` is not reported: the layout moved, so the old offset no longer applies |
| Ivory tones, no white blowout | PARTIAL | 0.58% of the opening view is brighter than `#e5dfd4`; 0.001% is near pure white |
| Clear walkways, 18 standing spots | PASS | 18 of 18, doors open and closed |
| Foyer mirror, double door, handles move with leaves | PASS | |
| 11 presets, 14-stop and 6-stop tours | PASS | |
| Day, golden, night, sun arc, lamps | PASS | |
| Curtains, finishes, concepts, 2D plan with SVG export | PASS | |
| Welcome, fly-home, hover and tap to enter | PASS | |
| Phone layout | PASS | Emulated 390 x 844; not tried on a real phone |
| Photoreal comparison | PARTIAL | Works. 8 of 11 images, and those show an earlier design from other angles |
| Matching Cycles renders | FAIL | Blender is not installed here; scripts are included |
| Lightmaps | FAIL | None baked, so `lightmapsReady` is 0. Lighting is real-time |
| Opening wardrobes, appliances and drawers | FAIL | Only the front doors and sliding glass open. The others have no modelled interior |
| True scale | FAIL | Not claimed. See ASSUMPTIONS.md |
| VR headset | NOT TESTED | Button appears only where supported |
| Safari, Firefox | NOT TESTED | |
| Deployed | NOT DONE | Needs the owner's go-ahead |

## Debug audit
```json
{
 "webglVersion": 2,
 "dpr": 1,
 "avgFps": 163,
 "drawCalls": 1248,
 "triangles": 612113,
 "loadedPacks": 7,
 "totalModelMB": 8.38,
 "lightmapsReady": 0,
 "rendersReady": 8,
 "consoleErrors": 0,
 "failedRequests": 0,
 "pujaOwner": "hero-core"
}
```
`drawCalls` counts every pass of a frame.

## Walk test
```json
{
 "open": {
  "doorsOpen": true,
  "reachedSpots": 18,
  "totalSpots": 18,
  "unreachable": [],
  "stuckEvents": 0,
  "bodyRadiusM": 0.2,
  "gridM": 0.1,
  "furnitureCells": 9096
 },
 "closed": {
  "doorsOpen": false,
  "reachedSpots": 18,
  "totalSpots": 18,
  "unreachable": [],
  "stuckEvents": 0,
  "bodyRadiusM": 0.2,
  "gridM": 0.1,
  "furnitureCells": 9096
 }
}
```

## Network
Local server, so cache headers are not shown. `vercel.json` sets a one-year cache for models, decoder, lightmaps and renders, and 60 s for their lists.

| Status | kB | File |
|---|---|---|
| 200 | 1.3 | `/?welcome=0` |
| 200 | 11.5 | `/assets/index-iHkltdKL.css` |
| 200 | 773.5 | `/assets/index-kxxnO8vV.js` |
| 200 | 653.2 | `/models/deck-pool.glb` |
| 200 | 1272.9 | `/models/core-living-foyer-puja.glb` |
| 200 | 839.6 | `/models/kitchen-pantry.glb` |
| 200 | 1568.9 | `/models/bed1-upper.glb` |
| 200 | 759.3 | `/models/bed2-lower.glb` |
| 200 | 1113.6 | `/models/rooms-123.glb` |
| 200 | 1976.2 | `/models/bed3-gaming.glb` |
| 200 | 0.2 | `/favicon.svg` |
| 200 | 6.4 | `/assets/texturePaint.worker-CL90t4AR.js` |
| 200 | 6.4 | `/assets/texturePaint.worker-CL90t4AR.js` |
| 200 | 6.4 | `/assets/texturePaint.worker-CL90t4AR.js` |
| 200 | 6.4 | `/assets/texturePaint.worker-CL90t4AR.js` |
| 200 | 6.4 | `/assets/texturePaint.worker-CL90t4AR.js` |
| 200 | 6.4 | `/assets/texturePaint.worker-CL90t4AR.js` |
| 200 | 1.5 | `/renders/renders.json` |
| 200 | 2.1 | `/lightmaps/manifest.json` |
| 200 | 187.9 | `/draco/draco_decoder.wasm` |
| 200 | 57.1 | `/draco/draco_wasm_wrapper.js` |
| 200 | 0.2 | `/favicon.svg` |

Console messages: none

## Every check
- PASS walk Walk test, front door open: 18 of 18
- PASS walk Walk test, front door closed: 18 of 18
- PASS tour Foyer stop opens the front door only
- PASS walk Walking the route to 8 rooms arrives without getting stuck
- PASS looks Concept switch recolours and Concept 2 restores exactly
- PASS walk W key moves forward
- PASS walk Tab jumps to a room
- PASS walk Walk mode: full walls, ceiling and sky
- PASS walk Esc leaves walk mode and restores the cutaway
- PASS tour Deck stop opens the deck glass
- PASS looks Finishes: 6 categories of 8
- PASS doors Doors button opens all five
- PASS doors Handles and leaves move together (82 degrees)
- PASS looks Door finish changes the door, not the furniture
- PASS looks Finish is saved in the link
- PASS tour Full tour visits 14 stops in order
- PASS tour Esc stops the tour and closes the doors again
- PASS tour Quick tour has 6 stops
- PASS tour Full tour runs about 75 s and ends by itself
- PASS doors C closes them
- PASS doors Clicking the front door toggles only it
- PASS tour Dragging pauses the tour
- PASS doors Curtains draw in 0.8 to 1.2 s
- PASS doors interactables.json matches the scene
- PASS looks Finish survives a reload
- PASS looks Reset restores the concept colour
- PASS looks Shift+L toggles tour loop
- PASS looks L switches lamps off
- PASS looks ] moves the sun
- PASS looks Mood change is smooth and takes 0.9 to 1.4 s
- PASS layout 1920x1080: 24 px margins, nothing cut off or overlapping
- PASS views R opens the comparison with a loaded image
- PASS views Arrow keys move the wipe
- PASS views A room without a render says so, with no broken image
- PASS views 2D plan lists all 20 spaces
- PASS views Plan saves as SVG
- PASS phone Phone: every visible control is at least 44 px
- PASS phone Phone: page does not scroll sideways
- PASS entry Shared link restores view, mood and concept
- PASS phone Phone: first tap only highlights
- PASS layout 1440x900: 24 px margins, nothing cut off or overlapping
- PASS layout 1366x768: 24 px margins, nothing cut off or overlapping
- PASS phone Phone: Enter flies into the room
- PASS layout 1280x720: 24 px margins, nothing cut off or overlapping
- PASS views Keyboard room choice flies to it
- PASS entry Reduced motion jumps instead of flying
- PASS entry Welcome card shows and takes focus
- PASS entry Fly-home runs
- PASS entry and lands exactly on the preset
- PASS entry Welcome card shows once per session
- PASS loading normal : visible after 7419 ms, 7 packs, frames running true
- PASS loading one model missing : visible after 5320 ms, 6 packs, frames running true
- PASS loading slow connection : visible after 6215 ms, 7 packs, frames running true
- PASS loading no worker support : visible after 4362 ms, 7 packs, frames running true
