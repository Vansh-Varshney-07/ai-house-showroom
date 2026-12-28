import './ui/hud.css';
import {createScene} from './scene/createScene';
import {buildBaseShell} from './scene/baseShell';
import {createHud} from './ui/hud';
import {createLoadingScreen,setLoadingProgress,hideLoadingScreen} from './ui/loadingScreen';
import {getStats,loadZone} from './engine/assetLoader';
import {tickPoolWater} from './materials/materialLibrary';
import {textureCacheSize} from './materials/proceduralTextures';
import type {Mood} from './scene/lightingRig';
import {CameraRig} from './camera/cameraRig';
import {TourPlayer} from './camera/tourPlayer';
import {WalkController} from './camera/walkController';
import {PRESETS,presetById,presetByLabel,presetForCell} from './camera/cameraPresets';
import {RoomPicker} from './interaction/roomPicker';
import {installShortcuts,readHash,writeHash} from './interaction/shortcuts';
import * as THREE from 'three';

createLoadingScreen();setLoadingProgress(30,'Building cutaway…');
const app=document.getElementById('app')!;
const {renderer,scene,camera,controls,lighting,postFX}=createScene(app);
const apartmentRoot=buildBaseShell();scene.add(apartmentRoot);
const rig=new CameraRig(camera,controls,postFX);
const tour=new TourPlayer(rig);
const walk=new WalkController(rig,renderer.domElement);
const picker=new RoomPicker(scene,apartmentRoot,()=>rig.getActiveCamera(),renderer.domElement);
let mood:Mood='GOLDEN';
const syncHash=()=>writeHash(rig.activePreset,mood);
const photoreal=()=>{dispatchEvent(new CustomEvent('showroom:photorealToggle'));
  hud.toast('Photoreal Cycles comparison unlocks in the Blender Export stage');};
function goPreset(id:string,instant=false){
  const p=presetById(id);if(!p)return;
  if(walk.active)exitWalk();
  rig.goTo(p,instant);hud.setActivePreset(p.label);syncHash();}
function enterWalk(){tour.pause();picker.enabled=false;walk.enter();
  hud.setMode('WALK');hud.setActivePreset(null);}
function exitWalk(){walk.exit();picker.enabled=true;hud.setMode('ORBIT');}
const hud=createHud({
  onPreset:label=>{tour.pause();const p=presetByLabel(label);if(p)goPreset(p.id);},
  onTour:()=>tour.status==='IDLE'?tour.start():tour.stop(),
  onTourPrev:()=>tour.prev(),onTourNext:()=>tour.next(),
  onTourPlay:()=>tour.togglePlay(),onTourLoop:()=>tour.toggleLoop(),
  onLighting:m=>{mood=m as Mood;lighting.setMood(mood);syncHash();},
  onMode:m=>m==='WALK'?enterWalk():exitWalk(),
  onPhotoreal:photoreal});
tour.onState=()=>{hud.setTour(tour.status,tour.index,tour.stopCount,
  tour.stopLabel,tour.dwellProgress,tour.loop);
  if(tour.status!=='IDLE'){const p=presetById(
    ['foyer','puja','living-dining','deck-pool','master-suite','kitchen','isometric'][tour.index]);
    if(p){hud.setActivePreset(p.label);writeHash(p.id,mood);}}};
rig.onUserInterrupt=()=>tour.pause();
picker.onPick=cellId=>{tour.pause();const p=presetForCell(cellId);
  rig.goTo(p);hud.setActivePreset(p.hud?p.label:null);
  rig.activePreset=p.id;syncHash();};
installShortcuts({
  presetByIndex:i=>{tour.pause();const p=PRESETS[i];if(p)goPreset(p.id);},
  preset:id=>{tour.pause();goPreset(id);},
  toggleWalk:()=>walk.active?exitWalk():enterWalk(),
  toggleTour:()=>tour.togglePlay(),
  escape:()=>{if(walk.active)exitWalk();else tour.stop();},
  photoreal});
// deep-link restore: #view=top-down&mood=night (legacy ?mood/?preset also honoured)
const link=readHash();
if(link.mood&&['day','golden','night'].includes(link.mood)){
  mood=link.mood.toUpperCase() as Mood;lighting.setMood(mood);hud.setMood(mood);}
const qPreset=new URLSearchParams(location.search).get('preset');
const startView=link.view??(qPreset?presetByLabel(qPreset)?.id:undefined);
if(startView==='walk'){enterWalk();}
else if(startView&&presetById(startView))goPreset(startView,true);
if(new URLSearchParams(location.search).get('tour')==='1')tour.start();
setLoadingProgress(90,'Ready');
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),0.05);
  walk.update(dt);rig.update(dt);tour.update(dt);picker.update(dt);
  lighting.update(dt);tickPoolWater(dt);postFX.render(dt);});
hideLoadingScreen();
(window as any).__SHOWROOM_DEBUG__={scene,camera,controls,apartmentRoot,
  setLoadingProgress,hideLoadingScreen,rig,tour,walk,picker,
  loadZone:(id:string)=>loadZone(id,apartmentRoot),getStats:()=>getStats(renderer,scene),
  setMood:(m:Mood)=>{mood=m;lighting.setMood(m);hud.setMood(m);},lighting,postFX,
  goPreset:(id:string)=>goPreset(id),
  getCameraState:()=>({...rig.state(),tourStatus:tour.status,tourIndex:tour.index,
    hoveredCell:picker.hoveredCell}),
  getMaterialStats:()=>{const s=getStats(renderer,scene);return{texturesCached:textureCacheSize(),
    drawCalls:(()=>{let n=0;scene.traverse(o=>{if((o as THREE.Mesh).isMesh)n++;});return n;})(),
    rendererCalls:s.drawCalls,triangles:s.triangles,currentMood:lighting.mood,
    gtaoEnabled:postFX.gtaoEnabled,pointLightCount:lighting.pointLightCount};}};
