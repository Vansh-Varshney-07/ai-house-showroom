// Unpack GLB/draco binaries committed as gzip+base64 text (snapshot push
// cannot carry binaries). Runs before vite build; fetches from GitHub raw
// when the packed files are not in the deployment source.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const RAW = 'https://raw.githubusercontent.com/Vansh-Varshney-07/ai-house-showroom/main/models-packed/';
const FILES = [
  ['core-living-foyer-puja.glb', 'public/models/'],
  ['deck-pool.glb', 'public/models/'],
  ['kitchen-pantry.glb', 'public/models/'],
  ['bed1-upper.glb', 'public/models/'],
  ['bed2-lower.glb', 'public/models/'],
  ['rooms-123.glb', 'public/models/'],
  ['bed3-gaming.glb', 'public/models/'],
  ['draco_decoder.wasm', 'public/draco/'],
];

// Text assets too large / unnecessary for inline deployment source.
const RAW_ROOT = 'https://raw.githubusercontent.com/Vansh-Varshney-07/ai-house-showroom/main/';
for (const rel of ['public/draco/draco_decoder.js', 'public/draco/draco_wasm_wrapper.js',
                   'public/models/manifest.json', 'public/models/export_report.json',
                   // large src files excluded from inline deploy payload (argv limit)
                   'src/scene/baseShell.ts', 'src/materials/proceduralTextures.ts',
                   'src/materials/materialLibrary.ts','src/scene/foliageFactory.ts',
                   'src/materials/randomness.ts','src/assets/heroSwap.ts','src/assets/zoneSwap.ts',
                   'src/camera/walkController.ts','src/main.ts','src/scene/lightingRig.ts',
                   'src/materials/upgradeLoadedMaterials.ts','src/materials/floorMaterials.ts',
                   'src/camera/cameraRig.ts','src/ui/hud.ts','src/scene/postFX.ts']) {
  if (!existsSync(rel)) {
    const res = await fetch(RAW_ROOT + rel);
    if (!res.ok) throw new Error(`fetch ${rel}: ${res.status}`);
    mkdirSync(rel.split('/').slice(0, -1).join('/'), { recursive: true });
    writeFileSync(rel, await res.text());
    console.log('fetched', rel);
  }
}

for (const [name, dir] of FILES) {
  const packed = `models-packed/${name}.gz.b64`;
  let b64;
  if (existsSync(packed)) {
    b64 = readFileSync(packed, 'utf8');
  } else {
    const res = await fetch(RAW + `${name}.gz.b64`);
    if (!res.ok) throw new Error(`fetch ${name}: ${res.status}`);
    b64 = await res.text();
  }
  const data = gunzipSync(Buffer.from(b64, 'base64'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + name, data);
  console.log('unpacked', dir + name, data.length);
}
