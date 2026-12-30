import * as THREE from 'three';
import {getMaterial,type MaterialKey} from './materialLibrary';
/** Part 3 + Part 7: intercept GLB materials by Blender name (case-insensitive,
 *  ordered specific-first); keep embedded maps, tune PBR.
 *  Covers every material name in core-living-foyer-puja.glb (83 incl. .001 dupes). */
const RULES:[RegExp,MaterialKey][]=[
  [/sheer_?curtain/i,'sheerFabric'],
  [/bed_?linen|mattress|sheet|duvet|towel|lamp_?shade(?!_brass)/i,'fabricLinen'],
  [/taupe_?(front|cabinet|panel)/i,'lacquerTaupe'],[/calacatta_?counter|backsplash|top_?slab/i,'counterStone'],
  [/walnut_?(kitchen|front|shutter|panel|carcass|darkplain|topcap|vanity)/i,'cabinetWood'],
  [/boucle.*seat|cream_?boucle_?seat/i,'boucleSeat'],
  [/channel_?seam|tuft_?button/i,'boucleSeat'], // Part8.5 no dark armchair band
  [/pillow_?taupe/i,'boucleTaupe'],
  [/pillow_?cognac/i,'cognacAccent'],
  [/pillow_?cream|piping_?cream|tan_?piping/i,'boucleIvory'],
  [/ivory_?boucle|cream_?boucle|boucle/i,'boucleIvory'],
  [/taupe/i,'boucleTaupe'],[/cognac/i,'cognacAccent'],
  [/kaleen_?border|rug_?border/i,'rugBorder'],
  [/kaleen|rug_?ivory|rug/i,'wovenRug'],
  [/walnut.*flute|dark_?fluted|walnut_?slat|fluted/i,'walnutFlute'],
  [/deck_?walnut|teak/i,'deckTeak'],
  [/shadow_?reveal/i,'shadowReveal'],
  [/chair_?leg_?walnut|walnut|black_?walnut/i,'walnutDark'],
  [/calacatta_?nero|marble_?nero|nero/i,'marbleNero'],
  [/marble_?white|white_?marble/i,'marbleWhite'],
  [/calacatta|marble/i,'marbleLight'],
  [/brushed_?brass|brass/i,'brassBrushed'],
  [/smoked_?bronze|dark_?bronze|bronze/i,'bronzeDark'],
  [/foot_?glide|tv_?black_?metal|black_?metal/i,'tvScreen'],
  [/mirror_?glass|mirror/i,'mirrorGlass'],
  [/smoked_?glass/i,'bronzeGlassHero'],
  [/tv_?screen|screen_?glass/i,'tvScreen'],
  [/railing_?glass|glass_?partition|shower_?glass/i,'archGlass'],
  [/window|north_?glass|glass/i,'windowGlass'],
  [/coping/i,'travertineCoping'],[/stone_?tile|travertine/i,'travertineFloor'],
  [/underwater_?light|pool_?light/i,'poolLight'],[/pool_?water|water/i,'poolWater'],[/pool_?tile|mosaic|pool_?outer|overflow/i,'poolTile'],
  [/plant_?soil|soil/i,'soil'],
  [/leaf|foliage|plant/i,'foliage'],[/planter/i,'planterCharcoal'],
  [/jaali|backlight/i,'jaaliBacklit'],
  [/underwater_?light|pool_?light/i,'poolLight'],
  [/warm_?led|led|step_?light/i,'ledWarm'],
  [/wall_?cap/i,'wallCap'],[/wall|plaster|paint/i,'wallPlaster'],
  [/ceramic|porcelain|sanitary/i,'whiteCeramic'],
  [/book_?pages/i,'whiteCeramic'],[/book/i,'boucleTaupe'],
  // Part 8 remaining packs
  [/nero_?marble/i,'marbleNero'],[/dark_?walnut_?flute/i,'walnutFlute'],
  [/taupe_?pillow|headboard|bed_?frame_?taupe/i,'boucleTaupe'],
  [/mattress|sheet|duvet|lamp_?shade|towel|storage_?box_?cream|notebook/i,'whiteCeramic'],
  [/throw_?cognac/i,'cognacAccent'],[/throw|under_?mat_?beige|rug_?beige|rug_?taupe/i,'wovenRug'],
  [/under_?mat_?border/i,'rugBorder'],
  [/cloth|garment|storage_?box|shoe/i,'boucleTaupe'],
  [/floor_?wood|floor_?groove|pergola_?walnut|walnut_?light|walnut_?kitchen|walnut_?front/i,'walnutDark'],
  [/wall_?warm_?white|taupe_?panel|taupe_?front|taupe_?cabinet|interior_?back/i,'wallPlaster'],
  [/monitor|keyboard|matte_?black|black_?metal|dark_?metal|hob_?glass/i,'tvScreen'],
  [/desk_?marble|calacatta_?counter|marble_?backsplash|calacatta/i,'marbleLight'],
  [/bronze_?glass|amber_?glass|clear_?glass/i,'bronzeGlassHero'],
  [/pool_?tile|pool_?outer_?stone|overflow/i,'poolTile'],
  [/water_?body|pool_?water/i,'poolWater'],
  [/brushed_?steel|dark_?steel|^steel|steel/i,'bronzeDark'],
  [/sage_?pillow|citrus|fruit|stem|leaf/i,'foliage'],
  [/outdoor_?rug/i,'wovenRug'],[/cream_?outdoor_?boucle|cream_?boucle/i,'boucleIvory'],
  [/bulb/i,'ledWarm'],[/ceramic/i,'whiteCeramic'],
  [/moss|lawn|garden/i,'mossLawn']];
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
/** Part 7 shadow policy: rugs/glass/mirror/LED never cast; opaque furniture casts+receives. */
export function shadowPolicy(meshName:string,mat:THREE.Material){
  const noCast=/rug|kaleen/i.test(meshName)||
    /mirrorGlass|bronzeGlassHero|archGlass|windowGlass|ledWarm|jaaliBacklit|poolLight/.test(mat.name);
  return{cast:!noCast,receive:true};}
export function upgradeLoadedMaterials(root:THREE.Object3D){
  root.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    const upgraded=mats.map(m=>{
      const key=matchMaterialKey(m.name||o.name);
      if(!key){const sm=m as THREE.MeshStandardMaterial;if(sm.envMapIntensity!==undefined)sm.envMapIntensity=.35;return m;}
      const lib=getMaterial(key);
      if((m as THREE.MeshStandardMaterial).map)return tuneExisting(m as THREE.MeshStandardMaterial,lib);
      return lib;});
    o.material=Array.isArray(o.material)?upgraded:upgraded[0];
    const pol=shadowPolicy(o.name,upgraded[0]);
    o.castShadow=pol.cast;o.receiveShadow=pol.receive;
    if(/curtain|leaf|foliage|jaali/i.test(o.name))upgraded.forEach(m=>m.side=THREE.DoubleSide);});
  return root;}
/** fallback proxy role -> library material */
export function applyProxyMaterial(mesh:THREE.Mesh,role:string){
  const key=matchMaterialKey(role);if(key)mesh.material=getMaterial(key);
  const glass=/glass|water/i.test(role);mesh.castShadow=!glass;mesh.receiveShadow=true;return mesh;}
