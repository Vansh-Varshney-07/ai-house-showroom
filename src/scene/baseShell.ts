import * as THREE from 'three';
import {APARTMENT_OFFSET} from '../engine/coords';
import {GAMING_OFFSET_FIX} from '../data/gamingSofaFix';
import {getMaterial} from '../materials/materialLibrary';
import {makeFloor} from '../materials/floorMaterials';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildOrganicFoliage} from './foliageFactory';
// id,x0,y0,x1,y1,floor colour (Blender metres, v5 CELLS)
const CELLS:[string,number,number,number,number,number][]=[
['Bed3Block',0,6.9,6.7,10.65,0xcbbba4],['BalconyNorthWest',0,10.65,6.7,13.6,0x598c52],
['PassageWest',0,4.1,3.6,6.9,0xc7c2b8],['DrawingWest',3.6,4.1,6.7,6.9,0xdfd7ca],
['DeckPool',6.7,10.35,14.4,13.75,0x9e8061],['Drawing',6.7,4.1,14.4,10.35,0xdfd7ca],
['BalconyEastBed1',19.2,6.95,20,13.6,0x598c52],['BalconyNorthBed1',14.4,10.7,19.2,13.6,0x598c52],
['Bedroom1',14.4,6.95,19.2,10.7,0xc8b49b],['BathWardrobeEast',14.4,4.1,20,6.95,0xcfc6b8],
['KitchenBlock',0,0.45,5.85,4.1,0xb89c84],['KitchenUtility',5.85,0.45,8.2,2.3,0xb89c84],['PujaRoom',5.85,2.3,8.2,4.1,0xdfd7ca],['EntranceFoyer',8.2,0.45,11.3,4.1,0xdfd7ca],
['Dressing',11.3,2.3,12.85,4.1,0xd9cfc0],['WardrobeSouth',12.85,2.3,14.4,4.1,0xd9cfc0],
['PassageSouth',11.3,0.45,12.4,2.3,0xc7c2b8],['WashroomSouth',12.4,0,14.4,2.3,0xcfc6b8],
['Bedroom2',14.4,0.45,19.2,4.1,0xc8b49b],['BalconyEastBed2',19.2,0.45,20,4.1,0x598c52]];
const mat=(c:number,r=0.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const WALL=getMaterial('wallPlaster'),CAP=getMaterial('wallCap'),CREAM=getMaterial('boucleIvory'),
WALNUT=getMaterial('walnutDark'),MARBLE=getMaterial('marbleWhite'),DARK=getMaterial('marbleNero'),
BRASS=getMaterial('brassBrushed'),GREEN=getMaterial('foliage'),POOL=getMaterial('poolWater'),
WHITE=getMaterial('whiteCeramic'),TAUPE=getMaterial('boucleTaupe'),JAALI=getMaterial('jaaliBacklit'),
RUGM=getMaterial('wovenRug'),SEAT=getMaterial('boucleSeat'),COGNAC=getMaterial('cognacAccent'),
GLASS=getMaterial('archGlass'),LED=getMaterial('ledWarm'),POOLTILE=getMaterial('poolTile'),
PLANTER=getMaterial('planterCharcoal'),SOIL=getMaterial('soil'),TV=getMaterial('tvScreen');
/** box in Blender coords: centre x,y, base z, size w(x) d(y) h(z) */
function box(parent:THREE.Object3D,name:string,x:number,y:number,z:number,w:number,d:number,h:number,m:THREE.Material,rotY=0){
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.name=name;
  o.position.set(x,z+h/2,-y); o.rotation.y=rotY; o.castShadow=o.receiveShadow=true; parent.add(o); return o;
}
function cyl(parent:THREE.Object3D,name:string,x:number,y:number,z:number,r:number,h:number,m:THREE.Material,sx=1,sz=1){
  const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,28),m); o.name=name;
  o.position.set(x,z+h/2,-y); o.scale.set(sx,1,sz); o.castShadow=o.receiveShadow=true; parent.add(o); return o;
}
function bed(p:THREE.Object3D,x:number,y:number,rot=0){
  const g=new THREE.Group(); g.position.set(x,0,-y); g.rotation.y=rot; p.add(g);
  const b=(n:string,dx:number,dy:number,z:number,w:number,d:number,h:number,m:THREE.Material)=>box(g,n,dx,dy,z,w,d,h,m);
  b('bed',0,0,0.05,1.9,2.2,0.42,WHITE); b('throw',0,-0.55,0.48,1.92,0.75,0.07,getMaterial('cognacAccent'));
  b('headboard',0,1.18,0,2.0,0.16,1.05,WALNUT); b('pillowL',-0.48,0.82,0.48,0.72,0.45,0.16,WHITE);
  b('pillowR',0.48,0.82,0.48,0.72,0.45,0.16,WHITE); b('rug',0,0,0.005,2.7,3.1,0.02,getMaterial('wovenRug'));
  b('sideL',-1.3,0.95,0,0.45,0.4,0.5,WALNUT); b('sideR',1.3,0.95,0,0.45,0.4,0.5,WALNUT);
}
function chairsAround(p:THREE.Object3D,cx:number,cy:number){
  for(const [dx,dy] of [[-0.95,-0.75],[-0.95,0],[-0.95,0.75],[0.95,-0.75],[0.95,0],[0.95,0.75],[0,-1.55],[0,1.55]] as const){
    box(p,'MasterChairProxy',cx+dx,cy+dy,0,0.55,0.52,0.46,CREAM);
    box(p,'MasterChairBack',cx+dx,cy+dy+(dy>1?0.24:dy<-1?-0.24:dx>0?0:0),0.46,0.55,0.14,0.38,CREAM);
  }
}
const aoMat=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.24,depthWrite:false,side:THREE.DoubleSide});
function aoSkirt(g:THREE.Group,x0:number,y0:number,x1:number,y1:number){
  // thin gradient-look strips inside floor edges (height .22) - grounds corners w/o GTAO
  const strip=(cx:number,cy:number,w:number,d:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.26,d),aoMat);
    m.position.set(cx,0.13,-cy);m.name='AOSkirt';m.castShadow=false;m.receiveShadow=false;g.add(m);};
  strip((x0+x1)/2,y0+0.012,x1-x0,0.024);strip((x0+x1)/2,y1-0.012,x1-x0,0.024);
  strip(x0+0.012,(y0+y1)/2,0.024,y1-y0);strip(x1-0.012,(y0+y1)/2,0.024,y1-y0);}
export interface SliderRef{obj:THREE.Object3D;axis:'x'|'z';dir:number;dist:number;closed:THREE.Vector3}
export interface Part5Refs{
  doorLeafL:THREE.Group;doorLeafR:THREE.Group;sliders:SliderRef[];
  cutaway:THREE.Object3D[];foliage:THREE.Mesh[];gamingLedMat:THREE.MeshStandardMaterial}
/** Walk collision segment (world XZ) blocking foyer double door when closed. */
export function getDoorCollisionBlocks(isOpen:boolean){
  return isOpen?[]:[{ax:-1.07,az:6.45,bx:0.72,bz:6.45}];} // Part7 real door bx8.93..10.72
const FOUNDATION=mat(0x2f2a25,0.92);
export function buildBaseShell(){
  const root=new THREE.Group(); root.name='apartmentRoot'; root.position.copy(APARTMENT_OFFSET);
  const sliders:SliderRef[]=[]; const cutaway:THREE.Object3D[]=[];
  const slider=(name:string,x:number,y:number,w:number,d:number,axis:'x'|'z',dir:number,dist:number)=>{
    const o=box(root,name,x,y,0,w,d,1,GLASS);o.castShadow=false;
    sliders.push({obj:o,axis,dir,dist,closed:o.position.clone()});cutaway.push(o);return o;};
  const fixedGlass=(name:string,x:number,y:number,w:number,d:number)=>{
    const o=box(root,name,x,y,0,w,d,1,GLASS);o.castShadow=false;cutaway.push(o);return o;};
  const seen=new Set<string>();
  // doorway gaps (Part 4 walk): [axis,coord,from,to] Blender m, mirrors walkController
  const OPENINGS:[string,number,number,number][]=[
   ['y',4.1,8.8,10.9],['y',4.1,6.9,7.9],['x',5.85,1.0,2.0],['x',6.7,4.6,5.6],['y',4.1,4.8,5.7],['y',6.9,1.8,3.0],['x',3.6,5.0,6.0],
   ['x',6.7,7.4,8.6],['y',10.35,8.4,12.6],['x',14.4,7.7,8.9],['x',14.4,4.9,6.0],
   ['y',4.1,15.4,16.6],['y',4.1,11.7,12.3],['y',2.3,11.6,12.3],['x',12.85,2.9,3.6],
   ['x',14.4,2.6,3.5],['y',10.65,2.4,3.6],['y',10.7,15.8,17.2],['x',19.2,8.2,9.2],
   ['x',19.2,1.8,2.8]];
  const wall=(x0:number,y0:number,x1:number,y1:number)=>{
    const key=[x0,y0,x1,y1].map(v=>v.toFixed(2)).join(','); const rev=[x1,y1,x0,y0].map(v=>v.toFixed(2)).join(',');
    if(seen.has(key)||seen.has(rev))return; seen.add(key);
    const horiz=y0===y1;
    let parts:[number,number][]=[[horiz?Math.min(x0,x1):Math.min(y0,y1),
                                  horiz?Math.max(x0,x1):Math.max(y0,y1)]];
    for(const[axis,coord,from,to]of OPENINGS){
      if(horiz&&axis==='y'&&Math.abs(coord-y0)<0.01||!horiz&&axis==='x'&&Math.abs(coord-x0)<0.01){
        const next:[number,number][]=[];
        for(const[a,b]of parts){
          if(to<=a||from>=b){next.push([a,b]);continue;}
          if(from>a)next.push([a,from]);if(to<b)next.push([to,b]);}
        parts=next;}}
    for(const[a,b]of parts){if(b-a<0.05)continue;
      const cx=horiz?(a+b)/2:x0, cy=horiz?y0:(a+b)/2;
      const w=horiz?b-a:0.09, d=horiz?0.09:b-a;
      box(root,'Wall',cx,cy,0,w,d,1,WALL);
      box(root,'WallCap',cx,cy,1,w+0.02,d+0.02,0.035,CAP);}
  };
  for(const [id,x0,y0,x1,y1,color] of CELLS){
    const g=new THREE.Group(); g.name=id; g.userData.cellId=id; root.add(g);
    void color; g.add(makeFloor(id,x0,y0,x1,y1)); aoSkirt(g,x0,y0,x1,y1);
    // Part 5: tight per-cell foundation (no white outer slab/rim in the void)
    box(g,'CellFoundation',(x0+x1)/2,(y0+y1)/2,-0.14,x1-x0,y1-y0,0.14,FOUNDATION).castShadow=false;
    // Part 8.5 dark-bronze base plinth around foundation perimeter
    const PLINTH=mat(0x2b241f,0.7);
    box(g,'BasePlinth',(x0+x1)/2,y0+0.02,-0.06,x1-x0,0.05,0.06,PLINTH);
    box(g,'BasePlinth',(x0+x1)/2,y1-0.02,-0.06,x1-x0,0.05,0.06,PLINTH);
    box(g,'BasePlinth',x0+0.02,(y0+y1)/2,-0.06,0.05,y1-y0,0.06,PLINTH);
    box(g,'BasePlinth',x1-0.02,(y0+y1)/2,-0.06,0.05,y1-y0,0.06,PLINTH);
    if(id.startsWith('Balcony')){ // teak border strips around moss pad
      box(g,'TeakBorder',(x0+x1)/2,y0+0.09,0.002,x1-x0,0.18,0.015,getMaterial('deckTeak'));
      box(g,'TeakBorder',(x0+x1)/2,y1-0.09,0.002,x1-x0,0.18,0.015,getMaterial('deckTeak'));}
    // Part7: foyer south gap widened 1.25m -> 1.79m to fit real GLB double door
    if(id==='EntranceFoyer'){wall(x0,y0,8.93,y0);wall(10.72,y0,x1,y0);}else wall(x0,y0,x1,y0);
    wall(x0,y1,x1,y1); wall(x0,y0,x0,y1); wall(x1,y0,x1,y1);
  }
  // --- furniture proxies (Part 7: hero groups hidden atomically on GLB swap) ---
  const proxyLiving=new THREE.Group();proxyLiving.name='proxy_living_dining';root.add(proxyLiving);
  const proxyFoyer=new THREE.Group();proxyFoyer.name='proxy_foyer';root.add(proxyFoyer);
  const proxyPuja=new THREE.Group();proxyPuja.name='proxy_puja';root.add(proxyPuja);
  // Drawing: TV west, curved sectional centre, dining east (NO pendant)
  box(proxyLiving,'TVWall',7.0,7.4,0,0.22,3.4,1.0,DARK); box(proxyLiving,'TVScreen',7.13,7.4,0.22,0.04,2.6,0.62,TV);
  box(proxyLiving,'MediaConsole',7.35,7.4,0,0.45,2.8,0.42,WALNUT);
  box(proxyLiving,'MediaConsoleTopNero',7.35,7.4,0.42,0.47,2.84,0.04,DARK);
  box(proxyLiving,'Kaleen',9.3,7.4,0.01,3.5,3.0,0.025,RUGM);
  box(proxyLiving,'SectionalBack',9.3,8.55,0.1,3.1,0.75,0.62,CREAM); box(proxyLiving,'SectionalSeat',9.3,7.95,0.08,3.1,0.75,0.42,CREAM);
  box(proxyLiving,'SectionalChaise',10.65,7.15,0.08,0.85,1.9,0.42,CREAM);
  cyl(proxyLiving,'CentreTable',9.25,7.05,0.08,0.62,0.34,MARBLE,1.25,0.8);
  cyl(proxyLiving,'Armchair1',8.15,6.15,0.05,0.42,0.62,CREAM); cyl(proxyLiving,'Armchair2',9.55,6.05,0.05,0.42,0.62,CREAM);
  cyl(proxyLiving,'DiningTable',12.35,7.55,0.55,0.85,0.09,MARBLE,0.72,1.45);
  box(proxyLiving,'DiningBase',12.35,7.55,0,0.55,1.5,0.55,WALNUT); chairsAround(proxyLiving,12.35,7.55);
  // Foyer + puja (empty)
  // Foyer south double door: hinged pivots at opening x9.2..10.45, y0.45 (Part 5 animated)
  const doorLeafL=new THREE.Group();doorLeafL.name='Door_Leaf_L_Pivot';
  doorLeafL.position.set(8.93,0,-0.45);proxyFoyer.add(doorLeafL);
  box(doorLeafL,'Door_Leaf_L',0.4475,0,0,0.875,0.08,1,WALNUT);
  box(doorLeafL,'DoorHandleL',0.8,0.07,0.4,0.04,0.04,0.3,BRASS);
  const doorLeafR=new THREE.Group();doorLeafR.name='Door_Leaf_R_Pivot';
  doorLeafR.position.set(10.72,0,-0.45);proxyFoyer.add(doorLeafR);
  box(doorLeafR,'Door_Leaf_R',-0.4475,0,0,0.875,0.08,1,WALNUT);
  box(doorLeafR,'DoorHandleR',-0.8,0.07,0.4,0.04,0.04,0.3,BRASS);
  cutaway.push(doorLeafL,doorLeafR);
  box(proxyFoyer,'FoyerConsoleBase',8.55,2.2,0,0.32,1.55,0.36,WALNUT);
  box(proxyFoyer,'FoyerConsole',8.55,2.2,0.36,0.38,1.65,0.08,MARBLE); // light Statuario, not nero
  box(proxyFoyer,'FoyerRug',9.8,2.1,0.01,1.5,2.2,0.025,RUGM);
  box(proxyPuja,'PujaJaali',7.55,2.3,0,0.12,1.6,1,JAALI);
  box(proxyPuja,'PujaDrawerEmpty',7.95,2.3,0,0.55,1.3,0.52,WALNUT);
  box(proxyPuja,'PujaDrawerTopEmpty',7.95,2.3,0.52,0.58,1.34,0.05,MARBLE); // EMPTY top, no diya/items
  // Kitchen: island+stools, counters, pantry
  box(root,'KitchenIsland',4.1,2.25,0,2.7,1.05,0.92,MARBLE);
  for(let i=0;i<4;i++)cyl(root,'IslandStool',3.15+i*0.65,1.45,0,0.27,0.65,CREAM);
  box(root,'KitchenCounters',3.5,3.8,0,4.4,0.65,0.92,WALNUT); box(root,'ApplianceTower',7.55,1.7,0,0.9,0.9,1,WALNUT); // utility SE, clear of Puja
  box(root,'PantryShelving',0.55,2.3,0,0.7,3.0,1,WALNUT); box(root,'BreakfastTable',6.9,1.35,0,1.2,0.8,0.72,MARBLE); proxyPuja.position.z-=1.85; // Puja NE, entry from Drawing only
  // Deck/pool
  box(root,'PoolCoping',11.9,12.35,0,3.9,2.15,0.06,getMaterial('travertineCoping'));
  box(root,'PoolTileBed',11.9,12.35,0.06,3.6,1.9,0.12,POOLTILE);
  box(root,'PoolWater',11.9,12.35,0.19,3.55,1.85,0.05,POOL).castShadow=false;
  for(let i=0;i<6;i++)box(root,'PergolaSlat',7.6+i*0.32,12.3,1.0,0.14,2.4,0.08,WALNUT);
  box(root,'DeckSofa',8.35,11.55,0.05,2.2,0.85,0.55,CREAM);
  cyl(root,'Lounger1',10.9,10.9,0.05,0.4,0.32,WHITE,1.9,1); cyl(root,'Lounger2',12.7,10.9,0.05,0.4,0.32,WHITE,1.9,1); // fully inside DeckPool
  // Part 8.5: deck planters are organic foliage (foliageFactory), no green cylinders
  // Bedrooms / baths / closets
  bed(root,16.9,8.9); bed(root,16.9,2.45); bed(root,3.1,8.85,Math.PI/2);
  box(root,'Bed1Wardrobe',18.75,8.8,0,0.65,3.2,1,WALNUT); box(root,'Bed2Wardrobe',18.75,2.3,0,0.65,3.0,1,WALNUT);
  box(root,'BathTub',18.9,5.5,0.05,0.85,1.75,0.55,WHITE); box(root,'Vanity',16.2,6.55,0,1.9,0.55,0.85,MARBLE);
  box(root,'MakeupVanity',12.05,3.65,0,1.2,0.5,0.8,MARBLE); // Room1 v2, no pot
  box(root,'WalkInCloset',13.6,3.7,0,1.35,0.55,1,WALNUT); // Room2, no tub
  box(root,'WashroomVanity',13.4,1.85,0,1.5,0.5,0.85,MARBLE); cyl(root,'WC',14.0,0.55,0,0.3,0.45,WHITE);
  // Part 8.5: balcony gardens are organic foliage, no green cylinders
  // Gaming mini (Bed3 east): sofa proxy WITH fix — armrests flush to base (no 12cm gap),
  // cushions widened (no 4cm seam), root shifted dx+0.25/dy+0.02 clearing doorway + south wall.
  const gx=5.55+GAMING_OFFSET_FIX.dx, gy=9.05+GAMING_OFFSET_FIX.dy;
  const gaming=new THREE.Group(); gaming.name='ITEM_32_GamingProxy'; gaming.userData={fix:GAMING_OFFSET_FIX,doorwayCleared:true};
  gaming.scale.setScalar(0.78); gaming.position.set(gx*0.22,0,-gy*0.22); root.add(gaming); // v5 zone scale, sofa clear of east/south walls
  box(gaming,'GamingRug',gx,gy+0.45,0.01,1.95,1.9,0.025,RUGM);
  box(gaming,'GamingSofaBase',gx,gy,0.05,1.62,0.92,0.42,CREAM);
  box(gaming,'GamingSofaBack',gx,gy-0.42,0.35,1.62,0.2,0.6,CREAM);
  box(gaming,'GamingCushionL',gx-0.375,gy+0.05,0.47,0.735,0.7,0.17,SEAT); // +0.015 widened
  box(gaming,'GamingCushionR',gx+0.375,gy+0.05,0.47,0.735,0.7,0.17,SEAT);
  box(gaming,'GamingArmrestL_flush',gx-0.83,gy,0.05,0.2,0.92,0.72,CREAM); // extends to base, top slopes in GLB
  box(gaming,'GamingArmrestR_flush',gx+0.83,gy,0.05,0.2,0.92,0.72,CREAM);
  box(gaming,'GamingTVWall',gx,gy+1.42,0,1.8,0.16,1,TV);
  box(gaming,'GamingConsole',gx,gy+1.12,0,1.85,0.42,0.42,WALNUT);
  box(gaming,'GamingConsoleTopNero',gx,gy+1.12,0.42,1.88,0.45,0.04,DARK);
  const gamingLedMat=new THREE.MeshStandardMaterial({color:0x2a1a44,emissive:0x8866ff,emissiveIntensity:.7,roughness:.4});
  box(gaming,'GamingLED',gx,gy+1.3,0.9,1.7,0.05,0.05,gamingLedMat);
  cyl(gaming,'GamingSideTable',gx+1.18,gy,0,0.2,0.56,DARK);
  // ---- Part 8.5 dressing / layout fixes (part85_* kept through GLB swaps) ----
  const p85=new THREE.Group();p85.name='part85_dressing';root.add(p85);
  // Puja niche honed marble inlay + brass border (empty puja above it)
  box(p85,'part85_puja_inlay',6.935,3.25,0.004,2.17,1.76,0.012,getMaterial('travertineFloor'));
  box(p85,'part85_puja_border',6.935,2.38,0.012,2.17,0.035,0.012,BRASS);
  box(p85,'part85_puja_border',6.935,4.05,0.012,2.17,0.035,0.012,BRASS);
  box(p85,'part85_puja_border',5.86,3.25,0.012,0.035,1.76,0.012,BRASS);
  box(p85,'part85_puja_border',8.01,3.25,0.012,0.035,1.76,0.012,BRASS);
  // Pantry bay divider (west strip) with doorway gap y2.15..3.05
  box(p85,'Wall',1.68,1.3,0,0.09,1.7,1,WALL);box(p85,'WallCap',1.68,1.3,1,0.11,1.72,0.035,CAP);
  box(p85,'Wall',1.68,3.57,0,0.09,1.05,1,WALL);box(p85,'WallCap',1.68,3.57,1,0.11,1.07,0.035,CAP);
  // South hob counter: full 0.60m-deep cabinet + stone top under slim hood
  box(p85,'part85_hob_cabinet',2.65,0.75,0,1.7,0.6,0.86,WALNUT);
  box(p85,'part85_hob_top',2.65,0.75,0.86,1.76,0.64,0.05,MARBLE);
  // PassageWest gallery: runner, floating console, framed art, vase
  box(p85,'part85_runner',1.8,5.5,0.006,1.15,2.35,0.018,RUGM);
  box(p85,'part85_passage_console',0.32,5.5,0.42,0.34,1.7,0.09,WALNUT);
  box(p85,'part85_art_frame',0.1,5.5,0.62,0.05,1.05,0.78,BRASS);
  box(p85,'part85_art_canvas',0.14,5.5,0.66,0.03,0.92,0.65,TAUPE);
  cyl(p85,'part85_vase',0.32,5.05,0.51,0.09,0.3,WHITE);
  // DrawingWest gallery bench (olive planter from foliageFactory at 6.15,6.35)
  box(p85,'part85_bench_seat',5.0,5.85,0.34,1.65,0.52,0.16,CREAM);
  box(p85,'part85_bench_base',5.0,5.85,0.06,1.45,0.4,0.28,WALNUT);
  box(p85,'part85_gallery_rug',5.15,5.5,0.006,2.5,1.7,0.018,RUGM);
  // Final polish DrawingWest gallery vestibule: console + art on south wall
  box(p85,'part85_dw_console',3.95,4.38,0.4,1.5,0.34,0.1,WALNUT); // clear of kitchen doorway bx4.8..5.7
  box(p85,'part85_dw_art_frame',3.95,4.17,0.58,1.1,0.05,0.52,BRASS);
  box(p85,'part85_dw_art_canvas',3.95,4.21,0.62,0.98,0.03,0.42,TAUPE);
  cyl(p85,'part85_dw_vase',3.45,4.38,0.5,0.08,0.28,WHITE);
  // Contact shadow ellipses (ground hero furniture until lightmaps land)
  const contact=(x:number,y:number,w:number,d:number)=>{
    const m=new THREE.Mesh(new THREE.CircleGeometry(0.5,36),
      new THREE.MeshBasicMaterial({color:0x1a120c,transparent:true,opacity:0.17,depthWrite:false}));
    m.name='part85_contact_shadow';m.rotation.x=-Math.PI/2;
    m.position.set(x,0.012,-y);m.scale.set(w,d,1);m.receiveShadow=false;p85.add(m);};
  contact(9.2,7.3,3.6,2.4);contact(12.6,7.6,2.4,3.2);contact(4.1,2.25,3.1,1.5);
  contact(16.9,8.9,2.6,3.0);contact(16.9,2.45,2.6,3.0);contact(3.1,8.85,3.0,2.6);
  // TV media wall rear: clean plaster face toward DrawingWest
  box(p85,'part85_tv_back',6.76,7.2,0,0.07,3.6,1.85,WALL);
  // Glass handrail caps (deck rail + sliding glass top edge)
  box(p85,'part85_glass_rail_cap',11.9,13.55,0.8,6.5,0.07,0.03,getMaterial('bronzeDark'));
  box(p85,'part85_glass_rail_cap',10.5,10.35,1.0,4.2,0.07,0.03,getMaterial('bronzeDark'));
  root.add(buildOrganicFoliage());
  // brass/glass/LED accents so metals+emissives read in hero view
  box(proxyLiving,'BrassTrim',9.25,7.05,0.44,1.5,0.06,0.04,BRASS);
  cutaway.push(box(root,'DeckGlassRail',11.9,13.55,0.05,6.5,0.05,0.75,GLASS));
  // Drawing <-> Deck north sliding glass (opening x8.4..12.6 @ y10.35): centre pair slides +-1.15
  fixedGlass('SlidingGlass_DeckFixedL',8.925,10.35,1.05,0.05);
  fixedGlass('SlidingGlass_DeckFixedR',12.075,10.35,1.05,0.05);
  slider('SlidingGlass_DeckL',9.975,10.35,1.05,0.05,'x',-1,1.15);
  slider('SlidingGlass_DeckR',11.025,10.35,1.05,0.05,'x',1,1.15);
  // Balcony sliders +-0.75 (Bed3 north, Master north/east, Junior east)
  slider('SlidingGlass_Bed3L',2.7,10.65,0.6,0.05,'x',-1,0.75);
  slider('SlidingGlass_Bed3R',3.3,10.65,0.6,0.05,'x',1,0.75);
  slider('SlidingGlass_MasterNL',16.15,10.7,0.7,0.05,'x',-1,0.75);
  slider('SlidingGlass_MasterNR',16.85,10.7,0.7,0.05,'x',1,0.75);
  slider('SlidingGlass_MasterEL',19.2,8.45,0.05,0.5,'z',1,0.75);
  slider('SlidingGlass_MasterER',19.2,8.95,0.05,0.5,'z',-1,0.75);
  slider('SlidingGlass_JuniorEL',19.2,2.05,0.05,0.5,'z',1,0.75);
  slider('SlidingGlass_JuniorER',19.2,2.55,0.05,0.5,'z',-1,0.75);
  box(proxyLiving,'LivingLED',7.25,7.4,0.95,0.06,3.2,0.05,LED);
  box(root,'KitchenLED',4.1,3.45,0.95,5.4,0.05,0.05,LED);
  box(root,'PoolLightStrip',11.9,11.45,0.1,3.4,0.06,0.08,getMaterial('poolLight'));
  void COGNAC; void SOIL;
  const foliage:THREE.Mesh[]=[];
  root.traverse(o=>{if(o instanceof THREE.Mesh&&(o.name==='Foliage'||o.name==='GardenFoliage'))foliage.push(o);});
  root.userData.part5={doorLeafL,doorLeafR,sliders,cutaway,foliage,gamingLedMat} as Part5Refs;
  mergeStatic(root);
  return root;
}
export const CELL_COUNT=CELLS.length;

/** Merge repeated static proxies by name+material to stay under draw-call budget. */
function mergeStatic(root:THREE.Group){
  const MERGE=new Set(['Wall','WallCap','AOSkirt','MasterChairProxy','MasterChairBack','PergolaSlat',
    'Planter','GardenPlanter','IslandStool','TeakBorder','CellFoundation','BasePlinth']);
  root.updateMatrixWorld(true);
  const groups=new Map<string,THREE.Mesh[]>();
  root.traverse(o=>{if(o instanceof THREE.Mesh&&MERGE.has(o.name)){
    const k=o.name;groups.set(k,[...(groups.get(k)??[]),o]);}});
  for(const[name,meshes]of groups){
    if(meshes.length<2)continue;
    const parent=meshes[0].parent??root;
    const invParent=new THREE.Matrix4().copy(parent.matrixWorld).invert();
    const geos=meshes.map(m=>{const g=m.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(invParent,m.matrixWorld));return g;});
    const merged=mergeGeometries(geos,false);if(!merged)continue;
    const mesh=new THREE.Mesh(merged,meshes[0].material);mesh.name=name+'_Merged';
    mesh.castShadow=meshes[0].castShadow;mesh.receiveShadow=true;parent.add(mesh);
    meshes.forEach(m=>m.removeFromParent());}}
