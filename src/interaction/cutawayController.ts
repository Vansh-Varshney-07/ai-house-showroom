import * as THREE from 'three';
import type {Part5Refs} from '../scene/baseShell';
/** Part 5: wall-height cutaway 0.12m plan / 1.0m default / 2.6m full.
 * Scales merged walls + caps + door/glass groups; floors/furniture stay grounded. */
export const CUTAWAY_HEIGHTS=[1.0,2.6,0.12];
const easeInOut=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export class CutawayController{
  height=1.0; target=1.0; private from=1.0; private anim=1;
  onChange:((h:number)=>void)|null=null;
  private walls:THREE.Object3D|null; private caps:THREE.Object3D|null;
  private extras:THREE.Object3D[];
  private heroTall:THREE.Object3D[]=[];
  /** Part 7: tall hero feature panels (TV wall/jaali/door frame/mirror).
   *  Full height in Cutaway 1.0m + Full 2.6m (focal walls, unobstructed from SE);
   *  hidden in Plan 0.12m so floor footprint reads like CAD. Furniture never scaled. */
  registerHeroTall(obj:THREE.Object3D){this.heroTall.push(obj);this.apply(this.height);}
  constructor(root:THREE.Object3D){
    this.walls=root.getObjectByName('Wall_Merged')??root.getObjectByName('Wall')??null;
    this.caps=root.getObjectByName('WallCap_Merged')??root.getObjectByName('WallCap')??null;
    this.extras=(root.userData.part5 as Part5Refs)?.cutaway??[];
    this.apply(1.0);}
  cycle(){const i=CUTAWAY_HEIGHTS.indexOf(this.target);
    this.setHeight(CUTAWAY_HEIGHTS[(i+1)%CUTAWAY_HEIGHTS.length]);return this.target;}
  setHeight(h:number,instant=false){
    this.target=h;this.from=this.height;this.anim=instant?1:0;
    if(instant){this.height=h;this.apply(h);}
    this.onChange?.(h);}
  update(dt:number){
    if(this.anim>=1)return;
    this.anim=Math.min(1,this.anim+dt/0.65);
    this.height=this.from+(this.target-this.from)*easeInOut(this.anim);
    this.apply(this.height);}
  private apply(h:number){
    if(this.walls)this.walls.scale.y=h;                 // geometry y 0..1, base grounded
    if(this.caps){this.caps.scale.y=1;this.caps.position.y=h-1;} // cap geometry at y~1
    for(const o of this.extras)o.scale.y=h;             // door leaves, sliders, glass rail
    for(const o of this.heroTall)o.visible=h>0.2;       // Part 7 plan-mode hide
  }
}
