import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadGLB} from '../engine/assetLoader';
import {upgradeLoadedMaterials,shadowPolicy} from '../materials/upgradeLoadedMaterials';
import {MODEL_PACKS} from './manifest';
import {showLoaderOverlay,setLoaderProgress,hideLoaderOverlay} from '../ui/loaderOverlay';
import {bboxOf} from './bboxAlign';
import {CELLS} from '../camera/worldCoords';
import type {CutawayController} from '../interaction/cutawayController';

/** Part 8: remaining 6 GLB packs. Transforms from build_whole_build_assembly_v5
 *  (loc/scale) except deck (fit DeckPool cell) and rooms-123 (fit dressing/
 *  wardrobe/washroom cluster; three rooms exported overlapping at origin).
 *  Kitchen pack geometry sits west/centre, clear of hero puja niche (puja
 *  provided by core pack, no duplication). Bed3 gaming dx+0.25 baked at export.
 *  Static meshes merged by upgraded material; proxies in target cells hidden
 *  only after each pack loads (fallback = proxies remain). */
interface PackDef{id:string;s:number;ox:number;oz:number;oy?:number;cells:string[]}
const PACKS:PackDef[]=[ // Part 8.5: deck first, streams parallel with hero
 {id:'deck-pool',s:0.323,ox:7.35,oz:-10.351,oy:-0.09,cells:['DeckPool']}, // pergola west-wall attached
 {id:'kitchen-pantry',s:0.64,ox:0.05,oz:-0.5,cells:['KitchenBlock']},
 {id:'bed1-upper',s:0.78,ox:14.45,oz:-4.57,cells:['Bedroom1','BathWardrobeEast']}, // west-wall flush
 {id:'bed2-lower',s:0.72,ox:16.45,oz:-2.3,cells:['Bedroom2']},
 {id:'rooms-123',s:1.08,ox:12.85,oz:-2.05,cells:['Dressing','WardrobeSouth','WashroomSouth']},
 {id:'bed3-gaming',s:0.78,ox:0.05,oz:-6.95,cells:['Bed3Block']}];
const TALL=/Wardrobe|Almirah|Closet|Mirror|Headboard|Pergola|Cabinet|Shutter|TVWall|MediaWall|Jaali|Frame_/i;
const KEEP=/^(Wall|WallCap|AOSkirt|CellFoundation|BasePlinth|TeakBorder|Floor_|SlidingGlass|DeckGlassRail|hero_|zone_|proxy_|part85_)/;
export interface ZoneStats{loaded:string[];failed:string[];meshCount:number;triangles:number;
  hiddenProxies:number;groups:Record<string,string>}
const stats:ZoneStats={loaded:[],failed:[],meshCount:0,triangles:0,hiddenProxies:0,groups:{}};
export const getZoneStats=()=>({...stats,loaded:[...stats.loaded],failed:[...stats.failed]});

function normalizeGeo(mesh:THREE.Mesh):THREE.BufferGeometry{
  let g=mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);
  for(const name of Object.keys(g.attributes))
    if(!['position','normal','uv'].includes(name))g.deleteAttribute(name);
  if(!g.attributes.normal)g.computeVertexNormals();
  if(!g.attributes.uv){const n=g.attributes.position.count;
    g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));}
  if(!g.index)g=mergeVertices(g);
  return g;}

function hideProxies(root:THREE.Object3D,cellIds:string[]){
  const cells=CELLS.filter(c=>cellIds.includes(c.id));let hidden=0;
  root.updateMatrixWorld(true);
  const gaming=root.getObjectByName('ITEM_32_GamingProxy');
  if(cellIds.includes('Bed3Block')&&gaming&&gaming.visible){gaming.visible=false;hidden++;}
  root.traverse(o=>{
    if(!(o instanceof THREE.Mesh)||!o.visible||KEEP.test(o.name))return;
    if(o.name.startsWith('hero_'))return;
    const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    const bx=c.x+10,by=6.9-c.z;
    if(cells.some(cell=>bx>=cell.x0&&bx<=cell.x1&&by>=cell.y0&&by<=cell.y1)){
      // kitchen: never hide hero puja niche content (already hero_*) / foyer spill
      o.visible=false;hidden++;}});
  return hidden;}

export async function loadZonePacks(root:THREE.Object3D,cutaway:CutawayController){
  for(const def of PACKS){
    const pack=MODEL_PACKS.find(p=>p.id===def.id);
    if(!pack||pack.status!=='ready'){stats.failed.push(def.id+':pending');continue;}
    showLoaderOverlay('LOADING '+def.id.toUpperCase());
    try{
      const scene=await loadGLB(pack.url,(loaded,total)=>{
        setLoaderProgress(Math.min(96,loaded/(total>0?total:pack.sizeBytes)*100),
          'LOADING '+def.id.toUpperCase());});
      upgradeLoadedMaterials(scene);scene.updateMatrixWorld(true);
      const buckets=new Map<string,{tall:boolean;sub:string;mat:THREE.Material;geos:THREE.BufferGeometry[];names:string[]}>();
      scene.traverse(o=>{
        if(!(o instanceof THREE.Mesh))return;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        const tall=TALL.test(o.name);
        // Part 8.5 kitchen subgroups: pantry reposition + pendant hide
        let sub='';
        if(def.id==='kitchen-pantry'){
          if(o.parent?.name==='41_PantryShelving_Root')sub='pantryShelf';
          else if(/^(Back|Cornice\.001|Glass0|FrameH0|Counter|Backsplash|CanLid0|Book0|Book1|Book2|Bowl|UnderCabinetLED)$/.test(o.name))sub='pantryCab';
          else if(/^Pendant/.test(o.name))sub='pendant';}
        const key=`${sub}|${tall?'tall':'static'}|${mats[0].uuid}`;
        if(!buckets.has(key))buckets.set(key,{tall,sub,mat:mats[0],geos:[],names:[]});
        const e=buckets.get(key)!;e.geos.push(normalizeGeo(o));e.names.push(o.name);});
      const group=new THREE.Group();group.name='zone_'+def.id;
      group.scale.setScalar(def.s);group.position.set(def.ox,def.oy??0,def.oz);
      root.add(group);
      for(const e of buckets.values()){
        const geo=e.geos.length===1?e.geos[0]:mergeGeometries(e.geos,false);
        if(!geo)continue;
        const m=new THREE.Mesh(geo,e.mat);
        m.name=`zone_${def.id}_${e.tall?'tall_':''}${e.mat.name}`;
        const pol=shadowPolicy(e.names.join(' '),e.mat);
        m.castShadow=pol.cast;m.receiveShadow=pol.receive;
        // Part 8.5 pantry bay: shelving NW bay, cabinets SW bay (pack-local offsets)
        if(e.sub==='pantryShelf')m.position.set(0.95,0,0.16);
        if(e.sub==='pantryCab')m.position.set(-0.1,0,-0.64);
        if(e.tall){const tg=new THREE.Group();tg.name=m.name+'_group';tg.add(m);
          group.add(tg);cutaway.registerTall(tg);}
        else group.add(m);
        if(e.sub==='pendant')cutaway.registerHideInCutaway(m);
        stats.meshCount++;
        stats.triangles+=Math.round((geo.index?geo.index.count:geo.attributes.position.count)/3);}
      root.updateMatrixWorld(true);
      const b=bboxOf(group);
      stats.groups[def.id]=`bx ${(b.min.x+10).toFixed(2)}..${(b.max.x+10).toFixed(2)} `+
        `by ${(6.9-b.max.z).toFixed(2)}..${(6.9-b.min.z).toFixed(2)} h ${b.max.y.toFixed(2)}`;
      console.info('[zone]',def.id,stats.groups[def.id]);
      stats.hiddenProxies+=hideProxies(root,def.cells);
      stats.loaded.push(def.id);
    }catch(err){
      stats.failed.push(def.id);console.warn('[zone] failed, proxies remain',def.id,err);}
  }
  setLoaderProgress(100,'SHOWROOM READY');setTimeout(hideLoaderOverlay,400);
  return stats;}
