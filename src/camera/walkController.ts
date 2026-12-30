import * as THREE from 'three';
import {blenderToWorld} from './worldCoords';
import {buildEdges,type Edge} from '../data/layout';
import {occupied} from './occupancy';
import type {CameraRig} from './cameraRig';
interface Seg{ax:number;az:number;bx:number;bz:number}
const toSeg=(e:Edge):Seg=>{const p=e.axis==='y'?blenderToWorld(e.a,e.coord):blenderToWorld(e.coord,e.a),
  q=e.axis==='y'?blenderToWorld(e.b,e.coord):blenderToWorld(e.coord,e.b);return{ax:p.x,az:p.z,bx:q.x,bz:q.z};};
/** First-person WASD + drag-look, circle-slide wall collision, mobile D-pad. */
export class WalkController{
  active=false; pos=new THREE.Vector3(-0.25,1.62,5.95);
  yaw=0; pitch=-0.08; // yaw 0 = facing north (-Z, into living)
  onExit:(()=>void)|null=null;
  private keys=new Set<string>(); private vel=new THREE.Vector2();
  private walls=buildEdges().map(toSeg); private dpad:HTMLElement|null=null;
  private doorBlocks:Seg[]=[];
  /** Part 5: closed foyer double door blocks exit; open lets player pass. */
  setDoorBlocks(blocks:Edge[]){this.doorBlocks=blocks.map(toSeg);}
  path:THREE.Vector3[]=[]; holdWalk=false;
  followPath(p:THREE.Vector3[]){this.path=p;}
  private dragging=false; private lastX=0; private lastY=0;
  constructor(private rig:CameraRig,private canvas:HTMLCanvasElement){
    addEventListener('keydown',e=>{if(!this.active||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();this.keys.add(k);if('wasd'.includes(k)||k.startsWith('arrow'))this.path=[];});
    addEventListener('blur',()=>this.keys.clear());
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
    const cam=this.rig.persp;cam.fov=innerWidth<innerHeight?72:62;cam.updateProjectionMatrix();this.path=[];
    if(fromCurrent&&Math.abs(cam.position.x)<10&&cam.position.z<7&&cam.position.z>-7){
      this.pos.set(cam.position.x,1.62,cam.position.z);
      const t=this.rig.controls.target;
      this.yaw=Math.atan2(-(t.x-this.pos.x),-(t.z-this.pos.z));}
    else{this.pos.set(-0.2,1.62,5.4);this.yaw=0;this.pitch=-0.06;}
    this.showDpad();this.apply();}
  exit(){
    if(!this.active)return;this.active=false;this.keys.clear();
    this.rig.setWalkActive(false);this.hideDpad();
    if(document.pointerLockElement)document.exitPointerLock();
    const cam=this.rig.persp;cam.fov=38;cam.updateProjectionMatrix();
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
    d.setAttribute('role','group');d.setAttribute('aria-label','Walk controls');d.innerHTML=['w','a','s','d'].concat(['hold']).map(k=>
      `<button data-k="${k}" aria-label="${({w:'Forward',a:'Step left',s:'Back',d:'Step right',hold:'Hold to walk'} as any)[k]}">${({w:'▲',a:'◀',s:'▼',d:'▶',hold:'Hold to walk'} as any)[k]}</button>`).join('');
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
      else{const want=Math.atan2(-dx,-dz),d=Math.atan2(Math.sin(want-this.yaw),Math.cos(want-this.yaw));this.yaw+=d*(1-Math.exp(-dt*6));pathWish=new THREE.Vector2(dx,dz).normalize().multiplyScalar(1.7);}}
    const fwd=(k.has('w')||k.has('arrowup')||this.holdWalk?1:0)-(k.has('s')||k.has('arrowdown')?1:0);
    const strafe=(k.has('d')||k.has('arrowright')?1:0)-(k.has('a')||k.has('arrowleft')?1:0);
    const speed=k.has('shift')?3.4:1.85;
    const f=this.forward(),r=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const wish=new THREE.Vector2(
      (f.x*fwd+r.x*strafe),(f.z*fwd+r.z*strafe));
    if(wish.lengthSq()>0)wish.normalize().multiplyScalar(speed);
    this.vel.lerp(pathWish??wish,1-Math.exp(-dt*10));
    // furniture stops you, sliding along whichever axis is free; if you start inside an item you can walk out
    const nx=this.pos.x+this.vel.x*dt,nz=this.pos.z+this.vel.y*dt,R2=.16,at=(x:number,z:number)=>occupied(x+10,6.9-z,R2);
    // a planned route is already furniture-clear, so corners never snag it
    if(this.path.length||at(this.pos.x,this.pos.z)||!at(nx,nz)){this.pos.x=nx;this.pos.z=nz;}
    else if(!at(nx,this.pos.z))this.pos.x=nx;else if(!at(this.pos.x,nz))this.pos.z=nz;
    this.collide();this.pos.y=1.62;this.apply();}
  private collide(){
    const R=this.path.length?.17:.24;
    for(let iter=0;iter<3;iter++)for(const s of [...this.walls,...this.doorBlocks]){
      const dx=s.bx-s.ax,dz=s.bz-s.az,len2=dx*dx+dz*dz||1e-6;
      let t=((this.pos.x-s.ax)*dx+(this.pos.z-s.az)*dz)/len2;
      t=THREE.MathUtils.clamp(t,0,1);
      const cx=s.ax+dx*t,cz=s.az+dz*t;
      let px=this.pos.x-cx,pz=this.pos.z-cz;
      const d2=px*px+pz*pz;
      if(d2<R*R&&d2>1e-9){const d=Math.sqrt(d2);
        this.pos.x=cx+px/d*R;this.pos.z=cz+pz/d*R;}}
    this.pos.x=THREE.MathUtils.clamp(this.pos.x,-9.9,9.9);
    this.pos.z=THREE.MathUtils.clamp(this.pos.z,-8.0,6.95);}
}
