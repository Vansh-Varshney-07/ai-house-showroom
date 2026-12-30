// Unpacks the bundled models into public/. Local files only: nothing is downloaded, and existing files are kept.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const FILES=[...['core-living-foyer-puja','deck-pool','kitchen-pantry','bed1-upper','bed2-lower','rooms-123','bed3-gaming'].map(n=>[`${n}.glb`,'public/models/']),
  ['draco_decoder.wasm','public/draco/'],['og-cover.jpg','public/']];
for(const[name,dir]of FILES){
  if(existsSync(dir+name))continue;
  const packed=`models-packed/${name}.gz.b64`;
  if(!existsSync(packed)){console.error(`Missing ${dir+name}, and no ${packed} to restore it from.`);process.exit(1);}
  mkdirSync(dir,{recursive:true});writeFileSync(dir+name,gunzipSync(Buffer.from(readFileSync(packed,'utf8'),'base64')));console.log('unpacked',dir+name);}
