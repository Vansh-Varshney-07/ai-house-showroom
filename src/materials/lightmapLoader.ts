import * as THREE from 'three';
import type {Mood} from '../scene/lightingRig';
interface Entry{packId:string;lightMapUrl:string|null;aoMapUrl:string|null;
  intensityDay:number;intensityGolden:number;intensityNight:number;status:string}
const SKIP=/glass|water|mirror|led|door_leaf|slidingglass/i;
const AO:Record<Mood,number>={DAY:0.55,GOLDEN:0.65,NIGHT:0.72};
export class LightmapLoader{
  ready=0; private mats=new Map<THREE.Material,Entry>();
  constructor(private scene:THREE.Scene){}
  async load(mood:Mood){
    try{
      const r=await fetch('/lightmaps/manifest.json'); if(!r.ok)return;
      const {packs}=await r.json() as {packs:Entry[]};
      const loader=new THREE.TextureLoader();
      for(const e of packs){
        if(e.status!=='ready'||(!e.lightMapUrl&&!e.aoMapUrl))continue; // pending: zero fetches
        const tex=await loader.loadAsync((e.lightMapUrl??e.aoMapUrl)!);
        tex.flipY=false;tex.channel=1;
        tex.colorSpace=e.lightMapUrl?THREE.SRGBColorSpace:THREE.LinearSRGBColorSpace;
        let applied=0;
        this.scene.traverse(o=>{const m=o as THREE.Mesh;
          if(!m.isMesh||SKIP.test(m.name))return;
          if(!(m.geometry as THREE.BufferGeometry).attributes.uv1)return;
          const mats=Array.isArray(m.material)?m.material:[m.material];
          for(const mat of mats){const sm=mat as THREE.MeshStandardMaterial;
            if(!('lightMap' in sm))continue;
            if(e.lightMapUrl)sm.lightMap=tex; else sm.aoMap=tex;
            sm.needsUpdate=true;this.mats.set(sm,e);applied++;}});
        if(applied)this.ready++;
      }
      this.setMood(mood);
    }catch{/* graceful no-op */}
  }
  setMood(mood:Mood){
    for(const [mat,e] of this.mats){const sm=mat as THREE.MeshStandardMaterial;
      sm.lightMapIntensity=mood==='DAY'?e.intensityDay:mood==='NIGHT'?e.intensityNight:e.intensityGolden;
      sm.aoMapIntensity=AO[mood];}
  }
}
