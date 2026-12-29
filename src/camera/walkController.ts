import * as THREE from 'three';
import {CELLS,blenderToWorld} from './worldCoords';
import type {CameraRig} from './cameraRig';
/** Doorway gaps punched in cell-edge walls: [axis, coord, from, to] Blender metres.
 * axis 'y' = horizontal wall at by=coord, gap bx from..to; 'x' = vertical wall. */
export const OPENINGS:[string,number,number,number][]=[
 ['y',0.45,9.2,10.45],            // foyer south double door
 ['y',4.1,8.8,10.9],              // foyer -> drawing
 ['y',4.1,6.9,7.9],               // drawing -> puja (only puja entry)
 ['x',5.85,1.0,2.0],              // kitchen -> utility (puja wall solid north of this)
 ['x',6.7,4.6,5.6],               // drawing -> drawing-west (beside puja, to kitchen entry)
 ['y',4.1,4.8,5.7],               // drawing-west -> kitchen (only kitchen entry, beside puja; puja wall solid)
 ['y',6.9,1.8,3.0],               // passage -> bed3
 ['x',3.6,5.0,6.0],               // passage -> drawing west gallery
 ['x',6.7,7.4,8.6],               // bed3 -> drawing
 ['y',10.35,8.4,12.6],            // drawing -> deck sliding glass
 ['x',14.4,7.7,8.9],              // drawing -> master
 ['x',14.4,4.9,6.0],              // drawing -> bath/wardrobe
 ['y',4.1,15.4,16.6],             // bath/wardrobe -> junior
 ['y',4.1,11.7,12.3],             // drawing -> dressing/passage south
 ['y',2.3,11.6,12.3],             // passage south -> dressing
 ['x',12.85,2.9,3.6],             // dressing -> wardrobe
 ['y',2.3,13.0,13.9],             // wardrobe -> washroom south side
 ['x',14.4,2.6,3.5],              // wardrobe/dressing -> junior
 ['y',10.65,2.4,3.6],             // bed3 -> garden balcony north
 ['y',10.7,15.8,17.2],            // master -> garden balcony
 ['x',19.2,8.2,9.2],              // master -> east balcony
 ['x',19.2,1.8,2.8],              // junior -> east balcony
 ['y',10.35,5.2,6.2],             // bed3/gaming -> deck side passage
];
interface Seg{ax:number;az:number;bx:number;bz:number}
function buildWalls():Seg[]{
  const seen=new Set<string>(),segs:Seg[]=[];
  const edge=(x0:number,y0:number,x1:number,y1:number)=>{
    const key=[x0,y0,x1,y1].map(v=>v.toFixed(2)).join(',');
    const rev=[x1,y1,x0,y0].map(v=>v.toFixed(2)).join(',');
    if(seen.has(key)||seen.has(rev))return;seen.add(key);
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
      const p=horiz?blenderToWorld(a,y0):blenderToWorld(x0,a);
      const q=horiz?blenderToWorld(b,y0):blenderToWorld(x0,b);
      segs.push({ax:p.x,az:p.z,bx:q.x,bz:q.z});}};
  for(const c of CELLS){edge(c.x0,c.y0,c.x1,c.y0);edge(c.x0,c.y1,c.x1,c.y1);
    edge(c.x0,c.y0,c.x0,c.y1);edge(c.x1,c.y0,c.x1,c.y1);}
  return segs;}
/** First-person WASD + drag-look, circle-slide wall collision, mobile D-pad. */
export class WalkController{
  active=false; pos=new THREE.Vector3(-0.25,1.62,5.95);
  yaw=0; pitch=-0.08; // yaw 0 = facing north (-Z, into living)
  onExit:(()=>void)|null=null;
  private keys=new Set<string>(); private vel=new THREE.Vector2();
  private walls=buildWalls(); private dpad:HTMLElement|null=null;
  private doorBlocks:Seg[]=[];
  /** Part 5: closed foyer double door blocks exit; open lets player pass. */
  setDoorBlocks(blocks:Seg[]){this.doorBlocks=blocks;}
  path:THREE.Vector3[]=[]; holdWalk=false;
  followPath(p:THREE.Vector3[]){this.path=p;}
  private dragging=false; private lastX=0; private lastY=0;
  constructor(private rig:CameraRig,private canvas:HTMLCanvasElement){
    addEventListener('keydown',e=>{if(this.active)this.keys.add(e.key.toLowerCase());});
    addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown',e=>{
      if(!this.active)return;this.dragging=true;this.lastX=e.clientX;this.lastY=e.clientY;});
    addEventListener('pointermove',e=>{
      if(!this.active||!this.dragging)return;
      this.yaw-=(e.clientX-this.lastX)*0.0032;
      this.pitch=THREE.MathUtils.clamp(this.pitch-(e.clientY-this.lastY)*0.0032,-0.96,0.96);
      this.lastX=e.clientX;this.lastY=e.clientY;});
    addEventListener('pointerup',()=>this.dragging=false);
    canvas.addEventListener('dblclick',()=>{
      if(this.active&&matchMedia('(pointer:fine)').matches)
        canvas.requestPointerLock?.();});
    document.addEventListener('mousemove',e=>{
      if(this.active&&document.pointerLockElement===canvas){
        this.yaw-=e.movementX*0.0022;
        this.pitch=THREE.MathUtils.clamp(this.pitch-e.movementY*0.0022,-0.96,0.96);}});}
  enter(fromCurrent=false){
    this.active=true;this.rig.setWalkActive(true);
    const cam=this.rig.persp;cam.fov=58;cam.updateProjectionMatrix();
    if(fromCurrent&&Math.abs(cam.position.x)<10&&cam.position.z<7&&cam.position.z>-7){
      this.pos.set(cam.position.x,1.62,cam.position.z);
      const t=this.rig.controls.target;
      this.yaw=Math.atan2(-(t.x-this.pos.x),-(t.z-this.pos.z));}
    else{this.pos.set(-0.25,1.62,5.95);this.yaw=0;this.pitch=-0.16;}
    this.showDpad();this.apply();}
  exit(){
    if(!this.active)return;this.active=false;this.keys.clear();
    this.rig.setWalkActive(false);this.hideDpad();
    if(document.pointerLockElement)document.exitPointerLock();
    const cam=this.rig.persp;cam.fov=35;cam.updateProjectionMatrix();
    const f=this.forward();
    this.rig.controls.target.copy(this.pos).addScaledVector(f,4).setY(0.6);
    cam.position.copy(this.pos).addScaledVector(f,-4.5).add(new THREE.Vector3(0,3.4,0));
    this.rig.controls.update();this.onExit?.();}
  private forward(){return new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));}
  private apply(){
    const cam=this.rig.persp;cam.position.copy(this.pos);
    cam.quaternion.setFromEuler(new THREE.Euler(this.pitch,this.yaw,0,'YXZ'));}
  private showDpad(){
    if(this.dpad||!(innerWidth<768||matchMedia('(pointer:coarse)').matches))return;
    const d=document.createElement('div');d.id='dpad';d.className='card';
    d.innerHTML=['w','a','s','d'].concat(['hold']).map(k=>
      `<button data-k="${k}">${({w:'▲',a:'◀',s:'▼',d:'▶',hold:'Hold to walk'} as any)[k]}</button>`).join('');
    document.body.append(d);this.dpad=d;
    d.querySelectorAll<HTMLElement>('button').forEach(b=>{
      const k=b.dataset.k!;
      b.addEventListener('pointerdown',e=>{e.preventDefault();if(k==='hold')this.holdWalk=true;else this.keys.add(k);});
      ['pointerup','pointerleave','pointercancel'].forEach(ev=>
        b.addEventListener(ev,()=>{this.keys.delete(k);if(k==='hold')this.holdWalk=false;}));});}
  private hideDpad(){this.dpad?.remove();this.dpad=null;}
  update(dt:number){
    if(!this.active)return;
    dt=Math.min(dt,0.05);
    const k=this.keys;
    let pathWish:THREE.Vector2|null=null;
    if(this.path.length){const t=this.path[0];const dx=t.x-this.pos.x,dz=t.z-this.pos.z;
      if(Math.hypot(dx,dz)<0.18)this.path.shift();
      else{this.yaw=Math.atan2(-dx,-dz);pathWish=new THREE.Vector2(dx,dz).normalize().multiplyScalar(1.7);}}
    const fwd=(k.has('w')||k.has('arrowup')||this.holdWalk?1:0)-(k.has('s')||k.has('arrowdown')?1:0);
    const strafe=(k.has('d')||k.has('arrowright')?1:0)-(k.has('a')||k.has('arrowleft')?1:0);
    const speed=k.has('shift')?3.4:1.85;
    const f=this.forward(),r=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const wish=new THREE.Vector2(
      (f.x*fwd+r.x*strafe),(f.z*fwd+r.z*strafe));
    if(wish.lengthSq()>0)wish.normalize().multiplyScalar(speed);
    this.vel.lerp(pathWish??wish,1-Math.exp(-dt*10));
    this.pos.x+=this.vel.x*dt;this.pos.z+=this.vel.y*dt;
    this.collide();this.pos.y=1.62;this.apply();}
  private collide(){
    const R=0.28;
    for(let iter=0;iter<2;iter++)for(const s of [...this.walls,...this.doorBlocks]){
      const dx=s.bx-s.ax,dz=s.bz-s.az,len2=dx*dx+dz*dz||1e-6;
      let t=((this.pos.x-s.ax)*dx+(this.pos.z-s.az)*dz)/len2;
      t=THREE.MathUtils.clamp(t,0,1);
      const cx=s.ax+dx*t,cz=s.az+dz*t;
      let px=this.pos.x-cx,pz=this.pos.z-cz;
      const d2=px*px+pz*pz;
      if(d2<R*R&&d2>1e-9){const d=Math.sqrt(d2);
        this.pos.x=cx+px/d*R;this.pos.z=cz+pz/d*R;}}
    this.pos.x=THREE.MathUtils.clamp(this.pos.x,-10.2,10.2);
    this.pos.z=THREE.MathUtils.clamp(this.pos.z,-7.05,7.1);}
}
