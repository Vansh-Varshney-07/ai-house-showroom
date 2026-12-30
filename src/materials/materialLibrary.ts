import * as THREE from 'three';
import * as PT from './proceduralTextures';
import {applyMaskedRandomness} from './randomness';
/** Part 3 singleton Concept 2 PBR registry. Hex = sRGB (converted from Blender linear). */
export type MaterialKey='boucleIvory'|'boucleSeat'|'boucleTaupe'|'cognacAccent'|'wovenRug'|'walnutDark'|'walnutFlute'|
 'deckTeak'|'marbleLight'|'marbleWhite'|'marbleNero'|'brassBrushed'|'brassAntique'|'bronzeDark'|'bronzeGlassHero'|
 'archGlass'|'windowGlass'|'travertineFloor'|'travertineCoping'|'poolTile'|'poolWater'|'foliage'|'foliageBright'|
 'planterCharcoal'|'soil'|'wallPlaster'|'wallCap'|'jaaliBacklit'|'tvScreen'|'ledWarm'|'poolLight'|'mossLawn'|'whiteCeramic'|
 'mirrorGlass'|'rugBorder'|'shadowReveal'|'sheerFabric'|'blackoutFabric'|'ceilingPaint'|'fabricLinen'|'cabinetWood'|'counterStone'|'doorWood'|'doorFlute'|'lacquerTaupe';
type Mat=THREE.MeshStandardMaterial|THREE.MeshPhysicalMaterial;
const registry=new Map<MaterialKey,Mat>(); const baseEnv=new Map<THREE.Material,number>();
let moodEnvScale=1,orthoEnvTarget=1,orthoEnvFactor=1;
function applyEnv(){baseEnv.forEach((base,m)=>{
  const extra=m.name==='poolWater'&&orthoEnvFactor<1?0.625:1; // ortho pool env x0.45 total
  (m as THREE.MeshStandardMaterial).envMapIntensity=base*moodEnvScale*orthoEnvFactor*extra;});}
/** Register non-registry materials (floor cache) for mood/ortho env scaling. */
export function registerEnvMaterial(m:THREE.Material){
  if(!baseEnv.has(m))baseEnv.set(m,(m as THREE.MeshStandardMaterial).envMapIntensity??1);
  applyEnv();return m;}
/** Part 5: damp IBL x0.72 in ortho top-down so flat floors don't mirror softboxes. */
export function setOrthoEnvDamp(on:boolean){orthoEnvTarget=on?0.72:1;}
export function tickEnvDamp(dt:number){
  if(Math.abs(orthoEnvFactor-orthoEnvTarget)<.001)return;
  orthoEnvFactor+=(orthoEnvTarget-orthoEnvFactor)*(1-Math.exp(-dt*6));applyEnv();}
let rendererRef:THREE.WebGLRenderer|null=null;
export function initMaterialLibrary(renderer:THREE.WebGLRenderer){
  rendererRef=renderer;PT.setTextureAnisotropy(renderer);buildAll();return registry;}
function reg(key:MaterialKey,m:Mat){m.name=key;baseEnv.set(m,m.envMapIntensity);registry.set(key,m);return m;}
export function getMaterial(key:MaterialKey):Mat{if(!registry.size)buildAll();return registry.get(key)!;}
export function allMaterials(){if(!registry.size)buildAll();return[...registry.values()];}
/** scale envMapIntensity vs GOLDEN baseline (r160 has no scene.environmentIntensity) */
export function setEnvIntensityScale(f:number){moodEnvScale=f;applyEnv();}
function buildAll(){
  if(registry.size)return;
  const mobile=innerWidth<768,boucle=PT.repeated(PT.boucleWeave(),3),rug=PT.repeated(PT.wovenRug(),1);
  const walnut=PT.repeated(PT.walnutPlank(),2),marble=PT.marbleStatuarioTile(),nero=PT.marbleNero();
  const trav=PT.travertineStoneTile(),brushed=PT.brushedMetal(),plaster=PT.repeated(PT.wallPlaster(),4);
  const phys=(o:THREE.MeshPhysicalMaterialParameters)=>new THREE.MeshPhysicalMaterial(o);
  const std=(o:THREE.MeshStandardMaterialParameters)=>new THREE.MeshStandardMaterial(o);
  reg('boucleIvory',phys({color:0xf0e8da,map:boucle.map,roughnessMap:boucle.roughnessMap,normalMap:boucle.normalMap,
    normalScale:new THREE.Vector2(.85,.85),roughness:.96,sheen:.45,sheenRoughness:.8,sheenColor:new THREE.Color(0xe6ddcd),envMapIntensity:.28}));
  reg('boucleSeat',phys({color:0xeee4d2,map:boucle.map,normalMap:boucle.normalMap,roughness:.96,sheen:.6,
    sheenRoughness:.82,sheenColor:new THREE.Color(0xe2d8c6),envMapIntensity:.26}));
  reg('boucleTaupe',phys({color:0xb5a894,map:boucle.map,normalMap:boucle.normalMap,roughness:.94,sheen:.5,
    sheenRoughness:.85,sheenColor:new THREE.Color(0xd3c6ae),envMapIntensity:.24}));
  reg('cognacAccent',phys({color:0x9e6540,roughness:.72,sheen:.35,sheenRoughness:.65,
    sheenColor:new THREE.Color(0xd1966d),envMapIntensity:.5}));
  reg('wovenRug',std({color:0xffffff,map:rug.map,roughnessMap:rug.roughnessMap,normalMap:rug.normalMap,
    normalScale:new THREE.Vector2(.7,.7),roughness:.98,envMapIntensity:.25}));
  reg('walnutDark',phys({color:0xf0e2d0,map:walnut.map,roughnessMap:walnut.roughnessMap,normalMap:walnut.normalMap,
    normalScale:new THREE.Vector2(.45,.45),roughness:.46,clearcoat:.22,clearcoatRoughness:.36,envMapIntensity:.5}));
  reg('walnutFlute',std({color:0x5f4432,normalMap:walnut.normalMap,normalScale:new THREE.Vector2(.9,.9),roughness:.52,envMapIntensity:.45}));
  reg('deckTeak',std({color:0xffffff,map:PT.deckTeakPlank().map,roughnessMap:PT.deckTeakPlank().roughnessMap,
    normalMap:PT.deckTeakPlank().normalMap,normalScale:new THREE.Vector2(.65,.65),roughness:.64,envMapIntensity:.38}));
  reg('marbleLight',phys({color:0xede5d6,map:marble.map,roughnessMap:marble.roughnessMap,normalMap:marble.normalMap,
    normalScale:new THREE.Vector2(.12,.12),roughness:.22,metalness:.02,clearcoat:.30,clearcoatRoughness:.14,envMapIntensity:.60}));
  reg('marbleWhite',phys({color:0xf5efe4,map:marble.map,normalMap:marble.normalMap,normalScale:new THREE.Vector2(.1,.1),
    roughness:.16,metalness:.02,clearcoat:.45,clearcoatRoughness:.1,envMapIntensity:.65}));
  reg('marbleNero',phys({color:0xffffff,map:nero.map,roughnessMap:nero.roughnessMap,normalMap:nero.normalMap,
    normalScale:new THREE.Vector2(.14,.14),roughness:.2,metalness:.04,clearcoat:.45,clearcoatRoughness:.12,envMapIntensity:.8}));
  reg('brassBrushed',std({color:0xd4b16e,roughnessMap:brushed.roughnessMap,roughness:.25,metalness:.92,envMapIntensity:.95}));
  reg('brassAntique',std({color:0xbe995b,roughnessMap:brushed.roughnessMap,roughness:.32,metalness:.9,envMapIntensity:.85}));
  reg('bronzeDark',std({color:0x625345,roughness:.32,metalness:.88,envMapIntensity:.8}));
  reg('bronzeGlassHero',mobile
    ?phys({color:0x332b24,roughness:.1,transparent:true,opacity:.62,ior:1.52,envMapIntensity:.9})
    :phys({color:0x332b24,roughness:.1,transmission:.72,ior:1.52,thickness:.04,
      attenuationColor:new THREE.Color(0x4f4033),attenuationDistance:.18,envMapIntensity:.9}));
  reg('archGlass',phys({color:0xd2ebef,roughness:.04,transparent:true,opacity:.13,depthWrite:false,ior:1.5,envMapIntensity:.85})); // Part8.5 ultra-low-iron
  reg('windowGlass',phys({color:0xd2ebef,roughness:.04,transparent:true,opacity:.18,depthWrite:false,ior:1.5,envMapIntensity:.85}));
  reg('travertineFloor',std({color:0xffffff,map:trav.map,roughnessMap:trav.roughnessMap,normalMap:trav.normalMap,
    normalScale:new THREE.Vector2(.35,.35),roughness:.42,envMapIntensity:.45}));
  reg('travertineCoping',std({color:0xd9cfbc,map:trav.map,normalMap:trav.normalMap,normalScale:new THREE.Vector2(.55,.55),roughness:.68,envMapIntensity:.45}));
  const mosaic=PT.poolMosaic();
  reg('poolTile',std({color:0xffffff,map:mosaic.map,emissive:0x2fc4dc,emissiveMap:mosaic.map,emissiveIntensity:.25,roughnessMap:mosaic.roughnessMap,normalMap:mosaic.normalMap,
    normalScale:new THREE.Vector2(.4,.4),roughness:.26,metalness:.04,envMapIntensity:.4}));
  const water=PT.waterNormalSet();
  reg('poolWater',phys({color:0x14a0b4,normalMap:water.normalMap,normalScale:new THREE.Vector2(.28,.28),roughness:.12,
    transparent:true,opacity:.5,depthWrite:false,clearcoat:.3,clearcoatRoughness:.18,envMapIntensity:.25})); // Part8.5 clarity
  reg('foliage',std({color:0x3b6f35,roughness:.86,envMapIntensity:.3}));
  reg('foliageBright',std({color:0x4d7d38,roughness:.72,envMapIntensity:.3}));
  reg('planterCharcoal',std({color:0x4c4a48,roughness:.9,envMapIntensity:.3}));
  reg('soil',std({color:0x2d2219,roughness:1,envMapIntensity:.15}));
  reg('wallPlaster',std({color:0xf6f0e6,map:plaster.map,normalMap:plaster.normalMap,normalScale:new THREE.Vector2(.2,.2),roughness:.90,envMapIntensity:.22})); // lime-plaster micro-grain
  reg('wallCap',std({color:0x4a3e33,roughness:.5,metalness:.3,envMapIntensity:.45}));
  const jaali=PT.jaaliBacklit();
  reg('jaaliBacklit',std({color:0x8a6a34,map:jaali.map,normalMap:jaali.normalMap,normalScale:new THREE.Vector2(.7,.7),emissive:0xffcb82,emissiveMap:jaali.map,emissiveIntensity:.75,
    roughness:.42,metalness:.7,envMapIntensity:.8}));
  reg('tvScreen',phys({color:0x0c1118,roughness:.08,metalness:.12,clearcoat:.8,clearcoatRoughness:.05,envMapIntensity:.9}));
  reg('ledWarm',std({color:0xffd096,emissive:0xffb969,emissiveIntensity:.85,roughness:.4,envMapIntensity:0}));
  reg('poolLight',std({color:0xbaf2ff,emissive:0x59d9ff,emissiveIntensity:.9,roughness:.2,envMapIntensity:0}));
  const moss=PT.mossLawn();
  reg('mossLawn',std({color:0xffffff,map:moss.map,roughnessMap:moss.roughnessMap,normalMap:moss.normalMap,roughness:.95,envMapIntensity:.3}));
  reg('whiteCeramic',phys({color:0xd8d0bf,roughness:.24,clearcoat:.35,clearcoatRoughness:.18,envMapIntensity:.4}));
  // Part 7 hero GLB additions
  reg('mirrorGlass',phys({color:0xd8dfe3,metalness:.96,roughness:.05,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.35}));
  reg('rugBorder',std({color:0x786653,map:rug.map,normalMap:rug.normalMap,roughness:.98,envMapIntensity:.18}));
  const linen=PT.repeated(PT.boucleWeave(),1);
  reg('sheerFabric',phys({color:0xf4efe6,roughness:.9,transparent:true,opacity:.66,side:THREE.DoubleSide,depthWrite:false,sheen:.4,sheenColor:new THREE.Color(0xffffff),envMapIntensity:.4}));
  reg('blackoutFabric',phys({color:0xb7a88f,normalMap:linen.normalMap,normalScale:new THREE.Vector2(.3,.3),roughness:.92,side:THREE.DoubleSide,sheen:.4,sheenColor:new THREE.Color(0xe0d2ba),envMapIntensity:.3}));
  // separate copies so a finish only changes the thing it names
  const copy=(from:MaterialKey,to:MaterialKey)=>reg(to,getMaterial(from).clone() as Mat);
  copy('walnutDark','cabinetWood');copy('marbleWhite','counterStone');copy('walnutFlute','doorFlute');
  reg('doorWood',std({color:0x5f4432,roughness:.5,envMapIntensity:.45}));
  reg('lacquerTaupe',std({color:0xb8ab98,roughness:.48,envMapIntensity:.5}));
  reg('ceilingPaint',std({color:0xefe9df,roughness:.95,envMapIntensity:.5}));
  reg('fabricLinen',phys({color:0xe6dfd2,normalMap:linen.normalMap,normalScale:new THREE.Vector2(.25,.25),roughness:.9,sheen:.3,sheenColor:new THREE.Color(0xf2ece0),envMapIntensity:.3}));
  reg('shadowReveal',std({color:0x3a2e25,roughness:.9,envMapIntensity:.1}));
  // Randomness proof (2026-12-29): subtle tonal/roughness noise on walls +
  // boucle fabric, shader-masked to the living region only (see randomness.ts).
  applyMaskedRandomness(getMaterial('wallPlaster'),'wall-living',0.05,0.06,1.4);
  applyMaskedRandomness(getMaterial('boucleIvory'),'boucle-ivory-living',0.045,0.05,2.2);
  applyMaskedRandomness(getMaterial('boucleSeat'),'boucle-seat-living',0.045,0.05,2.2);
  applyMaskedRandomness(getMaterial('boucleTaupe'),'boucle-taupe-living',0.045,0.05,2.2);
  void rendererRef;
}
/** mood emissive scaling (lightingRig) */
export const emissiveBase={jaali:.85,led:.9,pool:.8};
export function setEmissiveMood(jaali:number,led:number,pool:number){
  Object.assign(emissiveBase,{jaali,led,pool});
  getMaterial('jaaliBacklit').emissiveIntensity=jaali;getMaterial('ledWarm').emissiveIntensity=led;
  getMaterial('poolLight').emissiveIntensity=pool;getMaterial('poolTile').emissiveIntensity=.1+pool*.22;}
/** scroll pool water normals (dual-direction via offset+rotation drift) */
export function tickPoolWater(dt:number){
  const m=getMaterial('poolWater') as THREE.MeshPhysicalMaterial;
  if(m.normalMap){m.normalMap.offset.x=(m.normalMap.offset.x+dt*.025)%1;m.normalMap.offset.y=(m.normalMap.offset.y+dt*.014)%1;}}

/** Part 5 concept palettes: live colour swaps on singleton materials (no downloads). */
export type ConceptId='c1'|'c2'|'c3';
const CONCEPT_COLORS:Record<ConceptId,Partial<Record<MaterialKey,number>>>={
  c2:{marbleLight:0xede5d6,marbleWhite:0xf5efe4,boucleIvory:0xf0e8da,boucleSeat:0xeee4d2,
    boucleTaupe:0xb5a894,walnutDark:0xf0e2d0,walnutFlute:0x5f4432,brassBrushed:0xd4b16e,
    brassAntique:0xbe995b,wallPlaster:0xf6f0e6,wovenRug:0xffffff,cognacAccent:0x9e6540,
    whiteCeramic:0xe6dfd2,deckTeak:0xffffff,cabinetWood:0xf0e2d0,counterStone:0xf5efe4,doorFlute:0x5f4432,doorWood:0x5f4432},
  c1:{marbleLight:0xd8c3a5,marbleWhite:0xe0cdb2,boucleIvory:0xe0d4bd,boucleSeat:0xdbccb0,
    boucleTaupe:0xcbb894,walnutDark:0xf5e3c2,walnutFlute:0x8a6a4a,brassBrushed:0xc9a877,
    brassAntique:0xbfa07c,wallPlaster:0xecdcc2,wovenRug:0xe8dcc4,cognacAccent:0xb07a4e,
    whiteCeramic:0xe8dfcc,deckTeak:0xf0dcbc,cabinetWood:0xf5e3c2,counterStone:0xe0cdb2,doorFlute:0x8a6a4a,doorWood:0x8a6a4a},
  c3:{marbleLight:0x8f8a94,marbleWhite:0xa39da6,boucleIvory:0xb8a894,boucleSeat:0xac9c84,
    boucleTaupe:0x9a8870,walnutDark:0xb99f88,walnutFlute:0x3d2c20,brassBrushed:0xc7a24e,
    brassAntique:0xa8843e,wallPlaster:0xb9aea2,wovenRug:0xbfae96,cognacAccent:0x7d4f30,
    whiteCeramic:0xcfc8bc,deckTeak:0xc4a888,cabinetWood:0xb99f88,counterStone:0xa39da6,doorFlute:0x3d2c20,doorWood:0x3d2c20}};
const clones=new Map<string,THREE.MeshStandardMaterial[]>();
/** Clipped copies of a library material follow every re-tint of the original. */
export function registerConceptClone(key:string,m:THREE.Material){clones.set(key,[...(clones.get(key)??[]),m as THREE.MeshStandardMaterial]);}
const fades=new Map<THREE.MeshStandardMaterial,{from:THREE.Color;to:THREE.Color;t:number}>();
export function fadeColor(m:THREE.MeshStandardMaterial,hex:number){fades.set(m,{from:m.color.clone(),to:new THREE.Color(hex),t:0});}
/** 0.3 s colour glide for concept and finish changes */
export function tickColorFades(dt:number){fades.forEach((f,m)=>{f.t=Math.min(1,f.t+dt/.3);m.color.copy(f.from).lerp(f.to,f.t);if(f.t>=1)fades.delete(m);});}
let concept:ConceptId='c2';const overrides=new Map<MaterialKey,number>();
export const conceptColor=(k:MaterialKey)=>CONCEPT_COLORS[concept][k]??CONCEPT_COLORS.c2[k]??baseColor.get(k)??0xffffff;
const baseColor=new Map<MaterialKey,number>();
function tint(k:MaterialKey){
  const m=getMaterial(k);if(!baseColor.has(k))baseColor.set(k,m.color.getHex());
  const c=overrides.get(k)??conceptColor(k);fadeColor(m,c);(clones.get(k)??[]).forEach(x=>fadeColor(x,c));}
export function applyConceptPalette(c:ConceptId){concept=c;(Object.keys(CONCEPT_COLORS.c2) as MaterialKey[]).forEach(tint);}
/** finish override; null returns the material to the active concept */
export function overrideColor(k:MaterialKey,hex:number|null){
  if(!baseColor.has(k))baseColor.set(k,getMaterial(k).color.getHex());
  if(hex===null)overrides.delete(k);else overrides.set(k,hex);tint(k);}
