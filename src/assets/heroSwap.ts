import {getMaterial} from '../materials/materialLibrary';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadGLB} from '../engine/assetLoader';
import {cleanGeometry,heightClass} from './zoneSwap';
import {markFurniture} from '../camera/occupancy';
import {requestShadows} from '../scene/shadows';
import {upgradeLoadedMaterials,shadowPolicy} from '../materials/upgradeLoadedMaterials';
import {MODEL_PACKS} from './manifest';
import {bboxOf} from './bboxAlign';
import type {DoorController} from '../interaction/doorController';
import type {CutawayController} from '../interaction/cutawayController';

/** Part 7: live hero GLB swap — Grand Living & Dining, Foyer, Puja (empty).
 *  GLB hierarchy inspected 2026-12-29: 721 flat meshes in zone-assembly local
 *  coords (x=Blender x, z=-Blender y), no ITEM_* group nodes, no embedded
 *  textures, 83 materials. Sub-groups split spatially:
 *    living  by>=3.6            x0.02..7.33 by4.07..7.83 h2.30
 *    foyer   by<3.6, x>=2.0     x2.46..5.52 by-0.11..2.31 (door 1.86m wide!)
 *    puja    by<3.6, x<2.0      x0.02..1.94 by0.06..2.27 (jaali W, cabinet E)
 *  Static meshes merged by upgraded library material (721 -> ~50 draw calls).
 *  Concept 1/2/3 retints apply automatically: hero shares library singletons. */
export const PUJA_OWNER='hero-core';
type Sub='living'|'foyer'|'puja';
/** subgroup transform into apartmentRoot local (x=bx, z=-by): pos=(ox,0,oz), uniform s.
 *  living: fit Drawing inner bx6.80..14.28, centred by7.22 (raw v5 scale1.2 overflowed).
 *  foyer: door centre anchored bx9.825/by0.45 in widened 1.79m south gap.
 *  puja: NE room bx5.85..8.02/by2.3..4.1, walled from kitchen/utility, entry from Drawing (north) only. */
const XFORM:Record<Sub,{s:number;ox:number;oz:number}>={ 
  living:{s:1.02,ox:6.79,oz:-1.15},
  foyer:{s:0.96,ox:6.009,oz:-0.431},
  puja:{s:0.82,ox:6.131,oz:-2.20}};
const TARGET:Record<Sub,{bx:[number,number];by:[number,number]}>={
  living:{bx:[6.8,14.28],by:[4.22,10.22]},
  foyer:{bx:[8.2,11.32],by:[0.3,4.1]},
  puja:{bx:[5.85,8.2],by:[2.3,4.1]}};
/** focal pieces keep more height than the 1.2 m slice */
const FOCAL=/MarbleSlab|BrassInlay|Slat|Flute|TV|LED|Jaali|Backlight|Medallion|Corner_Ring|Reveal|Frame_|Mirror/i;
const DOOR_CENTRE_X=3.975;
/** local offsets: dining to the east wall, sofa off the walkway, puja cabinet flush to the east wall */
const OFFSET:Record<string,[number,number]>={dining:[.22,-.35],sofa:[-.18,.15],cabinet:[.5,0]};

export interface HeroStats{loaded:boolean;status:string;meshCount:number;triangles:number;
  drawCalls:number;replacedProxies:string[];doorAttached:boolean;pujaOwner:string;
  bboxWarnings:string[];groups:Record<string,string>}
const stats:HeroStats={loaded:false,status:'pending',meshCount:0,triangles:0,drawCalls:0,
  replacedProxies:[],doorAttached:false,pujaOwner:PUJA_OWNER,bboxWarnings:[],groups:{}};
export const getHeroStats=()=>({...stats,bboxWarnings:[...stats.bboxWarnings]});

export async function loadHeroPack(root:THREE.Object3D,doors:DoorController,
  cutaway:CutawayController,renderer:THREE.WebGLRenderer){
  const pack=MODEL_PACKS.find(p=>p.id==='core-living-foyer-puja');
  if(!pack||pack.status!=='ready'){stats.status='pending-manifest';return stats;}
  try{
    const scene=await loadGLB(pack.url);
    upgradeLoadedMaterials(scene);scene.updateMatrixWorld(true);
    // --- classify + bucket ---
    const buckets=new Map<string,{sub:Sub;kind:string;region:string;mat:THREE.Material;geos:THREE.BufferGeometry[];names:string[]}>();
    const leafGeos:{L:Map<string,{mat:THREE.Material;geos:THREE.BufferGeometry[];names:string[]}>;
                    R:Map<string,{mat:THREE.Material;geos:THREE.BufferGeometry[];names:string[]}>}
      ={L:new Map(),R:new Map()};
    const leafBox={L:new THREE.Box3(),R:new THREE.Box3()};
    let srcMeshes=0,srcTris=0;
    scene.traverse(o=>{
      if(!(o instanceof THREE.Mesh))return;
      // Final polish: foyer planter pot/brass band/stems read as stray brass disc+rod in living view — removed
      if(/^(Planter_Pot|Planter_BrassBand|Planter_Soil|Plant_Stem_|Plant_Leaf_)/.test(o.name))return;
      srcMeshes++;
      const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3());
      const by=-c.z,sub:Sub=by>=3.6?'living':c.x>=2.0?'foyer':'puja';
      // Part 8.5: drop stray small decor poking west behind TV wall
      if(sub==='living'&&c.x<0.12&&(b.max.y-b.min.y)<1.2)return;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      srcTris+=Math.round((o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3);
      const isLeaf=sub==='foyer'&&(/^Door_Leaf_[LR]/.test(o.name)||
        (/^(Handle|Hinge|Pivot)_/.test(o.name)&&by<0.6)||/^CentreAstragal|^MeetingRebate/.test(o.name));
      if(isLeaf){
        const side=/^CentreAstragal|^MeetingRebate/.test(o.name)||c.x<DOOR_CENTRE_X?'L':'R';
        leafBox[side].union(b);
        const key=mats[0].uuid;
        if(!leafGeos[side].has(key))leafGeos[side].set(key,{mat:mats[0],geos:[],names:[]});
        const e=leafGeos[side].get(key)!;e.geos.push(cleanGeometry(o));e.names.push(o.name);return;}
      const t0=XFORM[sub],hc=heightClass(o.name,b.min.y*t0.s,b.max.y*t0.s);
      const focal=FOCAL.test(o.name)&&!(sub==='puja'&&(b.min.x+b.max.x)/2>1.3)&&(sub!=='foyer'||/^Mirror/.test(o.name));
      const kind=hc==='low'?'static':focal?(b.min.y*t0.s>1.55?'above':'hero'):hc;
      // Part 8.5b: dining pushed NE wall, sofa SW -> clear sofa-dining walkway
      // Final polish: SideTable_* parts share sofa offset (split offsets caused stray brass disc+stem)
      const region=sub==='living'?(/^SideTable_/.test(o.name)?'sofa':c.x>=5.0?'dining':c.x>=0.8?'sofa':'tv'):sub==='puja'&&c.x>1.3?'cabinet':'';
      const key=`${sub}|${region}|${kind}|${mats[0].uuid}`;
      if(!buckets.has(key))buckets.set(key,{sub,kind,region,mat:mats[0],geos:[],names:[]});
      const e=buckets.get(key)!;const geo=cleanGeometry(o);e.geos.push(geo);e.names.push(o.name);
      const off=OFFSET[region]??[0,0];markFurniture(o.name,geo,new THREE.Matrix4().makeTranslation(t0.ox,0,t0.oz).scale(new THREE.Vector3(t0.s,t0.s,t0.s)).multiply(new THREE.Matrix4().makeTranslation(off[0],0,off[1])));});
    // --- build subgroup groups ---
    const groups:Record<Sub,THREE.Group>={living:new THREE.Group(),foyer:new THREE.Group(),puja:new THREE.Group()};
    (Object.keys(groups)as Sub[]).forEach(sub=>{
      const g=groups[sub],t=XFORM[sub];
      g.name=sub==='living'?'hero_living_dining':sub==='foyer'?'hero_foyer':'hero_puja';
      g.scale.setScalar(t.s);g.position.set(t.ox,0,t.oz);root.add(g);});
    let mergedMeshes=0,mergedTris=0;
    for(const e of buckets.values()){
      const geo=e.geos.length===1?e.geos[0]:mergeGeometries(e.geos,false);
      if(!geo){stats.bboxWarnings.push('merge failed: '+e.names[0]);continue;}
      const m=new THREE.Mesh(geo,e.mat);
      m.name=`hero_${e.sub}_${e.kind}_${e.mat.name}`;
      const pol=shadowPolicy(e.names.join(' '),e.mat);
      m.castShadow=pol.cast;m.receiveShadow=pol.receive;
      const off=OFFSET[e.region];if(off)m.position.set(off[0],0,off[1]);
      groups[e.sub].add(m);
      if(e.kind==='hero')cutaway.registerHeroTall(m);else if(e.kind==='tall')cutaway.registerTall(m);
      else if(e.kind==='above')cutaway.registerHideInCutaway(m);
      mergedMeshes++;mergedTris+=Math.round((geo.index?geo.index.count:geo.attributes.position.count)/3);}
    // --- foyer door hinge pivots (outer edges from leaf bboxes) ---
    const mkPivot=(side:'L'|'R')=>{
      const hinge=new THREE.Vector3(side==='L'?leafBox.L.min.x:leafBox.R.max.x,0,
        (leafBox[side].min.z+leafBox[side].max.z)/2);
      const pivot=new THREE.Group();pivot.name=`Door_Leaf_${side}_HeroPivot`;
      pivot.position.copy(hinge);groups.foyer.add(pivot);
      for(const e of leafGeos[side].values()){
        const geo=e.geos.length===1?e.geos[0]:mergeGeometries(e.geos,false);
        if(!geo)continue;
        const m=new THREE.Mesh(geo,e.mat);m.name=`hero_door_leaf_${side}_${e.mat.name}`;
        m.position.copy(hinge).multiplyScalar(-1);
        m.castShadow=m.receiveShadow=true;pivot.add(m);mergedMeshes++;
        mergedTris+=Math.round((geo.index?geo.index.count:geo.attributes.position.count)/3);}
      return pivot;};
    const pivotL=mkPivot('L'),pivotR=mkPivot('R');
    doors.attachHeroFoyerDoor(pivotL,pivotR);
    for(const p of[pivotL,pivotR])p.traverse(o=>{if(o instanceof THREE.Mesh){const n=(o.material as THREE.Material).name;
      if(n==='walnutDark'||n==='cabinetWood')o.material=getMaterial('doorWood');else if(n==='walnutFlute')o.material=getMaterial('doorFlute');}});
    cutaway.registerDoor(pivotL);cutaway.registerDoor(pivotR);
    // --- bbox audit (root-local x=bx, z=-by) ---
    root.updateMatrixWorld(true);
    (Object.keys(groups)as Sub[]).forEach(sub=>{
      const b=bboxOf(groups[sub]);
      // convert world -> apartment local (root offset -10,0,6.9)
      const bx:[number,number]=[b.min.x+10,b.max.x+10];
      const by:[number,number]=[6.9-b.max.z,6.9-b.min.z];
      stats.groups[sub]=`bx ${bx[0].toFixed(2)}..${bx[1].toFixed(2)} by ${by[0].toFixed(2)}..${by[1].toFixed(2)} h ${b.max.y.toFixed(2)}`;
      const t=TARGET[sub],tol=0.06;
      if(bx[0]<t.bx[0]-tol||bx[1]>t.bx[1]+tol||by[0]<t.by[0]-tol||by[1]>t.by[1]+tol)
        stats.bboxWarnings.push(`${sub} outside target: ${stats.groups[sub]} vs bx${t.bx} by${t.by}`);
      });
    // --- atomic proxy swap (only on success) ---
    for(const name of['proxy_living_dining','proxy_foyer','proxy_puja']){
      const p=root.getObjectByName(name);
      if(p){p.visible=false;stats.replacedProxies.push(name);}}
    requestShadows(3);
    stats.loaded=true;stats.status='ready';stats.meshCount=mergedMeshes;
    stats.triangles=mergedTris;stats.doorAttached=doors.heroAttached;
    stats.drawCalls=renderer.info.render.calls;
  }catch(err){
    stats.status='fallback-proxies';stats.loaded=false;
    console.warn('[hero] GLB load failed, proxies remain',err);
  }
  return stats;}
