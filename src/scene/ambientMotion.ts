import {getMaterial,tickPoolWater,emissiveBase} from '../materials/materialLibrary';
import type * as THREE from 'three';
import type {ShellRefs} from './baseShell';
import {tickFoliageWind} from './foliageFactory';
/** Ambient life: pool ripple and caustic pulse, foliage breeze, jaali and gaming glow shimmer.
 *  Shimmer multiplies the values owned by LightingRig, so moods and the lamp switch always win. */
export class AmbientMotion{
  reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  private time=0;private led:THREE.MeshStandardMaterial;
  constructor(root:THREE.Object3D){this.led=(root.userData.shell as ShellRefs).gamingLed;}
  update(dt:number){
    this.time+=dt;tickFoliageWind(this.time,this.reducedMotion);const t=this.time,on=this.reducedMotion?0:1;
    if(on)tickPoolWater(dt);
    getMaterial('poolLight').emissiveIntensity=emissiveBase.pool*(1+on*(Math.sin(t*2.1)*.14+Math.sin(t*3.7)*.06));
    getMaterial('jaaliBacklit').emissiveIntensity=emissiveBase.jaali*(1+on*Math.sin(t*1.8)*.05);
    this.led.emissiveIntensity=emissiveBase.led*.9*(1+on*Math.sin(t*2.6)*.15);}
}
