import * as THREE from 'three';
import {getDoorCollisionBlocks,type Part5Refs} from '../scene/baseShell';
/** Part 5: animated foyer double door + sliding deck/balcony glass.
 * Wired to HUD OPEN/CLOSE via `showroom:doorsToggle` event; also matches future
 * GLB nodes named Door_Leaf_L / Door_Leaf_R / SlidingGlass_* if present. */
const easeOutCubic=(t:number)=>1-Math.pow(1-t,3);
export class DoorController{
  isOpen=false; pinned=false; private t=0; private from=0; private target=0; private anim=1;
  onChange:((open:boolean)=>void)|null=null;
  private refs:Part5Refs;
  private heroL:THREE.Object3D|null=null; private heroR:THREE.Object3D|null=null;
  /** Part 7: attach real GLB foyer door hinge pivots (swing with proxy state). */
  attachHeroFoyerDoor(leftPivot:THREE.Object3D,rightPivot:THREE.Object3D){
    this.heroL=leftPivot;this.heroR=rightPivot;this.apply(this.t);}
  get heroAttached(){return !!(this.heroL&&this.heroR);}
  constructor(root:THREE.Object3D){
    this.refs=root.userData.part5 as Part5Refs;
    addEventListener('showroom:doorsToggle',(e:Event)=>{
      const d=(e as CustomEvent).detail as {doorsOpen?:boolean}|undefined;
      this.pinned=true;this.setOpen(typeof d?.doorsOpen==='boolean'?d.doorsOpen:!this.isOpen);});
    this.apply(0);}
  setOpen(open:boolean,instant=false){
    if(open===this.isOpen&&!instant)return;
    this.isOpen=open;this.from=this.t;this.target=open?1:0;this.anim=instant?1:0;
    if(instant){this.t=this.target;this.apply(this.t);}
    this.onChange?.(open);}
  toggle(){this.setOpen(!this.isOpen);}
  collisionBlocks(){return getDoorCollisionBlocks(this.isOpen);}
  update(dt:number){
    if(this.anim>=1)return;
    this.anim=Math.min(1,this.anim+dt/0.65);
    this.t=this.from+(this.target-this.from)*easeOutCubic(this.anim);
    this.apply(this.t);}
  private apply(t:number){
    const ang=THREE.MathUtils.degToRad(82)*t;
    if(this.refs?.doorLeafL)this.refs.doorLeafL.rotation.y=ang;   // inward swing
    if(this.refs?.doorLeafR)this.refs.doorLeafR.rotation.y=-ang;
    if(this.heroL)this.heroL.rotation.y=ang;
    if(this.heroR)this.heroR.rotation.y=-ang;
    for(const s of this.refs?.sliders??[]){
      s.obj.position.copy(s.closed);
      if(s.axis==='x')s.obj.position.x+=s.dir*s.dist*t;
      else s.obj.position.z+=s.dir*s.dist*t;}}
  get progress(){return this.t;}
}
