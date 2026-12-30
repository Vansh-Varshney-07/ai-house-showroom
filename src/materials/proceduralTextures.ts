import * as THREE from 'three';
import {paint,paintKeys,type Pixels} from './texturePaint';
/** Turns painted pixels (texturePaint.ts) into shared three.js textures. Zero network downloads. */
export interface TextureSet{map:THREE.CanvasTexture;roughnessMap:THREE.CanvasTexture;normalMap:THREE.CanvasTexture}
const cache=new Map<string,TextureSet>(); let maxAniso=8;
export function setTextureAnisotropy(renderer:THREE.WebGLRenderer){
  maxAniso=Math.min(innerWidth<768?4:8,renderer.capabilities.getMaxAnisotropy());
  cache.forEach(t=>Object.values(t).forEach(x=>{x.anisotropy=maxAniso;x.needsUpdate=true;}));
}
export function textureCacheSize(){return cache.size;}
export function disposeProceduralTextures(){cache.forEach(t=>Object.values(t).forEach(x=>x.dispose()));cache.clear();}
const painted=new Map<string,Pixels>();
/** Paints every set in background workers so the page stays responsive. Anything a worker
 * cannot deliver is simply painted on demand by getSet. */
export function prepaint(onProgress?:(done:number,total:number)=>void):Promise<void>{
  const queue=paintKeys(),total=queue.length;let done=0;
  const lane=()=>new Promise<void>(end=>{let w:Worker;
    try{w=new Worker(new URL('./texturePaint.worker.ts',import.meta.url),{type:'module'});}catch{return end();}
    const stop=()=>{w.terminate();end();},next=()=>{const k=queue.shift();if(k)w.postMessage(k);else stop();};
    w.onmessage=(e:MessageEvent<Pixels&{key:string}>)=>{painted.set(e.data.key,e.data);onProgress?.(++done,total);next();};
    w.onerror=stop;next();});
  return Promise.all(Array.from({length:Math.max(1,Math.min(6,(navigator.hardwareConcurrency||4)-1))},lane)).then(()=>{});}
function toTex(px:Uint8ClampedArray,s:number,srgb:boolean){
  const c=document.createElement('canvas');c.width=c.height=s;
  c.getContext('2d')!.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>,s,s),0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=maxAniso;return t;}
function getSet(key:string):TextureSet{
  const hit=cache.get(key);if(hit)return hit;
  const p=painted.get(key)??paint(key);painted.delete(key);
  const set={map:toTex(p.albedo,p.size,true),roughnessMap:toTex(p.rough,p.size,false),normalMap:toTex(p.normal,p.size,false)};
  cache.set(key,set);return set;}
export const marbleStatuarioTile=()=>getSet('marbleStatuario');
export const marbleNero=()=>getSet('marbleNero');
export const walnutPlank=()=>getSet('walnutPlank');
export const deckTeakPlank=()=>getSet('deckTeak');
export const herringboneWalnut=()=>getSet('herringbone');
export const herringboneOak=()=>getSet('herringboneOak');
export const boucleWeave=()=>getSet('boucle');
export const wovenRug=()=>getSet('rug');
export const travertineStoneTile=()=>getSet('travertine');
export const poolMosaic=()=>getSet('poolMosaic');
export const waterNormalSet=()=>getSet('water');
export const jaaliBacklit=()=>getSet('jaali');
export const wallPlaster=()=>getSet('plaster');
export const mossLawn=()=>getSet('moss');
export const brushedMetal=()=>getSet('brushed');
/** Soft dark contact shadow on fully transparent canvas (Part 5: no white slab).
 * Alpha-only radial falloff; material colour black, depthWrite false, y=-0.16. */
let contactTex:THREE.CanvasTexture|null=null;
export function baseContactShadow(){
  if(contactTex)return contactTex;
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d',{willReadFrequently:true})!;
  ctx.clearRect(0,0,512,256); // rgba(0,0,0,0) everywhere first
  ctx.save();ctx.translate(256,128);ctx.scale(1,.5);ctx.translate(-256,-256);
  const g=ctx.createRadialGradient(256,256,30,256,256,256);
  g.addColorStop(0,'rgba(6,12,20,0.55)');g.addColorStop(.68,'rgba(6,12,20,0.34)');
  g.addColorStop(1,'rgba(6,12,20,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,512,512);ctx.restore();
  contactTex=new THREE.CanvasTexture(c);return contactTex;}
/** clone a set's maps with own repeat (for non-floor use) */
export function repeated(set:TextureSet,rx:number,ry=rx):TextureSet{
  const cl=(t:THREE.CanvasTexture)=>{const c=t.clone();c.repeat.set(rx,ry);c.needsUpdate=true;return c;};
  return{map:cl(set.map),roughnessMap:cl(set.roughnessMap),normalMap:cl(set.normalMap)};}
