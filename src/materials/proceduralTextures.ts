import * as THREE from 'three';
/** Part 3: seeded seamless Canvas2D PBR maps. Zero network downloads.
 * Each set = albedo (sRGB) + roughness (linear) + Sobel normal (linear). */
export interface TextureSet{map:THREE.CanvasTexture;roughnessMap:THREE.CanvasTexture;normalMap:THREE.CanvasTexture}
type Painter=(c:CanvasRenderingContext2D,s:number,rng:()=>number)=>void;
const cache=new Map<string,TextureSet>(); let maxAniso=8;
export function setTextureAnisotropy(renderer:THREE.WebGLRenderer){
  maxAniso=Math.min(innerWidth<768?4:8,renderer.capabilities.getMaxAnisotropy());
  cache.forEach(t=>Object.values(t).forEach(x=>{x.anisotropy=maxAniso;x.needsUpdate=true;}));
}
export function textureCacheSize(){return cache.size;}
export function disposeProceduralTextures(){cache.forEach(t=>Object.values(t).forEach(x=>x.dispose()));cache.clear();}
function mulberry32(seed:number){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function canvas(s:number){const c=document.createElement('canvas');c.width=c.height=s;return c;}
/** periodic value noise 0..1, tiles at `cells` */
function noiseGrid(rng:()=>number,cells:number){const g=new Float32Array(cells*cells);for(let i=0;i<g.length;i++)g[i]=rng();
  return(x:number,y:number)=>{const fx=x*cells,fy=y*cells,x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;
    const sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),w=(a:number,b:number)=>g[((b%cells+cells)%cells)*cells+((a%cells+cells)%cells)];
    return w(x0,y0)*(1-sx)*(1-sy)+w(x0+1,y0)*sx*(1-sy)+w(x0,y0+1)*(1-sx)*sy+w(x0+1,y0+1)*sx*sy;};}
function fbm(rng:()=>number){const o=[4,8,16,32].map(c=>noiseGrid(rng,c));
  return(x:number,y:number)=>o[0](x,y)*.45+o[1](x,y)*.28+o[2](x,y)*.17+o[3](x,y)*.10;}
/** paint per-pixel via fn(u,v)->[r,g,b,height] ; height drives normal+roughness */
function pixelPaint(s:number,fn:(u:number,v:number)=>[number,number,number,number]){
  const alb=canvas(s),hgt=canvas(s),a=alb.getContext('2d',{willReadFrequently:true})!,h=hgt.getContext('2d',{willReadFrequently:true})!;
  const ai=a.createImageData(s,s),hi=h.createImageData(s,s);
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){const[r,g,b,ht]=fn(x/s,y/s),i=(y*s+x)*4;
    ai.data[i]=r;ai.data[i+1]=g;ai.data[i+2]=b;ai.data[i+3]=255;
    const v=Math.max(0,Math.min(255,ht*255));hi.data[i]=hi.data[i+1]=hi.data[i+2]=v;hi.data[i+3]=255;}
  a.putImageData(ai,0,0);h.putImageData(hi,0,0);return{alb,hgt};}
const hex=(h:string):[number,number,number]=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix=(a:[number,number,number],b:[number,number,number],t:number):[number,number,number]=>
  [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function sobelNormal(hgt:HTMLCanvasElement,strength:number){
  const s=hgt.width,src=hgt.getContext('2d',{willReadFrequently:true})!.getImageData(0,0,s,s).data,out=canvas(s),ctx=out.getContext('2d',{willReadFrequently:true})!;
  const img=ctx.createImageData(s,s),H=(x:number,y:number)=>src[(((y+s)%s)*s+((x+s)%s))*4]/255;
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
    const dx=(H(x+1,y-1)+2*H(x+1,y)+H(x+1,y+1)-H(x-1,y-1)-2*H(x-1,y)-H(x-1,y+1))*strength;
    const dy=(H(x-1,y+1)+2*H(x,y+1)+H(x+1,y+1)-H(x-1,y-1)-2*H(x,y-1)-H(x+1,y-1))*strength;
    const inv=1/Math.hypot(dx,dy,1),i=(y*s+x)*4;
    img.data[i]=(-dx*inv*.5+.5)*255;img.data[i+1]=(dy*inv*.5+.5)*255;img.data[i+2]=(inv*.5+.5)*255;img.data[i+3]=255;}
  ctx.putImageData(img,0,0);return out;}
function roughFromHeight(hgt:HTMLCanvasElement,base:number,span:number){
  const s=hgt.width,src=hgt.getContext('2d',{willReadFrequently:true})!.getImageData(0,0,s,s).data,out=canvas(s),ctx=out.getContext('2d',{willReadFrequently:true})!;
  const img=ctx.createImageData(s,s);
  for(let i=0;i<s*s;i++){const v=Math.max(0,Math.min(1,base+(0.5-src[i*4]/255)*span))*255;
    img.data[i*4]=img.data[i*4+1]=img.data[i*4+2]=v;img.data[i*4+3]=255;}
  ctx.putImageData(img,0,0);return out;}
function toTex(c:HTMLCanvasElement,srgb:boolean){
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=maxAniso;return t;}
function makeSet(key:string,size:number,seed:number,roughBase:number,roughSpan:number,normalStrength:number,
  fn:(rng:()=>number)=>(u:number,v:number)=>[number,number,number,number]):TextureSet{
  const hit=cache.get(key);if(hit)return hit;
  const{alb,hgt}=pixelPaint(size,fn(mulberry32(seed)));
  const set={map:toTex(alb,true),roughnessMap:toTex(roughFromHeight(hgt,roughBase,roughSpan),false),
    normalMap:toTex(sobelNormal(hgt,normalStrength),false)};
  cache.set(key,set);return set;}
const grout=(u:number,v:number,n:number,w:number)=>{const fx=Math.abs((u*n)%1-.5),fy=Math.abs((v*n)%1-.5);
  return Math.max(fx,fy)>.5-w?1:0;};

/** 1. Statuario marble 1024, 2x2 slabs per repeat */
export const marbleStatuarioTile=()=>makeSet('marbleStatuario',1024,11,.22,.18,.5,rng=>{
  const n=fbm(rng),n2=fbm(rng),base=hex('#f2ede3'),soft=hex('#e2dbd0'),vein=hex('#9f9585'),pale=hex('#d8d0c2');
  return(u,v)=>{const warp=n(u,v)*1.6,veinField=Math.abs(Math.sin((u*3+v*1.4+warp)*Math.PI));
    const veinAmt=Math.pow(1-veinField,14),paleAmt=Math.pow(1-Math.abs(Math.sin((u*1.5-v+warp)*Math.PI)),5)*.5;
    const slab=((Math.floor(u*2)+Math.floor(v*2)*2)%4)*.012,g=grout(u,v,2,.004);
    let c=mix(base,soft,n2(u,v)*.55+slab);c=mix(c,pale,paleAmt);c=mix(c,vein,veinAmt*.75);
    c=mix(c,hex('#b5ab9c'),g*.8);return[...c,.72-veinAmt*.25-g*.45] as [number,number,number,number];};});
export const marbleNero=()=>makeSet('marbleNero',512,12,.2,.16,.6,rng=>{
  const n=fbm(rng),base=hex('#18191e'),vein=hex('#cbc2b0'),gold=hex('#d4b16e');
  return(u,v)=>{const w=n(u,v)*2,f=Math.abs(Math.sin((u*2.2+v*3+w)*Math.PI));
    const a=Math.pow(1-f,18),b=Math.pow(1-Math.abs(Math.sin((u*5-v*2+w)*Math.PI)),24);
    let c=mix(base,hex('#26272e'),n(v,u));c=mix(c,vein,a*.9);c=mix(c,gold,b*.55);
    return[...c,.7-a*.3] as [number,number,number,number];};});
function plankFn(tones:string[],rows:number,seedShift=0){
  return(rng:()=>number)=>{const n=fbm(rng),grain=noiseGrid(rng,64),rowTone=Array.from({length:rows},()=>rng());
    const joints=Array.from({length:rows},()=>rng());
    return(u:number,v:number)=>{const row=Math.floor(v*rows),fv=v*rows-row;
      const uu=(u+joints[row])%1,joint=Math.min(uu,1-uu)<.004?1:0,seam=Math.min(fv,1-fv)<.018?1:0;
      const rings=.5+.5*Math.sin((fv*7+n(u*2,v)*2.2+rowTone[row]*3)*Math.PI*2);
      const tone=hex(tones[(row+seedShift)%tones.length]);
      let c=mix(tone,hex('#2e2016'),rings*.28+grain(u,v)*.12);
      c=mix(c,hex('#1e1812'),Math.max(seam,joint)*.85);
      return[...c,.78-rings*.12-Math.max(seam,joint)*.55] as [number,number,number,number];};};}
export const walnutPlank=()=>makeSet('walnutPlank',512,21,.5,.3,.9,plankFn(['#8a6a4e','#7d5f45','#96755a','#86664a'],6));
export const deckTeakPlank=()=>makeSet('deckTeak',512,22,.64,.34,1.2,plankFn(['#8b6a4b','#9e7c59','#ac8965','#7c5d41'],10));
export const herringboneWalnut=()=>makeSet('herringbone',512,23,.48,.3,1,rng=>{
  const n=fbm(rng),tones=['#8a684c','#77563d','#97755a','#81603f'].map(hex);
  return(u,v)=>{const s=6,x=u*s,y=v*s,diag=((Math.floor(x+y)+Math.floor(x-y))%2+2)%2;
    const along=diag?(x+y)%1:(x-y)%1,across=diag?(x-y)%1:(x+y)%1;
    const seam=Math.min(along,1-along)<.03||Math.min(across,1-across)<.03?1:0;
    const id=Math.abs(Math.floor(x+y)*7+Math.floor(x-y)*13)%4;
    const rings=.5+.5*Math.sin((across*6+n(u,v)*2)*Math.PI*2);
    let c=mix(tones[id],hex('#33241a'),rings*.3+(diag?.06:0));c=mix(c,hex('#201812'),seam*.8);
    return[...c,.78-rings*.12-seam*.5] as [number,number,number,number];};});
export const boucleWeave=()=>makeSet('boucle',256,31,.96,.07,1.6,rng=>{
  const n=noiseGrid(rng,48),n2=noiseGrid(rng,96),base=hex('#e8e0d2'),dark=hex('#c8beb0'),lite=hex('#f8f2e6');
  return(u,v)=>{const loop=Math.sin(u*Math.PI*2*36)*Math.sin(v*Math.PI*2*36);
    const t=.5+.5*loop,c=mix(dark,mix(base,lite,t*.5),.35+n(u,v)*.5);
    return[...c,.35+t*.45+n2(u,v)*.2] as [number,number,number,number];};});
export const wovenRug=()=>makeSet('rug',512,32,.98,.04,1,rng=>{
  const n=noiseGrid(rng,64),base=hex('#cec2af'),dark=hex('#a99a83');
  return(u,v)=>{const weave=(Math.floor(u*96)+Math.floor(v*96))%2;
    const border=Math.min(u,v,1-u,1-v)<.045?1:0;
    let c=mix(base,dark,weave*.45+n(u,v)*.3);if(border)c=mix(c,hex('#7f6d5a'),.85);
    return[...c,.55+weave*.2] as [number,number,number,number];};});
export const travertineStoneTile=()=>makeSet('travertine',512,41,.42,.24,.7,rng=>{
  const n=fbm(rng),pores=noiseGrid(rng,96),base=hex('#ded6c8'),band=hex('#cbc2b3');
  return(u,v)=>{const bands=.5+.5*Math.sin((v*22+n(u,v)*3)*Math.PI);
    const pore=pores(u,v)>.93?1:0,g=grout(u,v,2,.01);
    let c=mix(base,band,bands*.4+n(u,v)*.25);c=mix(c,hex('#b5ab9c'),Math.max(g,pore*.7));
    return[...c,.74-bands*.08-g*.45-pore*.3] as [number,number,number,number];};});
export const poolMosaic=()=>makeSet('poolMosaic',256,51,.26,.18,.8,rng=>{
  const tones=['#2997ad','#35a7b9','#46bdd0','#2185a3'].map(hex),cellTone=Array.from({length:144},()=>rng());
  return(u,v)=>{const cx=Math.floor(u*12),cy=Math.floor(v*12),g=grout(u,v,12,.06);
    let c=tones[Math.floor(cellTone[cy*12+cx]*4)];c=mix(c,hex('#bce7ee'),g);
    return[...c,.75-g*.4] as [number,number,number,number];};});
export const waterNormalSet=()=>makeSet('water',256,52,.06,.05,.8,rng=>{
  const n=fbm(rng),base=hex('#39b8d4');
  return(u,v)=>{const ripple=.5+.5*Math.sin((u*8+v*5+n(u,v)*4)*Math.PI*2);
    return[...mix(base,hex('#7fd8ea'),ripple*.35),.4+ripple*.5] as [number,number,number,number];};});
export const jaaliBacklit=()=>makeSet('jaali',512,61,.52,.2,1,rng=>{
  const n=fbm(rng);
  return(u,v)=>{const x=(u*6)%1-.5,y=(v*6)%1-.5,d=Math.abs(x)+Math.abs(y);
    const lattice=d>.34&&d<.46||Math.abs(Math.abs(x)-Math.abs(y))<.045?1:0;
    const glow=mix(hex('#ffb85c'),hex('#ffe3a8'),v*.6+n(u,v)*.25);
    const c=lattice?hex('#8a6a34'):glow;
    return[...c,lattice?.9:.35] as [number,number,number,number];};});
export const wallPlaster=()=>makeSet('plaster',256,71,.93,.08,.35,rng=>{
  const n=fbm(rng),base=hex('#f2ede4');
  return(u,v)=>{const t=n(u,v);return[...mix(base,hex('#e4dccf'),t*.5),.6+t*.25] as [number,number,number,number];};});
export const mossLawn=()=>makeSet('moss',256,72,.95,.05,1.1,rng=>{
  const n=noiseGrid(rng,72),n2=fbm(rng);
  return(u,v)=>{const t=n(u,v);return[...mix(hex('#3d5c34'),hex('#5d8a4c'),t*.7+n2(u,v)*.3),.4+t*.5] as [number,number,number,number];};});
export const brushedMetal=()=>makeSet('brushed',256,81,.28,.14,.3,rng=>{
  const n=noiseGrid(rng,128);
  return(u,v)=>{const streak=.5+.5*Math.sin(v*Math.PI*2*160+n(u,v)*2);
    const g=200+streak*40;return[g,g,g,.6+streak*.2] as [number,number,number,number];};});
/** radial alpha contact shadow under slab */
let contactTex:THREE.CanvasTexture|null=null;
export function baseContactShadow(){
  if(contactTex)return contactTex;const c=canvas(512),ctx=c.getContext('2d',{willReadFrequently:true})!;
  const g=ctx.createRadialGradient(256,256,40,256,256,256);
  g.addColorStop(0,'rgba(0,0,0,0.55)');g.addColorStop(.72,'rgba(0,0,0,0.32)');g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.save();ctx.translate(256,256);ctx.scale(1,.72);ctx.translate(-256,-256);
  ctx.fillRect(0,-120,512,752);ctx.restore();
  contactTex=new THREE.CanvasTexture(c);return contactTex;}
/** clone a set's maps with own repeat (for non-floor use) */
export function repeated(set:TextureSet,rx:number,ry=rx):TextureSet{
  const cl=(t:THREE.CanvasTexture)=>{const c=t.clone();c.repeat.set(rx,ry);c.needsUpdate=true;return c;};
  return{map:cl(set.map),roughnessMap:cl(set.roughnessMap),normalMap:cl(set.normalMap)};}
