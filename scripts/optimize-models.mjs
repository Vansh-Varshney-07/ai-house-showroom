// Optional @gltf-transform/cli pass; no-op with clear message if not installed.
import {execSync} from 'child_process';import {readdirSync} from 'fs';
try{execSync('npx --no-install gltf-transform --version',{stdio:'pipe'})}
catch{console.log('gltf-transform not installed; Blender DRACO output kept as-is. Install: npm i -D @gltf-transform/cli');process.exit(0)}
for(const f of readdirSync('public/models').filter(f=>f.endsWith('.glb'))){
 execSync(`npx gltf-transform optimize public/models/${f} public/models/${f} --compress draco --texture-size 512`,{stdio:'inherit'});}
