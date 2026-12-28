import * as THREE from 'three';
import * as PT from './proceduralTextures';
/** Part 3 singleton Concept 2 PBR registry. Hex = sRGB (converted from Blender linear). */
export type MaterialKey='boucleIvory'|'boucleSeat'|'boucleTaupe'|'cognacAccent'|'wovenRug'|'walnutDark'|'walnutFlute'|
 'deckTeak'|'marbleLight'|'marbleWhite'|'marbleNero'|'brassBrushed'|'brassAntique'|'bronzeDark'|'bronzeGlassHero'|
 'archGlass'|'windowGlass'|'travertineFloor'|'travertineCoping'|'poolTile'|'poolWater'|'foliage'|'foliageBright'|
 'planterCharcoal'|'soil'|'wallPlaster'|'wallCap'|'jaaliBacklit'|'tvScreen'|'ledWarm'|'poolLight'|'mossLawn'|'whiteCeramic';
type Mat=THREE.MeshStandardMaterial|THREE.MeshPhysicalMaterial;
const registry=new Map<MaterialKey,Mat>(); const baseEnv=new Map<Mat,number>();
let rendererRef:THREE.WebGLRenderer|null=null;
export function initMaterialLibrary(renderer:THREE.WebGLRenderer){
  rendererRef=renderer;PT.setTextureAnisotropy(renderer);buildAll();return registry;}
function reg(key:MaterialKey,m:Mat){m.name=key;baseEnv.set(m,m.envMapIntensity);registry.set(key,m);return m;}
export function getMaterial(key:MaterialKey):Mat{if(!registry.size)buildAll();return registry.get(key)!;}
export function allMaterials(){if(!registry.size)buildAll();return[...registry.values()];}
/** scale envMapIntensity vs GOLDEN baseline (r160 has no scene.environmentIntensity) */
export function setEnvIntensityScale(f:number){registry.forEach(m=>m.envMapIntensity=(baseEnv.get(m)??1)*f);}
function buildAll(){
  if(registry.size)return;
  const mobile=innerWidth<768,boucle=PT.repeated(PT.boucleWeave(),3),rug=PT.repeated(PT.wovenRug(),1);
  const walnut=PT.repeated(PT.walnutPlank(),2),marble=PT.marbleStatuarioTile(),nero=PT.marbleNero();
  const trav=PT.travertineStoneTile(),brushed=PT.brushedMetal(),plaster=PT.repeated(PT.wallPlaster(),4);
  const phys=(o:THREE.MeshPhysicalMaterialParameters)=>new THREE.MeshPhysicalMaterial(o);
  const std=(o:THREE.MeshStandardMaterialParameters)=>new THREE.MeshStandardMaterial(o);
  reg('boucleIvory',phys({color:0xffffff,map:boucle.map,roughnessMap:boucle.roughnessMap,normalMap:boucle.normalMap,
    normalScale:new THREE.Vector2(.85,.85),roughness:.96,sheen:.65,sheenRoughness:.8,sheenColor:new THREE.Color(0xf8f2e6),envMapIntensity:.4}));
  reg('boucleSeat',phys({color:0xf3ead9,map:boucle.map,normalMap:boucle.normalMap,roughness:.96,sheen:.6,
    sheenRoughness:.82,sheenColor:new THREE.Color(0xf6eedf),envMapIntensity:.38}));
  reg('boucleTaupe',phys({color:0xd9cbb4,map:boucle.map,normalMap:boucle.normalMap,roughness:.94,sheen:.5,
    sheenRoughness:.85,sheenColor:new THREE.Color(0xe3d8c7),envMapIntensity:.35}));
  reg('cognacAccent',phys({color:0x9e6540,roughness:.72,sheen:.35,sheenRoughness:.65,
    sheenColor:new THREE.Color(0xd1966d),envMapIntensity:.5}));
  reg('wovenRug',std({color:0xffffff,map:rug.map,roughnessMap:rug.roughnessMap,normalMap:rug.normalMap,
    normalScale:new THREE.Vector2(.7,.7),roughness:.98,envMapIntensity:.25}));
  reg('walnutDark',phys({color:0xe6d3bd,map:walnut.map,roughnessMap:walnut.roughnessMap,normalMap:walnut.normalMap,
    normalScale:new THREE.Vector2(.45,.45),roughness:.46,clearcoat:.22,clearcoatRoughness:.36,envMapIntensity:.75}));
  reg('walnutFlute',std({color:0x5f4432,normalMap:walnut.normalMap,normalScale:new THREE.Vector2(.9,.9),roughness:.52,envMapIntensity:.65}));
  reg('deckTeak',std({color:0xffffff,map:PT.deckTeakPlank().map,roughnessMap:PT.deckTeakPlank().roughnessMap,
    normalMap:PT.deckTeakPlank().normalMap,normalScale:new THREE.Vector2(.65,.65),roughness:.64,envMapIntensity:.55}));
  reg('marbleLight',phys({color:0xffffff,map:marble.map,roughnessMap:marble.roughnessMap,normalMap:marble.normalMap,
    normalScale:new THREE.Vector2(.12,.12),roughness:.22,metalness:.02,clearcoat:.45,clearcoatRoughness:.14,envMapIntensity:1.05}));
  reg('marbleWhite',phys({color:0xf7f4ee,map:marble.map,normalMap:marble.normalMap,normalScale:new THREE.Vector2(.1,.1),
    roughness:.18,metalness:.02,clearcoat:.55,clearcoatRoughness:.1,envMapIntensity:1.15}));
  reg('marbleNero',phys({color:0xffffff,map:nero.map,roughnessMap:nero.roughnessMap,normalMap:nero.normalMap,
    normalScale:new THREE.Vector2(.14,.14),roughness:.2,metalness:.04,clearcoat:.6,clearcoatRoughness:.12,envMapIntensity:1.2}));
  reg('brassBrushed',std({color:0xd4b16e,roughnessMap:brushed.roughnessMap,roughness:.25,metalness:.92,envMapIntensity:1.35}));
  reg('brassAntique',std({color:0xbe995b,roughnessMap:brushed.roughnessMap,roughness:.32,metalness:.9,envMapIntensity:1.2}));
  reg('bronzeDark',std({color:0x625345,roughness:.32,metalness:.88,envMapIntensity:1.1}));
  reg('bronzeGlassHero',mobile
    ?phys({color:0x332b24,roughness:.1,transparent:true,opacity:.62,ior:1.52,envMapIntensity:1.35})
    :phys({color:0x332b24,roughness:.1,transmission:.72,ior:1.52,thickness:.04,
      attenuationColor:new THREE.Color(0x4f4033),attenuationDistance:.18,envMapIntensity:1.35}));
  reg('archGlass',phys({color:0xd3e7ea,roughness:.07,transparent:true,opacity:.24,depthWrite:false,ior:1.5,envMapIntensity:1.45}));
  reg('windowGlass',phys({color:0xb8ccd6,roughness:.07,transparent:true,opacity:.34,depthWrite:false,ior:1.5,envMapIntensity:1.45}));
  reg('travertineFloor',std({color:0xffffff,map:trav.map,roughnessMap:trav.roughnessMap,normalMap:trav.normalMap,
    normalScale:new THREE.Vector2(.35,.35),roughness:.42,envMapIntensity:.75}));
  reg('travertineCoping',std({color:0xe5ddce,map:trav.map,normalMap:trav.normalMap,normalScale:new THREE.Vector2(.55,.55),roughness:.68,envMapIntensity:.45}));
  const mosaic=PT.poolMosaic();
  reg('poolTile',std({color:0xffffff,map:mosaic.map,roughnessMap:mosaic.roughnessMap,normalMap:mosaic.normalMap,
    normalScale:new THREE.Vector2(.4,.4),roughness:.26,metalness:.04,envMapIntensity:1}));
  const water=PT.waterNormalSet();
  reg('poolWater',phys({color:0x39b8d4,normalMap:water.normalMap,normalScale:new THREE.Vector2(.28,.28),roughness:.06,
    transparent:true,opacity:.64,depthWrite:false,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.55}));
  reg('foliage',std({color:0x3b6f35,roughness:.86,envMapIntensity:.3}));
  reg('foliageBright',std({color:0x4d7d38,roughness:.72,envMapIntensity:.3}));
  reg('planterCharcoal',std({color:0x4c4a48,roughness:.9,envMapIntensity:.3}));
  reg('soil',std({color:0x2d2219,roughness:1,envMapIntensity:.15}));
  reg('wallPlaster',std({color:0xffffff,map:plaster.map,normalMap:plaster.normalMap,normalScale:new THREE.Vector2(.14,.14),roughness:.93,envMapIntensity:.28}));
  reg('wallCap',std({color:0x4c453e,roughness:.62,metalness:.25,envMapIntensity:.55}));
  const jaali=PT.jaaliBacklit();
  reg('jaaliBacklit',std({color:0xd8b26b,map:jaali.map,emissive:0xffb85c,emissiveMap:jaali.map,emissiveIntensity:.75,
    roughness:.52,metalness:.55,envMapIntensity:.8}));
  reg('tvScreen',phys({color:0x0c1118,roughness:.08,metalness:.12,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.4}));
  reg('ledWarm',std({color:0xffd096,emissive:0xffb969,emissiveIntensity:.85,roughness:.4,envMapIntensity:0}));
  reg('poolLight',std({color:0xbaf2ff,emissive:0x59d9ff,emissiveIntensity:.9,roughness:.2,envMapIntensity:0}));
  const moss=PT.mossLawn();
  reg('mossLawn',std({color:0xffffff,map:moss.map,roughnessMap:moss.roughnessMap,normalMap:moss.normalMap,roughness:.95,envMapIntensity:.3}));
  reg('whiteCeramic',phys({color:0xf7f4ee,roughness:.24,clearcoat:.4,clearcoatRoughness:.18,envMapIntensity:.9}));
  void rendererRef;
}
/** mood emissive scaling (lightingRig) */
export function setEmissiveMood(jaali:number,led:number,pool:number){
  (getMaterial('jaaliBacklit') as THREE.MeshStandardMaterial).emissiveIntensity=jaali;
  (getMaterial('ledWarm') as THREE.MeshStandardMaterial).emissiveIntensity=led;
  (getMaterial('poolLight') as THREE.MeshStandardMaterial).emissiveIntensity=pool;}
/** scroll pool water normals (dual-direction via offset+rotation drift) */
export function tickPoolWater(dt:number){
  const m=getMaterial('poolWater') as THREE.MeshPhysicalMaterial;
  if(m.normalMap){m.normalMap.offset.x=(m.normalMap.offset.x+dt*.025)%1;m.normalMap.offset.y=(m.normalMap.offset.y+dt*.014)%1;}}
