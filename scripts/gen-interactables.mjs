// Writes public/models/interactables.json from the shared floor plan (src/data/layout.ts).
import {build} from 'esbuild';import {writeFileSync} from 'node:fs';
const r=await build({entryPoints:['src/data/interactables.ts'],bundle:true,write:false,format:'esm',platform:'node',logLevel:'error'});
const {INTERACTABLES}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
writeFileSync('public/models/interactables.json',JSON.stringify({units:'metres, degrees; world space, north is -z',interactables:INTERACTABLES},null,1));
console.log('interactables:',INTERACTABLES.length);
