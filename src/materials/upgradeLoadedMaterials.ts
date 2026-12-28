import * as THREE from 'three';
import {getMaterial,type MaterialKey} from './materialLibrary';
/** Part 3: intercept GLB materials by Blender name; keep embedded maps, tune PBR. */
const RULES:[RegExp,MaterialKey][]=[
  [/boucle.*seat|cream_?boucle/i,'boucleSeat'],[/ivory_?boucle|cream_?boucle|boucle/i,'boucleIvory'],
  [/taupe/i,'boucleTaupe'],[/cognac|tan_?piping/i,'cognacAccent'],[/rug|kaleen/i,'wovenRug'],
  [/walnut.*flute|walnut_?slat|fluted/i,'walnutFlute'],[/deck_?walnut|teak/i,'deckTeak'],
  [/dark_?walnut|black_?walnut|walnut/i,'walnutDark'],
  [/calacatta_?nero|nero/i,'marbleNero'],[/marble_?white/i,'marbleWhite'],
  [/calacatta|marble/i,'marbleLight'],
  [/brushed_?brass/i,'brassBrushed'],[/brass/i,'brassAntique'],[/dark_?bronze|bronze/i,'bronzeDark'],
  [/smoked_?glass/i,'bronzeGlassHero'],[/railing_?glass|glass_?partition|shower_?glass/i,'archGlass'],
  [/window|north_?glass|glass/i,'windowGlass'],
  [/coping/i,'travertineCoping'],[/stone_?tile|travertine/i,'travertineFloor'],
  [/pool_?water|water/i,'poolWater'],[/pool_?tile|mosaic/i,'poolTile'],
  [/leaf|foliage|plant/i,'foliage'],[/planter/i,'planterCharcoal'],[/soil/i,'soil'],
  [/jaali/i,'jaaliBacklit'],[/tv_?screen|screen_?glass/i,'tvScreen'],
  [/underwater_?light|pool_?light/i,'poolLight'],[/led|step_?light/i,'ledWarm'],
  [/wall_?cap/i,'wallCap'],[/wall|plaster|paint/i,'wallPlaster'],
  [/ceramic|porcelain|sanitary/i,'whiteCeramic'],[/moss|lawn|garden/i,'mossLawn']];
export function matchMaterialKey(name:string):MaterialKey|null{
  for(const[re,key]of RULES)if(re.test(name))return key;return null;}
function tuneExisting(mat:THREE.MeshStandardMaterial,lib:THREE.Material){
  const l=lib as THREE.MeshPhysicalMaterial;
  mat.envMapIntensity=l.envMapIntensity;
  if(mat.roughness===1||mat.roughness===0)mat.roughness=l.roughness;
  if(mat instanceof THREE.MeshPhysicalMaterial){
    if(l.sheen) {mat.sheen=l.sheen;mat.sheenRoughness=l.sheenRoughness;mat.sheenColor.copy(l.sheenColor);}
    if(l.clearcoat){mat.clearcoat=l.clearcoat;mat.clearcoatRoughness=l.clearcoatRoughness;}}
  if(l.transparent){mat.transparent=true;mat.opacity=l.opacity;mat.depthWrite=l.depthWrite;}
  [mat.map,mat.roughnessMap,mat.normalMap].forEach(t=>{if(t)t.anisotropy=Math.min(8,innerWidth<768?4:8);});
  return mat;}
export function upgradeLoadedMaterials(root:THREE.Object3D){
  root.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    const upgraded=mats.map(m=>{
      const key=matchMaterialKey(m.name||o.name);if(!key)return m;
      const lib=getMaterial(key);
      // embedded map: keep texture, only tune; else swap to library material
      if((m as THREE.MeshStandardMaterial).map)return tuneExisting(m as THREE.MeshStandardMaterial,lib);
      return lib;});
    o.material=Array.isArray(o.material)?upgraded:upgraded[0];
    const isGlass=upgraded.some(m=>m.transparent&&m.opacity<.5);
    o.castShadow=!isGlass;o.receiveShadow=true;
    if(/curtain|leaf|foliage|jaali/i.test(o.name))upgraded.forEach(m=>m.side=THREE.DoubleSide);});
  return root;}
/** fallback proxy role -> library material */
export function applyProxyMaterial(mesh:THREE.Mesh,role:string){
  const key=matchMaterialKey(role);if(key)mesh.material=getMaterial(key);
  const glass=/glass|water/i.test(role);mesh.castShadow=!glass;mesh.receiveShadow=true;return mesh;}
