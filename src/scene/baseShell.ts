import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {APARTMENT_OFFSET} from '../engine/coords';
import {getMaterial} from '../materials/materialLibrary';
import {makeFloor} from '../materials/floorMaterials';
import {boxUv} from '../assets/zoneSwap';
import {markFurniture} from '../camera/occupancy';
import {CELLS,OPENINGS,PANES,buildEdges} from '../data/layout';
import {buildOrganicFoliage} from './foliageFactory';
/** Apartment shell: floors, walls, glass rails, sliding glazing, ceilings, dressing and loading proxies.
 *  Local coordinates are plan metres: x = plan x, z = -plan y, y = height. Walls are 1 m tall and scaled. */
const M=getMaterial;
export interface SlidePane{mesh:THREE.Object3D;door:string;axis:'x'|'y';shift:number;home:THREE.Vector3}
export interface ShellRefs{doorLeafL:THREE.Group;doorLeafR:THREE.Group;panes:SlidePane[];
  scaled:THREE.Object3D[];hideInPlan:THREE.Object3D[];fullOnly:THREE.Object3D[];ceilings:THREE.Object3D;gamingLed:THREE.MeshStandardMaterial}
function geoBox(x:number,y:number,z:number,w:number,d:number,h:number){
  const g=new THREE.BoxGeometry(w,h,d);g.translate(x,z+h/2,-y);g.setAttribute('uv',new THREE.BufferAttribute(boxUv(g),2));return g;}
/** box: plan centre x,y, base z, size along x / y / height */
function box(p:THREE.Object3D,name:string,x:number,y:number,z:number,w:number,d:number,h:number,m:THREE.Material){
  const o=new THREE.Mesh(geoBox(x,y,z,w,d,h),m);o.name=name;o.castShadow=o.receiveShadow=true;p.add(o);return o;}
function cyl(p:THREE.Object3D,name:string,x:number,y:number,z:number,r:number,h:number,m:THREE.Material,sx=1,sz=1,r2=r){
  const g=new THREE.CylinderGeometry(r2,r,h,36);g.scale(sx,1,sz);g.translate(x,z+h/2,-y);
  const o=new THREE.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;p.add(o);return o;}
function merged(p:THREE.Object3D,name:string,geos:THREE.BufferGeometry[],m:THREE.Material,cast=true){
  const o=new THREE.Mesh(mergeGeometries(geos,false)!,m);o.name=name;o.castShadow=cast;o.receiveShadow=true;p.add(o);return o;}
export function buildBaseShell(){
  const root=new THREE.Group();root.name='apartmentRoot';root.position.copy(APARTMENT_OFFSET);
  const scaled:THREE.Object3D[]=[],hideInPlan:THREE.Object3D[]=[],fullOnly:THREE.Object3D[]=[];
  // --- slabs and floors ---
  const slab:THREE.BufferGeometry[]=[],ceil:THREE.BufferGeometry[]=[];
  for(const c of CELLS){
    const g=new THREE.Group();g.name=c.id;g.userData.cellId=c.id;root.add(g);g.add(makeFloor(c.id,c.x0,c.y0,c.x1,c.y1));
    slab.push(geoBox((c.x0+c.x1)/2,(c.y0+c.y1)/2,-.24,c.x1-c.x0+.1,c.y1-c.y0+.1,.24));
    if(!c.outdoor)ceil.push(geoBox((c.x0+c.x1)/2,(c.y0+c.y1)/2,2.6,c.x1-c.x0,c.y1-c.y0,.06));}
  merged(root,'CellFoundation',slab,new THREE.MeshStandardMaterial({color:0x4a4038,roughness:.75}),false).position.y=-.004;
  const ceilings=merged(root,'Ceiling',ceil,M('ceilingPaint'));ceilings.visible=false;
  // --- walls and rails, straight from the shared floor plan ---
  const walls:THREE.BufferGeometry[]=[],caps:THREE.BufferGeometry[]=[],glass:THREE.BufferGeometry[]=[],bronze:THREE.BufferGeometry[]=[];
  const T=.1,along=(axis:string,coord:number,a:number,b:number,z:number,t:number,h:number)=>
    axis==='y'?geoBox((a+b)/2,coord,z,b-a,t,h):geoBox(coord,(a+b)/2,z,t,b-a,h);
  for(const e of buildEdges()){
    if(e.kind==='wall'){walls.push(along(e.axis,e.coord,e.a-T/2,e.b+T/2,0,T,1));caps.push(along(e.axis,e.coord,e.a-T/2-.01,e.b+T/2+.01,1,T+.02,.03));}
    if(e.kind==='rail'){
      glass.push(along(e.axis,e.coord,e.a+.03,e.b-.03,.06,.014,.86));
      bronze.push(along(e.axis,e.coord,e.a,e.b,.93,.055,.035),along(e.axis,e.coord,e.a,e.b,0,.07,.06));
      const n=Math.max(1,Math.round((e.b-e.a)/1.5));
      for(let i=0;i<=n;i++){const at=e.a+(e.b-e.a)*i/n;bronze.push(along(e.axis,e.coord,at-.018,at+.018,.05,.04,.89));}}}
  const wall=merged(root,'Wall_Merged',walls,M('wallPlaster')),cap=merged(root,'WallCap_Merged',caps,M('wallCap'));
  const railGlass=merged(root,'Rail_Glass',glass,M('archGlass'),false),railMetal=merged(root,'Rail_Bronze',bronze,M('bronzeDark'));
  hideInPlan.push(railGlass,railMetal);
  // door heads, only when walls are at full height
  const heads=OPENINGS.filter(o=>o[4]!=='open').map(([axis,coord,a,b,k])=>along(axis,coord,a,b,k==='glass'?2.42:2.12,T,2.6-(k==='glass'?2.42:2.12)));
  fullOnly.push(merged(root,'Lintel_Merged',heads,M('wallPlaster')));
  // door reveals so plain openings read as finished doorways
  const jambs:THREE.BufferGeometry[]=[];
  for(const[axis,coord,a,b,k]of OPENINGS)if(k==='door')for(const at of[a,b])jambs.push(along(axis,coord,at-.022,at+.022,0,T+.05,1));
  scaled.push(merged(root,'Jamb_Merged',jambs,M('walnutDark')));
  // --- sliding glass ---
  const panes:SlidePane[]=[];
  for(const p of PANES){
    const g=new THREE.Group();g.name='SlidingGlass_'+p.door;const off=p.slide?.03:-.03,c=p.coord+off;
    const pane=new THREE.Mesh(along(p.axis,c,p.a+.02,p.b-.02,.02,.016,.96),M('archGlass'));pane.name='SlidingGlass_'+p.door;pane.castShadow=false;
    const f=merged(g,'SlidingGlass_'+p.door+'_frame',[along(p.axis,c,p.a,p.a+.035,0,.04,1),along(p.axis,c,p.b-.035,p.b,0,.04,1),
      along(p.axis,c,p.a,p.b,0,.04,.025),along(p.axis,c,p.a,p.b,.975,.04,.025)],M('bronzeDark'));
    g.add(pane,f);root.add(g);scaled.push(g);
    if(p.slide)panes.push({mesh:g,door:p.door,axis:p.axis,shift:p.slide,home:g.position.clone()});}
  // --- loading proxies: simple masses, removed pack by pack as the models arrive ---
  const proxy=(id:string)=>{const g=new THREE.Group();g.name='proxy_'+id;root.add(g);return g;};
  const CREAM=M('boucleIvory'),WALNUT=M('walnutDark'),MARBLE=M('marbleWhite'),WHITE=M('whiteCeramic');
  const living=proxy('living_dining');
  box(living,'p',6.95,7.2,0,.2,3.4,1.2,M('marbleNero'));box(living,'p',9.3,7.9,.08,3.1,.9,.6,CREAM);cyl(living,'p',9,6.9,.05,.55,.35,MARBLE,1.3,.8);
  cyl(living,'p',13.1,7.4,.64,.55,.05,MARBLE,1,2);cyl(living,'p',13.1,7.4,0,.25,.64,WALNUT,1,2);
  const foyer=proxy('foyer'),doorLeafL=new THREE.Group(),doorLeafR=new THREE.Group();
  doorLeafL.position.set(8.93,0,-.45);doorLeafR.position.set(10.72,0,-.45);foyer.add(doorLeafL,doorLeafR);
  box(doorLeafL,'Door_Leaf_L',.447,0,0,.875,.07,1.3,WALNUT);box(doorLeafR,'Door_Leaf_R',-.447,0,0,.875,.07,1.3,WALNUT);
  box(foyer,'p',8.55,1.5,.6,.38,1.4,.25,MARBLE);
  box(proxy('puja'),'p',7.9,3.4,0,.45,.9,1.2,WALNUT);
  const kitchen=proxy('kitchen-pantry');box(kitchen,'p',3.5,2.3,0,1.7,.65,.6,MARBLE);box(kitchen,'p',3.1,3.7,0,2.5,.4,.6,WALNUT);box(kitchen,'p',.45,3,0,.6,1.4,1.2,WALNUT);
  const deck=proxy('deck-pool');box(deck,'p',12.2,13.74,0,3.9,2.24,.45,M('travertineCoping'));box(deck,'p',12.2,13.74,.45,3.5,1.85,.02,M('poolWater'));
  const bed=(id:string,x:number,y:number,w:number,d:number)=>{const g=proxy(id);box(g,'p',x,y,.05,w,d,.38,WHITE);};
  bed('bed1-upper',18.3,9,1.6,1.5);bed('bed2-lower',16.85,3.1,1.4,1.5);bed('bed3-gaming',3,8.2,1.3,1.1);
  const baths=proxy('rooms-123');box(baths,'p',11.6,3.2,0,.45,1.1,.7,WALNUT);box(baths,'p',14.1,3.2,0,.45,1.6,1.2,WALNUT);
  // --- permanent dressing ---
  const d=new THREE.Group();d.name='part85_dressing';root.add(d);
  const put=(o:THREE.Mesh)=>{markFurniture(o.name,o.geometry);return o;};
  // empty puja niche: honed stone inlay with a brass hairline
  box(d,'puja_inlay_floor',7.02,3.2,.003,2.16,1.62,.008,M('travertineFloor'));
  merged(d,'puja_border_floor',[geoBox(7.02,2.42,.006,2.16,.025,.01),geoBox(7.02,3.98,.006,2.16,.025,.01),geoBox(5.95,3.2,.006,.025,1.56,.01),geoBox(8.09,3.2,.006,.025,1.56,.01)],M('brassBrushed'));
  // south hob counter under the slim hood
  put(box(d,'hob_cabinet',2.78,.76,0,1.76,.56,.58,WALNUT));put(box(d,'hob_top',2.78,.77,.58,1.8,.6,.035,MARBLE));
  // west gallery passage
  box(d,'passage_runner_rug',1.75,5.5,.004,1.15,2.3,.014,M('wovenRug'));
  put(box(d,'passage_console',.25,5.5,.4,.34,1.6,.08,WALNUT));put(cyl(d,'passage_vase',.25,5.05,.48,.07,.28,WHITE,1,1,.05));
  // drawing gallery: bench on the north wall, console beside the kitchen door
  box(d,'gallery_rug',5.15,5.45,.004,2.3,1.5,.014,M('wovenRug'));
  put(box(d,'bench_seat',4.9,6.55,.3,1.7,.46,.14,CREAM));put(box(d,'bench_base',4.9,6.55,0,1.5,.36,.3,WALNUT));
  put(box(d,'gallery_console',4.2,4.33,.4,1,.3,.08,WALNUT));put(cyl(d,'gallery_vase',3.95,4.33,.48,.07,.26,WHITE,1,1,.045));
  // framed art hangs above the slice line, so it belongs to the full-height view only
  const art=new THREE.Group();art.name='Wall_Art';d.add(art);fullOnly.push(art);
  for(const[x,y,w,l]of[[.07,5.5,.04,1.1],[4.2,4.17,.9,.04],[4.9,6.83,1.3,.04]])
    {box(art,'art_frame',x,y,1.25,w,l,.72,M('brassBrushed'));box(art,'art_canvas',x+(w<.1?.012:0),y+(l<.1&&y<5?.012:l<.1?-.012:0),1.28,Math.max(w-.06,.03),Math.max(l-.06,.03),.66,M('boucleTaupe'));}
  // plastered back of the TV wall, seen from the west rooms
  box(d,'tv_back',6.755,7.2,0,.035,3.8,1.6,M('wallPlaster'));
  // outdoor seating on the bedroom decks
  const seat=(x:number,y:number)=>{put(cyl(d,'deck_chair',x,y,.1,.34,.3,CREAM,1,1,.36));put(cyl(d,'deck_chair_plinth',x,y,0,.26,.1,WALNUT));
    const g=new THREE.TorusGeometry(.33,.075,10,28,Math.PI*1.15);g.rotateX(Math.PI/2);g.rotateY(y>12?-.25:Math.PI-.25);g.translate(x,.5,-y);
    const o=new THREE.Mesh(g,CREAM);o.name='deck_chair_back';o.castShadow=o.receiveShadow=true;d.add(o);};
  const table=(x:number,y:number)=>{put(cyl(d,'deck_table',x,y,.46,.38,.035,MARBLE));put(cyl(d,'deck_table_stem',x,y,0,.06,.46,M('bronzeDark')));cyl(d,'deck_table_foot',x,y,0,.2,.03,M('bronzeDark'));};
  table(17.95,12.15);seat(17.95,12.85);seat(17.95,11.45);table(2.1,12.1);seat(2.1,12.8);seat(2.1,11.4);
  // soft grounding under the large pieces
  const shade=new THREE.MeshBasicMaterial({map:softDisc(),transparent:true,opacity:.5,depthWrite:false});
  for(const[x,y,w,l]of[[9.4,7.1,4.2,3.2],[13.1,7.4,2.6,3.4],[3.5,2.3,2.3,1.3],[18.4,9,2.2,2.1],[16.85,3.1,1.9,2],[3,8.2,1.9,1.6]]){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),shade);m.name='contact_shadow';m.rotation.x=-Math.PI/2;m.position.set(x,.006,-y);m.renderOrder=1;d.add(m);}
  // LED cove above the gaming screen
  const gamingLed=new THREE.MeshStandardMaterial({color:0x2a1a44,emissive:0x8866ff,emissiveIntensity:.5,roughness:.4});
  box(d,'gaming_led',5.7,10.42,1.18,1.3,.02,.02,gamingLed);
  root.add(buildOrganicFoliage());
  root.userData.shell={doorLeafL,doorLeafR,panes,scaled:[wall,...scaled],hideInPlan,fullOnly,ceilings,gamingLed} satisfies ShellRefs;
  root.userData.cap=cap;
  return root;}
function softDisc(){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d')!,g=x.createRadialGradient(64,64,10,64,64,64);
  g.addColorStop(0,'rgba(24,16,10,.75)');g.addColorStop(.6,'rgba(24,16,10,.4)');g.addColorStop(1,'rgba(24,16,10,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
