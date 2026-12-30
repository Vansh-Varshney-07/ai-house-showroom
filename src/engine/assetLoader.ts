import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MANIFEST_BY_ID} from '../data/manifest';
import {ZONE_PLACEMENTS,MASTER_CHAIR_INSTANCES} from '../data/placements';
import {toThreePos} from './coords';
import {upgradeLoadedMaterials,applyProxyMaterial} from '../materials/upgradeLoadedMaterials';

const draco=new DRACOLoader(); draco.setDecoderPath('/draco/');
const gltf=new GLTFLoader(); gltf.setDRACOLoader(draco);
/** Shared master cache: each GLB fetched once, clones share geometry/material. */
export const masterCache=new Map<string,Promise<THREE.Group>>();
export const loadedZones=new Set<string>(); let placeholders=0; const activeMasters=new Set<string>();
export function cloneShared(group:THREE.Group):THREE.Group{return group.clone(true);} // clone shares BufferGeometry+Material refs
function stripArtifacts(root:THREE.Object3D,zoneId=''){
  const kill:THREE.Object3D[]=[];
  root.traverse(o=>{ if(/^(Ground|Studio)/.test(o.name)||o instanceof THREE.Camera||o instanceof THREE.Light)kill.push(o);
    if(/^ROOM[123]_/.test(zoneId)&&o instanceof THREE.Mesh&&/(Wall|DoorLeaf|DoorFlute|DoorHandle|FeaturePanel)/.test(o.name)){o.scale.y*=0.45;o.position.y*=0.45;} });
  kill.forEach(o=>o.removeFromParent());
}
export function loadMaster(id:string):Promise<THREE.Group>{
  const hit=masterCache.get(id); if(hit)return hit;
  const entry=MANIFEST_BY_ID.get(id); const url=entry?.url??`/models/${id}.glb`;
  const p=new Promise<THREE.Group>((resolve,reject)=>{
    gltf.load(url,g=>{stripArtifacts(g.scene);upgradeLoadedMaterials(g.scene);activeMasters.add(id);resolve(g.scene);},
      undefined,err=>{ // one retry, then reject to caller fallback
        gltf.load(url,g=>{stripArtifacts(g.scene);upgradeLoadedMaterials(g.scene);activeMasters.add(id);resolve(g.scene);},undefined,()=>reject(err));});
  });
  masterCache.set(id,p); return p;
}
/** Part 7: direct GLB load with byte progress (DRACO decoder local /draco/). */
export function loadGLB(url:string,onProgress?:(loaded:number,total:number)=>void):Promise<THREE.Group>{
  const load=()=>new Promise<THREE.Group>((resolve,reject)=>{
    gltf.load(url,g=>{stripArtifacts(g.scene);resolve(g.scene);},
      e=>onProgress?.(e.loaded,e.total),reject);});
  const early=prefetched.get(url);if(!early)return load();prefetched.delete(url);
  return early.then(buf=>buf?gltf.parseAsync(buf,'').then(g=>{onProgress?.(buf.byteLength,buf.byteLength);stripArtifacts(g.scene);return g.scene;}):load());}
/** starts downloads while the materials are still being painted; a failed one is retried by loadGLB */
const prefetched=new Map<string,Promise<ArrayBuffer|null>>();
export function prefetchGLB(urls:string[]){for(const u of urls)prefetched.set(u,fetch(u).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));}
function massingBlock(w:number,d:number,h:number,label:string){
  placeholders++;
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    new THREE.MeshStandardMaterial({color:0xd8cfc0,roughness:0.95}));
  m.name='ShellProxy_'+label; m.userData.placeholder=true; applyProxyMaterial(m,label); return m;
}
export async function loadZone(zoneId:string,parent:THREE.Object3D,opts:{signal?:AbortSignal;onProgress?:(pct:number,label:string)=>void}={}){
  const z=ZONE_PLACEMENTS.find(v=>v.zoneId===zoneId); if(!z)throw new Error('unknown zone '+zoneId);
  if(loadedZones.has(zoneId))return parent.getObjectByName(zoneId);
  const group=new THREE.Group(); group.name=zoneId; group.userData.cellId=zoneId;
  group.position.copy(toThreePos(...z.blender)); group.scale.setScalar(z.scale); parent.add(group);
  opts.onProgress?.(10,'Loading '+zoneId);
  try{
    if(opts.signal?.aborted)throw new DOMException('aborted','AbortError');
    const master=await loadMaster(z.source); // assembly GLB when exported
    const inst=cloneShared(master); stripArtifacts(inst,zoneId); group.add(inst);
  }catch(e){
    if(e instanceof DOMException&&e.name==='AbortError')throw e;
    console.warn('[showroom] GLB missing, massing fallback',zoneId);
    const [w,d,h]=z.footprint; const block=massingBlock(w/z.scale,d/z.scale,h,zoneId);
    block.position.set(w/z.scale/2,h/2,-d/z.scale/2); group.add(block);
  }
  loadedZones.add(zoneId); opts.onProgress?.(100,zoneId+' ready'); return group;
}
export function getStats(renderer?:THREE.WebGLRenderer,scene?:THREE.Scene){
  let triangles=0; scene?.traverse(o=>{if(o instanceof THREE.Mesh){const g=o.geometry;triangles+=Math.round((g.index?g.index.count:g.attributes.position.count)/3);}});
  return {loadedZones:[...loadedZones],activeMasters:[...activeMasters],
    instancedChairCount:MASTER_CHAIR_INSTANCES.length,placeholders,
    drawCalls:renderer?.info.render.calls??0,triangles};
}
