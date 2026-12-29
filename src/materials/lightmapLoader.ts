import * as THREE from 'three';
import type {Mood} from '../scene/lightingRig';
interface Pass{url:string|null;status:string}
interface Entry{packId:string;lightMapUrl:string|null;aoMapUrl:string|null;
  daylight?:Pass;lamps?:Pass;
  intensityDay:number;intensityGolden:number;intensityNight:number;status:string}
const SKIP=/glass|water|mirror|led|door_leaf|slidingglass/i;
const AO:Record<Mood,number>={DAY:0.55,GOLDEN:0.65,NIGHT:0.72};
export class LightmapLoader{
  ready=0; lampsOn=true; sunFactor=1; private mats=new Map<THREE.Material,Entry>();
  constructor(private scene:THREE.Scene){}
  async load(mood:Mood){
    try{
      const r=await fetch('/lightmaps/manifest.json'); if(!r.ok)return;
      const {packs}=await r.json() as {packs:Entry[]};
      const loader=new THREE.TextureLoader();
      for(const e of packs){
        const dayUrl=e.daylight?.status==='ready'?e.daylight.url:e.lightMapUrl;
        const lampUrl=e.lamps?.status==='ready'?e.lamps.url:e.aoMapUrl;
        if(!dayUrl&&!lampUrl)continue; // pending: zero fetches, zero 404s
        const load=async(u:string)=>{const t=await loader.loadAsync(u);
          t.flipY=false;t.channel=1;t.colorSpace=THREE.SRGBColorSpace;return t;};
        const tex=dayUrl?await load(dayUrl):null;
        const lampTex=lampUrl?await load(lampUrl):null;
        let applied=0;
        this.scene.traverse(o=>{const m=o as THREE.Mesh;
          if(!m.isMesh||SKIP.test(m.name))return;
          if(!(m.geometry as THREE.BufferGeometry).attributes.uv1)return;
          const mats=Array.isArray(m.material)?m.material:[m.material];
          for(const mat of mats){const sm=mat as THREE.MeshStandardMaterial;
            if(!('lightMap' in sm))continue;
            if(tex)sm.lightMap=tex; if(lampTex)sm.aoMap=lampTex;
            sm.needsUpdate=true;this.mats.set(sm,e);applied++;}});
        if(applied)this.ready++;
      }
      this.setMood(mood);
    }catch{/* graceful no-op */}
  }
  setLamps(on:boolean,mood:Mood){this.lampsOn=on;this.setMood(mood);}
  setSunFactor(f:number,mood:Mood){this.sunFactor=f;this.setMood(mood);}
  setMood(mood:Mood){
    for(const [mat,e] of this.mats){const sm=mat as THREE.MeshStandardMaterial;
      const base=mood==='DAY'?e.intensityDay:mood==='NIGHT'?e.intensityNight:e.intensityGolden;
      sm.lightMapIntensity=base*this.sunFactor;
      sm.aoMapIntensity=this.lampsOn?AO[mood]:0;}
  }
}
