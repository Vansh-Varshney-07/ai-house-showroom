import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadGLB} from '../engine/assetLoader';
import {upgradeLoadedMaterials,shadowPolicy} from '../materials/upgradeLoadedMaterials';
import {MODEL_PACKS} from './manifest';
import {showLoaderOverlay,setLoaderProgress,hideLoaderOverlay} from '../ui/loaderOverlay';
import {requestShadows} from '../scene/shadows';
import {markFurniture} from '../camera/occupancy';
import type {CutawayController} from '../interaction/cutawayController';

/** Six streamed room packs. Every pack is split into named items; each item is baked into plan
 *  coordinates, so rooms can be placed individually even when one GLB contains several of them. */
interface Src{name:string;parent:string;mat:string;index:number;box:THREE.Box3}
/** Fit the item's own bounding box into this plan rectangle. rot = quarter turns counter-clockwise. */
interface Fit{x0:number;y0:number;x1:number;y1:number;h:number;rot?:0|1|2|3;z?:number}
interface Move{dx?:number;dy?:number;turn?:boolean}
interface Item{id:string;match:(s:Src)=>boolean;fit?:Fit;move?:Move;copies?:Fit[];drop?:boolean;below?:number}
interface PackDef{id:string;s:number;ox:number;oz:number;oy?:number;items?:Item[]}
const n=(re:RegExp)=>(s:Src)=>re.test(s.name);
const under=(p:string)=>(s:Src)=>s.parent.startsWith(p);
const PACKS:PackDef[]=[
 {id:'deck-pool',s:0.407,ox:6.52,oz:-9.91,oy:0.04,items:[
   // Pool keeps its true 3.9 x 2.3 m size (was shown at 40%).
   {id:'pool',match:n(/^(Coping|PoolWall|Bench|FloorGrout|FloorDrain|Water|Overflow|UWLight|Jet)/),
     fit:{x0:10.25,y0:12.62,x1:14.15,y1:14.86,h:0.52}},
   {id:'chairs',match:s=>s.parent.startsWith('Master_House_Chair')||s.name==='Table_Top',
     fit:{x0:12.15,y0:10.72,x1:13.75,y1:12.32,h:0.72,rot:1}},
   {id:'loungers',match:n(/^(Lounger\d*_(slat|back\d|pillow)|SideTableMid|SideTableEast_top)/),
     fit:{x0:15.0,y0:11.35,x1:16.6,y1:12.95,h:0.62},copies:[{x0:4.0,y0:11.35,x1:5.6,y1:12.95,h:0.62}]},
   {id:'pergola',match:s=>s.box.min.x>.3&&s.box.max.x<6.3&&-s.box.min.z<6.1&&-s.box.max.z>2.4&&!/Fern|Sheer|Rail|Fascia/.test(s.name),
     fit:{x0:6.95,y0:12.45,x1:9.95,y1:14.75,h:1.95}},
   {id:'rest',match:()=>true,drop:true}]}, // miniature bar, fireplace, green wall and duplicate railings
 {id:'kitchen-pantry',s:0.64,ox:0.05,oz:-0.5,items:[
   {id:'tower',match:s=>-s.box.max.z*.64+.5>3.3&&s.box.min.x*.64+.05>4.42&&s.box.max.x*.64+.05<5.84,move:{dx:-0.52,dy:-2.98,turn:true}}, // was standing in the kitchen doorway
   {id:'pantryShelf',match:under('41_PantryShelving'),move:{dx:0.02}},
   {id:'pantryCab',match:n(/^(Back|Cornice\.001|Glass0|FrameH0|Counter|Backsplash|CanLid0|Book[012]|Bowl|UnderCabinetLED)$/)},
   {id:'pendant',match:n(/^Pendant/),drop:true},
   {id:'pulls',match:n(/^DrawerPull/),move:{},below:0.95}, // the pendant rods are joined to the drawer pulls in this mesh
   {id:'breakfast',match:s=>{const x=(s.box.min.x+s.box.max.x)*.32+.05,y=.5-(s.box.min.z+s.box.max.z)*.32;return x>4.5&&x<5.8&&y<2.5;},move:{dx:-0.1,dy:0.4}},
   {id:'utility',match:s=>.05+.64*(s.box.min.x+s.box.max.x)/2>5.85&&.5-.64*(s.box.min.z+s.box.max.z)/2>2.3,move:{dy:-1.85}}]},
 {id:'bed1-upper',s:0.78,ox:14.45,oz:-4.57,items:[
   {id:'longAlmirah',match:under('ClosetLongAlmirah'),fit:{x0:14.47,y0:5.0,x1:14.98,y1:7.1,h:1.88}}, // clears the corridor door
   {id:'almirah2',match:under('ClosetMediumAlmirah2'),move:{dy:0.28}}]},
 {id:'bed2-lower',s:0.72,ox:16.45,oz:-2.3,items:[
   {id:'shell',match:n(/^(Wall_|Floor|PlankGroove)/),drop:true}]}, // duplicate floor and half-walls
 // Three rooms were exported on top of each other at the origin; separate them by export order.
 {id:'rooms-123',s:1,ox:0,oz:0,items:[
   {id:'dressingStorage',match:s=>s.index<125&&/^(Storage|StoreBox|Folded)/.test(s.name),fit:{x0:12.45,y0:3.12,x1:12.79,y1:4.0,h:1.75}},
   {id:'dressingClutter',match:s=>s.index<125&&/^(Basket|E_Back)/.test(s.name),drop:true}, // stood in the only way through to the bath lobby
   {id:'dressing',match:s=>s.index<125,fit:{x0:11.36,y0:2.62,x1:12.36,y1:3.82,h:1.62}},
   {id:'closetMirror',match:s=>s.index<401&&/^Mirror/.test(s.name),fit:{x0:12.9,y0:3.08,x1:12.94,y1:3.56,h:1.7}},
   {id:'closet',match:s=>s.index<401,fit:{x0:12.96,y0:2.36,x1:14.34,y1:4.04,h:1.95}},
   {id:'washroom',match:()=>true,fit:{x0:12.47,y0:0.07,x1:14.33,y1:2.23,h:1.85,rot:2}}]},
 {id:'bed3-gaming',s:0.78,ox:0.05,oz:-6.95,items:[
   {id:'northRail',match:s=>/^(GlassPanel|RailPost|Handrail)/.test(s.name)&&-s.box.max.z>4.42,drop:true}, // replaced by the glazed wall
   // the pack packs a lounge, spare couch and planters into the walkway: keep the route from both doors to the garden clear
   {id:'spare',match:n(/^(Couch_|Bench_(Base|Brass|Channel|Cushion|Foot|Leg|Pip|Top)|Footrest|PlanterNorth|BalconyRug|Table_|Seat_|RoundPot)/),drop:true},
   {id:'lounge',match:n(/^LoungeSeat/),fit:{x0:2.55,y0:9.75,x1:3.75,y1:10.3,h:0.8}},
   {id:'tv',match:s=>{const x=(s.box.min.x+s.box.max.x)*.39+.05,y=6.95-(s.box.min.z+s.box.max.z)*.39;return x>.98&&x<1.42&&y>7.44&&y<9.36;},move:{dy:0.28}},
   {id:'desk',match:s=>{const x=(s.box.min.x+s.box.max.x)*.39+.05,y=6.95-(s.box.min.z+s.box.max.z)*.39;return x>1.2&&x<2.33&&y<7.6;},move:{dx:-0.33}},
   {id:'bed',match:s=>{const x=(s.box.min.x+s.box.max.x)*.39+.05,y=6.95-(s.box.min.z+s.box.max.z)*.39;return x>2.0&&x<3.8&&y>7.2&&y<9.2;},move:{dy:0.34}},
   {id:'console',match:s=>{const x=(s.box.min.x+s.box.max.x)*.39+.05,y=6.95-(s.box.min.z+s.box.max.z)*.39;return x>4.4&&y>9.9;},move:{dy:0.18}}]}]; // was inside the bed
export interface ZoneStats{loaded:string[];failed:string[];meshCount:number;triangles:number;hiddenProxies:number;groups:Record<string,string>}
const stats:ZoneStats={loaded:[],failed:[],meshCount:0,triangles:0,hiddenProxies:0,groups:{}};
export const getZoneStats=()=>({...stats,loaded:[...stats.loaded],failed:[...stats.failed]});

/** keep position/normal/uv only so differently exported meshes can merge */
export function cleanGeometry(mesh:THREE.Mesh):THREE.BufferGeometry{
  let g=mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);
  for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
  if(!g.attributes.normal)g.computeVertexNormals();
  if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(boxUv(g),2));
  if(!g.index)g=mergeVertices(g);
  return g;}
/** metric box-projected UVs, so untextured exports still show wood grain and stone veins */
export function boxUv(g:THREE.BufferGeometry){
  const p=g.attributes.position,nr=g.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const ax=Math.abs(nr.getX(i)),ay=Math.abs(nr.getY(i)),az=Math.abs(nr.getZ(i));
    if(ay>=ax&&ay>=az){uv[i*2]=p.getX(i)*.6;uv[i*2+1]=p.getZ(i)*.6;}
    else if(ax>=az){uv[i*2]=p.getY(i)*.6;uv[i*2+1]=p.getZ(i)*.6;}
    else{uv[i*2]=p.getY(i)*.6;uv[i*2+1]=p.getX(i)*.6;}}
  return uv;}
function fitMatrix(b:THREE.Box3,f:Fit){
  const turn=new THREE.Matrix4().makeRotationY((f.rot??0)*Math.PI/2),r=b.clone().applyMatrix4(turn),size=r.getSize(new THREE.Vector3());
  const sx=(f.x1-f.x0)/size.x,sz=(f.y1-f.y0)/size.z,sy=f.h/size.y;
  return new THREE.Matrix4().makeTranslation(f.x0-r.min.x*sx,(f.z??0)-r.min.y*sy,-f.y1-r.min.z*sz)
    .multiply(new THREE.Matrix4().makeScale(sx,sy,sz)).multiply(turn);}
function moveMatrix(b:THREE.Box3,m:Move){
  const c=b.getCenter(new THREE.Vector3()),t=new THREE.Matrix4().makeTranslation(m.dx??0,0,-(m.dy??0));
  if(!m.turn)return t;
  return t.multiply(new THREE.Matrix4().makeTranslation(c.x,0,c.z)).multiply(new THREE.Matrix4().makeRotationY(Math.PI))
    .multiply(new THREE.Matrix4().makeTranslation(-c.x,0,-c.z));}
const NEVER_CLIP=/Leaf|Plant|Tree|Fern|Post|Beam|Brace|Slat|Purlin|Rafter|Pergola/i;
/** above = whole object hangs above the cutaway slice; tall = crosses it; low = furniture */
export function heightClass(name:string,min:number,max:number):'above'|'tall'|'low'{
  if(NEVER_CLIP.test(name)&&!/Lattice/.test(name))return'low';
  return min>1.14?'above':max>1.3?'tall':'low';}

/** drops triangles that lie entirely above h metres */
function keepBelow(g:THREE.BufferGeometry,h:number){const p=g.attributes.position,i=g.index!,out:number[]=[];
  for(let k=0;k<i.count;k+=3){const t=[i.getX(k),i.getX(k+1),i.getX(k+2)];if(t.some(v=>p.getY(v)<h))out.push(...t);}g.setIndex(out);}
function hideProxy(root:THREE.Object3D,id:string){const p=root.getObjectByName('proxy_'+id);if(!p)return 0;p.removeFromParent();return 1;}

async function loadPack(def:PackDef,root:THREE.Object3D,cutaway:CutawayController,onBytes:(id:string,n:number)=>void){
  const pack=MODEL_PACKS.find(p=>p.id===def.id);
  if(!pack||pack.status!=='ready'){stats.failed.push(def.id+':pending');return;}
  try{
    const scene=await loadGLB(pack.url,loaded=>onBytes(def.id,loaded));
    upgradeLoadedMaterials(scene);scene.updateMatrixWorld(true);
    const base=new THREE.Matrix4().makeTranslation(def.ox,def.oy??0,def.oz).multiply(new THREE.Matrix4().makeScale(def.s,def.s,def.s));
    const sources:{o:THREE.Mesh;src:Src;item:Item|null}[]=[];let index=0;
    scene.traverse(o=>{if(!(o instanceof THREE.Mesh))return;
      const mat=Array.isArray(o.material)?o.material[0]:o.material;
      const src:Src={name:o.userData.name??o.name,parent:o.parent?.name??'',mat:mat.name,index:index++,box:new THREE.Box3().setFromObject(o)};
      sources.push({o,src,item:def.items?.find(i=>i.match(src))??null});});
    const group=new THREE.Group();group.name='zone_'+def.id;
    const buckets=new Map<string,{kind:string;mat:THREE.Material;geos:THREE.BufferGeometry[];names:string[]}>();
    const addItem=(list:typeof sources,m:THREE.Matrix4,below?:number)=>{for(const{o,src}of list){
      const geo=cleanGeometry(o).applyMatrix4(m);if(below)keepBelow(geo,below);geo.computeBoundingBox();
      markFurniture(src.name,geo);
      const b=geo.boundingBox!,kind=heightClass(src.name,b.min.y,b.max.y),mat=Array.isArray(o.material)?o.material[0]:o.material,key=kind+mat.uuid;
      if(!buckets.has(key))buckets.set(key,{kind,mat,geos:[],names:[]});
      const e=buckets.get(key)!;e.geos.push(geo);e.names.push(src.name);}};
    addItem(sources.filter(s=>!s.item),base);
    for(const item of def.items??[]){
      const list=sources.filter(s=>s.item===item);if(!list.length||item.drop)continue;
      const raw=new THREE.Box3();list.forEach(s=>raw.union(s.src.box));
      if(item.fit)for(const f of[item.fit,...(item.copies??[])])addItem(list,fitMatrix(raw,f));
      else addItem(list,moveMatrix(raw.clone().applyMatrix4(base),item.move??{}).multiply(base),item.below);}
    for(const e of buckets.values()){
      const geo=e.geos.length===1?e.geos[0]:mergeGeometries(e.geos,false);if(!geo){console.warn('[zone] merge failed',def.id,e.names[0]);continue;}
      const m=new THREE.Mesh(geo,e.mat),pol=shadowPolicy(e.names.join(' '),e.mat);
      m.name=`zone_${def.id}_${e.kind}_${e.mat.name}`;m.castShadow=pol.cast;m.receiveShadow=pol.receive;group.add(m);
      if(e.kind==='tall')cutaway.registerTall(m);else if(e.kind==='above')cutaway.registerHideInCutaway(m);
      stats.meshCount++;stats.triangles+=Math.round((geo.index?geo.index.count:geo.attributes.position.count)/3);}
    root.add(group);requestShadows(3);
    const b=new THREE.Box3();group.children.forEach(c=>b.union((c as THREE.Mesh).geometry.boundingBox??new THREE.Box3().setFromBufferAttribute((c as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute)));
    stats.groups[def.id]=`bx ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)} by ${(-b.max.z).toFixed(2)}..${(-b.min.z).toFixed(2)} h ${b.max.y.toFixed(2)}`;
    stats.hiddenProxies+=hideProxy(root,def.id);stats.loaded.push(def.id);
  }catch(err){stats.failed.push(def.id);console.warn('[zone] failed, proxies remain',def.id,err);}}

/** All packs download together; each swaps in as soon as it is ready. */
export async function loadZonePacks(root:THREE.Object3D,cutaway:CutawayController,onPack?:()=>void){
  const got:Record<string,number>={},total=PACKS.reduce((s,d)=>s+(MODEL_PACKS.find(p=>p.id===d.id)?.sizeBytes??0),0);
  showLoaderOverlay('LOADING INTERIORS');
  const progress=(id:string,bytes:number)=>{got[id]=bytes;
    setLoaderProgress(Math.min(98,Object.values(got).reduce((a,b)=>a+b,0)/total*100),'LOADING INTERIORS');};
  await Promise.all(PACKS.map(d=>loadPack(d,root,cutaway,progress).then(()=>onPack?.())));
  setLoaderProgress(100,stats.failed.length?'SOME ROOMS UNAVAILABLE':'SHOWROOM READY');setTimeout(hideLoaderOverlay,500);
  return stats;}
