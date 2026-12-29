import * as THREE from 'three';
import type {Part5Refs} from '../scene/baseShell';
import {registerConceptClone} from '../materials/materialLibrary';
/** Part 5 + 8.5: wall-height cutaway 0.12m plan / 1.2m default / 2.6m full.
 *  Walls/caps/glass scale; tall GLB groups (wardrobes, door frame, TV/jaali)
 *  get crisp world-space clipping planes on cloned materials so nothing
 *  towers past the slice. Hero focal backs cap at 1.85m in cutaway. */
export const CUTAWAY_HEIGHTS=[1.2,2.6,0.12];
const easeInOut=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
type CapKind='hero'|'tall'|'door';
export class CutawayController{
  height=1.2; target=1.2; private from=1.2; private anim=1;
  onChange:((h:number)=>void)|null=null;
  private walls:THREE.Object3D|null; private caps:THREE.Object3D|null;
  private extras:THREE.Object3D[];
  private heroTall:THREE.Object3D[]=[];
  private hideInCutaway:THREE.Object3D[]=[];
  private planes:Record<CapKind,THREE.Plane>={
    hero:new THREE.Plane(new THREE.Vector3(0,-1,0),1.65),
    tall:new THREE.Plane(new THREE.Vector3(0,-1,0),1.32),
    door:new THREE.Plane(new THREE.Vector3(0,-1,0),1.32)};
  /** Tall hero feature panels: clipped to 1.85m focal cap in cutaway,
   *  full in 2.6m, hidden in Plan 0.12m. Furniture never scaled. */
  registerHeroTall(obj:THREE.Object3D){
    this.heroTall.push(obj);this.clipObject(obj,'hero');this.apply(this.height);}
  /** Part 8.5: wardrobes/closets/pergola clip to slice height +0.04. */
  registerTall(obj:THREE.Object3D){this.clipObject(obj,'tall');this.apply(this.height);}
  /** Foyer door leaves clip to 1.35m in cutaway so they don't tower. */
  registerDoor(obj:THREE.Object3D){this.clipObject(obj,'door');this.apply(this.height);}
  /** Floating pendants/rods: visible only at full wall height. */
  registerHideInCutaway(obj:THREE.Object3D){
    this.hideInCutaway.push(obj);this.apply(this.height);}
  private clipObject(obj:THREE.Object3D,kind:CapKind){
    obj.traverse(o=>{
      if(!(o instanceof THREE.Mesh))return;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      const cloned=mats.map(m=>{
        const c=(m as THREE.MeshStandardMaterial).clone();
        c.clippingPlanes=[this.planes[kind]];c.clipShadows=true;c.side=THREE.DoubleSide;
        registerConceptClone(m.name,c);return c;});
      o.material=Array.isArray(o.material)?cloned:cloned[0];});}
  constructor(root:THREE.Object3D){
    this.walls=root.getObjectByName('Wall_Merged')??root.getObjectByName('Wall')??null;
    this.caps=root.getObjectByName('WallCap_Merged')??root.getObjectByName('WallCap')??null;
    this.extras=(root.userData.part5 as Part5Refs)?.cutaway??[];
    this.apply(1.2);}
  cycle(){const i=CUTAWAY_HEIGHTS.indexOf(this.target);
    this.setHeight(CUTAWAY_HEIGHTS[(i+1)%CUTAWAY_HEIGHTS.length]);return this.target;}
  setHeight(h:number,instant=false){
    if(h===1)h=1.2; // legacy hash
    this.target=h;this.from=this.height;this.anim=instant?1:0;
    if(instant){this.height=h;this.apply(h);}
    this.onChange?.(h);}
  update(dt:number){
    if(this.anim>=1)return;
    this.anim=Math.min(1,this.anim+dt/0.65);
    this.height=this.from+(this.target-this.from)*easeInOut(this.anim);
    this.apply(this.height);}
  private apply(h:number){
    if(this.walls)this.walls.scale.y=h;
    if(this.caps){this.caps.scale.y=1;this.caps.position.y=h-1;}
    for(const o of this.extras)o.scale.y=h;
    for(const o of this.heroTall)o.visible=h>0.2;
    for(const o of this.hideInCutaway)o.visible=h>2;
    const full=h>2;
    // Final polish: plan 0.16 / cutaway tall+door 1.32, hero focal 1.65 / full off
    this.planes.hero.constant=full?99:h<0.2?0.16:1.65;
    this.planes.tall.constant=full?99:h<0.2?0.16:1.32;
    this.planes.door.constant=full?99:h<0.2?0.16:1.32;
  }
}
