// Exports the live scene (golden hour, 1.2 m cutaway) plus every preset camera for Blender Cycles.
import {chromium} from 'playwright-core';import {createServer} from 'vite';import fs from 'node:fs';
const out='out/cycles';fs.mkdirSync(out,{recursive:true});
const s=await createServer({server:{port:0,host:'127.0.0.1'},logLevel:'error',optimizeDeps:{include:['three','three/addons/exporters/GLTFExporter.js','three/addons/utils/BufferGeometryUtils.js']}});await s.listen();
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(s.resolvedUrls.local[0]+'?welcome=0');
await p.addScriptTag({type:'module',content:`import {GLTFExporter} from '/@id/three/addons/exporters/GLTFExporter.js';import {mergeGeometries} from '/@id/three/addons/utils/BufferGeometryUtils.js';import * as THREE from '/@id/three';window.__EX__={GLTFExporter,mergeGeometries,THREE};`});
await p.waitForFunction(()=>window.__EX__&&window.__SHOWROOM_DEBUG__?.getFinalAudit().loadedPacks>=7&&!document.querySelector('#loading:not(.done)'),null,{timeout:90000});
const [dl,cams]=await Promise.all([p.waitForEvent('download',{timeout:120000}),p.evaluate(async()=>{
  const {GLTFExporter,mergeGeometries,THREE}=window.__EX__,d=window.__SHOWROOM_DEBUG__,root=new THREE.Group();d.apartmentRoot.updateMatrixWorld(true);
  d.apartmentRoot.traverseVisible(o=>{if(!o.isMesh||/contact_shadow|gaming_led$/.test(o.name)&&/contact/.test(o.name))return;
    let g=o.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    if(o.isInstancedMesh){const list=[],m=new THREE.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);list.push(g.clone().applyMatrix4(m));}g=mergeGeometries(list,false);}
    g.applyMatrix4(o.matrixWorld);const m=(Array.isArray(o.material)?o.material[0]:o.material).clone();m.name=(Array.isArray(o.material)?o.material[0]:o.material).name||o.name;m.clippingPlanes=null;
    const n=new THREE.Mesh(g,m);n.name=(/_tall_|door_leaf|Door_/.test(o.name)?'CUTTALL_':/_hero_/.test(o.name)?'CUTHERO_':'')+o.name;root.add(n);});
  const buf=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,maxTextureSize:2048});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf]));a.download='scene.glb';a.click();
  const mod=await import('/src/camera/cameraPresets.ts');return mod.PRESETS.filter(q=>q.hud).map(q=>({id:q.id,label:q.label,mode:q.mode,fov:q.fov,pos:q.pos.toArray(),target:q.target.toArray(),orthoHeight:19.6}));})]);
await dl.saveAs(out+'/scene.glb');fs.writeFileSync(out+'/cameras.json',JSON.stringify(cams,null,1));
console.log('scene.glb',(fs.statSync(out+'/scene.glb').size/1e6).toFixed(1)+' MB',cams.length,'cameras');await b.close();await s.close();process.exit(0);
