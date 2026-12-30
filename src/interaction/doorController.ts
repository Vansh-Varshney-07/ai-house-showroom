import * as THREE from 'three';
import {DOORS,doorSegments} from '../data/layout';
import type {ShellRefs} from '../scene/baseShell';
import {requestShadows} from '../scene/shadows';
/** Every door animates on its own: the foyer pair swings, the glazing slides. */
const ease=(t:number)=>1-Math.pow(1-t,3);
interface State{open:boolean;t:number;from:number;anim:number}
export class DoorController{
  pinned=false;onChange:((allOpen:boolean)=>void)|null=null;
  private s:Record<string,State>={};private refs:ShellRefs;private heroL:THREE.Object3D|null=null;private heroR:THREE.Object3D|null=null;
  constructor(root:THREE.Object3D){
    this.refs=root.userData.shell as ShellRefs;for(const d of DOORS)this.s[d.id]={open:false,t:0,from:0,anim:1};}
  /** hinge pivots of the real fluted-walnut door, attached once the foyer model has loaded */
  attachHeroFoyerDoor(l:THREE.Object3D,r:THREE.Object3D){this.heroL=l;this.heroR=r;this.apply('foyer');}
  get heroAttached(){return!!(this.heroL&&this.heroR);}
  get isOpen(){return DOORS.every(d=>this.s[d.id].open);}
  isDoorOpen(id:string){return this.s[id].open;}
  setDoor(id:string,open:boolean,instant=false){
    const s=this.s[id];if(!s||(s.open===open&&!instant))return;
    s.open=open;s.from=s.t;s.anim=instant?1:0;if(instant){s.t=open?1:0;this.apply(id);}this.onChange?.(this.isOpen);}
  setOpen(open:boolean,instant=false){DOORS.forEach(d=>this.setDoor(d.id,open,instant));}
  toggle(){this.setOpen(!this.isOpen);}
  toggleDoor(id:string){this.setDoor(id,!this.s[id].open);}
  snapshot(){return Object.fromEntries(DOORS.map(d=>[d.id,this.s[d.id].open]));}
  restore(snap:Record<string,boolean>){Object.entries(snap).forEach(([k,v])=>this.setDoor(k,v));}
  collisionBlocks(){return doorSegments(id=>this.s[id].open);}
  /** walk mode: doors open within 1.3 m and close again beyond 2.2 m */
  proximity(bx:number,by:number){if(this.pinned)return;
    for(const d of DOORS){const r=Math.hypot(bx-d.x,by-d.y);if(r<1.3)this.setDoor(d.id,true);else if(r>2.2)this.setDoor(d.id,false);}}
  /** clickable nodes per door */
  *leaves():Iterable<[string,THREE.Object3D]>{
    if(this.heroAttached){yield['foyer',this.heroL!];yield['foyer',this.heroR!];}else{yield['foyer',this.refs.doorLeafL];yield['foyer',this.refs.doorLeafR];}
    for(const p of this.refs.panes)yield[p.door,p.mesh];}
  update(dt:number){for(const d of DOORS){const s=this.s[d.id];if(s.anim>=1)continue;
    s.anim=Math.min(1,s.anim+dt/(d.type==='hinge'?.8:.95));s.t=s.from+((s.open?1:0)-s.from)*ease(s.anim);this.apply(d.id);}}
  get progress(){return this.s.foyer.t;}
  private apply(id:string){const t=this.s[id].t;requestShadows();
    if(id==='foyer'){const a=THREE.MathUtils.degToRad(82)*t; // both leaves swing into the foyer
      for(const o of[this.refs.doorLeafL,this.heroL])if(o)o.rotation.y=a;
      for(const o of[this.refs.doorLeafR,this.heroR])if(o)o.rotation.y=-a;return;}
    for(const p of this.refs.panes)if(p.door===id){p.mesh.position.copy(p.home);
      if(p.axis==='y')p.mesh.position.x+=p.shift*t;else p.mesh.position.z-=p.shift*t;}}
}
