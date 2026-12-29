import * as THREE from 'three';
import {getMaterial,tickPoolWater} from '../materials/materialLibrary';
import type {Part5Refs} from './baseShell';
import type {Mood} from './lightingRig';
import {tickFoliageWind} from './foliageFactory';
/** Part 5 ambient life: pool ripple scroll + caustic pulse, foliage breeze,
 * jaali/RGB shimmer at night. Honours prefers-reduced-motion. */
export class AmbientMotion{
  reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  private time=0; private foliage:{m:THREE.Mesh;phase:number}[]=[];
  private gamingLed:THREE.MeshStandardMaterial|null;
  constructor(root:THREE.Object3D,private getMood:()=>Mood){
    const refs=root.userData.part5 as Part5Refs;
    this.foliage=(refs?.foliage??[]).map((m,i)=>({m,phase:i*1.37}));
    this.gamingLed=refs?.gamingLedMat??null;}
  update(dt:number){
    this.time+=dt;tickFoliageWind(this.time,this.reducedMotion);
    if(!this.reducedMotion)tickPoolWater(dt); // dual-scroll normal ripples
    const mood=this.getMood(),night=mood==='NIGHT';
    // underwater caustic pulse around mood base
    const poolBase=mood==='DAY'?.15:mood==='GOLDEN'?.9:2.2;
    const pulse=this.reducedMotion?0:Math.sin(this.time*2.1)*.14+Math.sin(this.time*3.7)*.06;
    (getMaterial('poolLight') as THREE.MeshStandardMaterial).emissiveIntensity=poolBase*(1+pulse);
    const water=getMaterial('poolWater') as THREE.MeshPhysicalMaterial;
    if(water.normalScale){const s=.28+(this.reducedMotion?0:Math.sin(this.time*1.4)*.035);
      water.normalScale.set(s,s);}
    // gentle breeze sway on balcony/deck foliage proxies
    if(!this.reducedMotion)for(const{f,phase}of this.foliage.map(x=>({f:x.m,phase:x.phase}))){
      f.rotation.z=Math.sin(this.time*.9+phase)*.022;
      f.rotation.x=Math.cos(this.time*.7+phase)*.016;}
    // warm jaali shimmer + RGB gaming glow, strongest at night
    const jaaliBase=mood==='DAY'?.25:mood==='GOLDEN'?.75:1.55;
    (getMaterial('jaaliBacklit') as THREE.MeshStandardMaterial).emissiveIntensity=
      jaaliBase*(1+(this.reducedMotion?0:Math.sin(this.time*1.8)*.05));
    if(this.gamingLed)this.gamingLed.emissiveIntensity=
      (night?1.6:mood==='GOLDEN'?.7:.3)*(1+(this.reducedMotion?0:Math.sin(this.time*2.6)*.18));}
}
