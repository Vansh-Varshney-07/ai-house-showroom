import * as THREE from 'three';
import type {ShellRefs} from '../scene/baseShell';
import {registerConceptClone} from '../materials/materialLibrary';
import {requestShadows} from '../scene/shadows';
/** Wall-height slice: 1.2 m cutaway (default), 2.6 m full, 0.12 m plan. Walls scale; tall joinery is cut
 *  by clipping planes; anything hanging wholly above the slice is hidden instead of floating. */
export const CUTAWAY_HEIGHTS=[1.2,2.6,.12];
const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
type Kind='hero'|'tall';
const CUT:Record<Kind,number>={hero:1.62,tall:1.24};
export class CutawayController{
  height=1.2;target=1.2;private from=1.2;private anim=1;onChange:((h:number)=>void)|null=null;
  private refs:ShellRefs;private cap:THREE.Object3D;private above:THREE.Object3D[]=[];private extra:THREE.Object3D[]=[];
  private planes:Record<Kind,THREE.Plane>={hero:new THREE.Plane(new THREE.Vector3(0,-1,0),CUT.hero),tall:new THREE.Plane(new THREE.Vector3(0,-1,0),CUT.tall)};
  private clones=new Map<string,THREE.Material>();
  constructor(root:THREE.Object3D){this.refs=root.userData.shell;this.cap=root.userData.cap;this.apply(1.2);}
  registerHeroTall(o:THREE.Object3D){this.clip(o,'hero');}
  registerTall(o:THREE.Object3D){this.clip(o,'tall');}
  registerDoor(o:THREE.Object3D){this.clip(o,'tall');}
  registerHideInCutaway(o:THREE.Object3D){this.above.push(o);this.apply(this.height);}
  /** curtains scale with the walls */
  registerScaled(o:THREE.Object3D){this.extra.push(o);this.apply(this.height);}
  private clip(root:THREE.Object3D,kind:Kind){
    root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;
      const src=o.material as THREE.MeshStandardMaterial,key=kind+src.uuid;
      if(!this.clones.has(key)){const c=src.clone();c.onBeforeCompile=(sh,r)=>{src.onBeforeCompile(sh,r);
          // looking into a sliced board shows its back faces: paint them as a flat section cap
          if(!src.transparent)sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n if(!gl_FrontFacing)gl_FragColor=vec4(.085,.06,.042,1.);');};c.customProgramCacheKey=()=>src.customProgramCacheKey()+'|cap'+src.transparent;
        c.clippingPlanes=[this.planes[kind]];c.clipShadows=true;c.side=THREE.DoubleSide;registerConceptClone(src.name,c);this.clones.set(key,c);}
      o.material=this.clones.get(key)!;});
    this.apply(this.height);}
  cycle(){const i=CUTAWAY_HEIGHTS.indexOf(this.target);this.setHeight(CUTAWAY_HEIGHTS[(i+1)%3]);return this.target;}
  setHeight(h:number,instant=false){if(h===1)h=1.2; // legacy deep links
    this.target=h;this.from=this.height;this.anim=instant?1:0;if(instant){this.height=h;this.apply(h);}this.onChange?.(h);}
  setCeilings(on:boolean){this.refs.ceilings.visible=on;requestShadows();}
  update(dt:number){if(this.anim>=1)return;this.anim=Math.min(1,this.anim+dt/.65);
    this.height=this.from+(this.target-this.from)*ease(this.anim);this.apply(this.height);}
  private apply(h:number){
    for(const o of[...this.refs.scaled,...this.extra])o.scale.y=h;
    this.cap.position.y=h-1;this.cap.visible=h<2.5;
    for(const o of this.refs.hideInPlan)o.visible=h>.5;
    const full=h>2.2;for(const o of[...this.refs.fullOnly,...this.above])o.visible=full;
    const plan=h<.5;
    this.planes.hero.constant=full?99:plan?h+.04:CUT.hero;this.planes.tall.constant=full?99:plan?h+.04:CUT.tall;
    requestShadows();}
}
