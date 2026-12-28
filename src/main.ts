import './ui/hud.css';
import {createScene} from './scene/createScene';
import {buildBaseShell} from './scene/baseShell';
import {createHud} from './ui/hud';
import {createLoadingScreen,setLoadingProgress,hideLoadingScreen} from './ui/loadingScreen';
import {getStats,loadZone} from './engine/assetLoader';
import {tickPoolWater} from './materials/materialLibrary';
import {textureCacheSize} from './materials/proceduralTextures';
import type {Mood} from './scene/lightingRig';
import * as THREE from 'three';

createLoadingScreen();setLoadingProgress(30,'Building cutaway…');
const app=document.getElementById('app')!;
const {renderer,scene,camera,controls,lighting,postFX}=createScene(app);
const apartmentRoot=buildBaseShell();scene.add(apartmentRoot);
// camera presets (basic Part3 wiring; tour animation = later parts)
const PRESET_VIEWS:Record<string,{pos:[number,number,number];tgt:[number,number,number]}>={
  'Top-Down 2D Plan':{pos:[0,34,0.01],tgt:[0,0,0]},
  'Isometric Cutaway':{pos:[-6.8,17,26],tgt:[0.8,0,-0.6]},
  'Foyer Entrance':{pos:[-0.2,4,13],tgt:[-0.2,0.4,4]},
  'Puja Room':{pos:[-2.2,4,11],tgt:[-2.2,0.4,4.4]},
  'Grand Living & Dining':{pos:[0.5,9,12],tgt:[0.5,0,-0.6]},
  'Deck & Pool':{pos:[0.5,8,4],tgt:[0.5,0,-5.5]},
  'Master Suite':{pos:[6.9,8,5],tgt:[6.9,0,-2]},
  'Junior Suite':{pos:[6.9,8,11],tgt:[6.9,0,4.4]},
  'Kitchen & Pantry':{pos:[-5.9,8,12],tgt:[-5.9,0,4.6]},
  'Bed 3 & Gaming':{pos:[-6.5,9,3],tgt:[-6.5,0,-2.2]},
  'Baths & Closets':{pos:[6,9,10],tgt:[4,0,2]}};
createHud({onLighting:m=>lighting.setMood(m as Mood),
  onPreset:name=>{const v=PRESET_VIEWS[name];if(v){camera.position.set(...v.pos);controls.target.set(...v.tgt);controls.update();}}});
const q=new URLSearchParams(location.search);
const qMood=q.get('mood')?.toUpperCase() as Mood|undefined;
if(qMood&&['DAY','GOLDEN','NIGHT'].includes(qMood)){lighting.setMood(qMood);
  document.querySelectorAll<HTMLElement>('[data-light]').forEach(x=>{const m=x.dataset.light!;
    x.classList.toggle('active',m===qMood);
    x.textContent=(m==='DAY'?'☀ DAY':m==='NIGHT'?'☾ NIGHT':'GOLDEN')+(m===qMood?' (ACTIVE)':'');});}
const qPreset=q.get('preset');if(qPreset&&PRESET_VIEWS[qPreset]){const v=PRESET_VIEWS[qPreset];
  camera.position.set(...v.pos);controls.target.set(...v.tgt);controls.update();}
setLoadingProgress(90,'Ready');
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),0.05);
  controls.update();lighting.update(dt);tickPoolWater(dt);postFX.render(dt);});
hideLoadingScreen();
(window as any).__SHOWROOM_DEBUG__={scene,camera,controls,apartmentRoot,setLoadingProgress,hideLoadingScreen,
  loadZone:(id:string)=>loadZone(id,apartmentRoot),getStats:()=>getStats(renderer,scene),
  setMood:(m:Mood)=>lighting.setMood(m),lighting,postFX,
  getMaterialStats:()=>{const s=getStats(renderer,scene);return{texturesCached:textureCacheSize(),
    drawCalls:(()=>{let n=0;scene.traverse(o=>{if((o as THREE.Mesh).isMesh)n++;});return n;})(),rendererCalls:s.drawCalls,triangles:s.triangles,currentMood:lighting.mood,
    gtaoEnabled:postFX.gtaoEnabled,pointLightCount:lighting.pointLightCount};}};
