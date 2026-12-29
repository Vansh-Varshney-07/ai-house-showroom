import './ui/hud.css';
import {createScene} from './scene/createScene';
import {buildBaseShell} from './scene/baseShell';
import {createHud} from './ui/hud';
import {createLoadingScreen,setLoadingProgress,hideLoadingScreen} from './ui/loadingScreen';
import {getStats,loadZone} from './engine/assetLoader';
import {setOrthoEnvDamp,tickEnvDamp} from './materials/materialLibrary';
import {DoorController} from './interaction/doorController';
import {CutawayController} from './interaction/cutawayController';
import {ConceptSwitcher,CONCEPTS} from './interaction/conceptSwitcher';
import {AmbientMotion} from './scene/ambientMotion';
import {textureCacheSize} from './materials/proceduralTextures';
import {RANDOMNESS_ENABLED} from './materials/randomness';
import type {Mood} from './scene/lightingRig';
import {CameraRig} from './camera/cameraRig';
import {TourPlayer} from './camera/tourPlayer';
import {WalkController} from './camera/walkController';
import {PRESETS,presetById,presetByLabel,presetForCell} from './camera/cameraPresets';
import {RoomPicker} from './interaction/roomPicker';
import {installShortcuts,readHash,writeHash} from './interaction/shortcuts';
import {loadHeroPack,getHeroStats} from './assets/heroSwap';
import {loadZonePacks,getZoneStats} from './assets/zoneSwap';
import * as THREE from 'three';

createLoadingScreen();setLoadingProgress(30,'Building cutaway…');
const app=document.getElementById('app')!;
const {renderer,scene,camera,controls,lighting,postFX}=createScene(app);
const apartmentRoot=buildBaseShell();scene.add(apartmentRoot);
const rig=new CameraRig(camera,controls,postFX);
const tour=new TourPlayer(rig);
const walk=new WalkController(rig,renderer.domElement);
const picker=new RoomPicker(scene,apartmentRoot,()=>rig.getActiveCamera(),renderer.domElement);
const doors=new DoorController(apartmentRoot);
const cutaway=new CutawayController(apartmentRoot);
const concepts=new ConceptSwitcher();
let mood:Mood='GOLDEN';
const ambient=new AmbientMotion(apartmentRoot,()=>mood);
rig.onOrthoChange=on=>setOrthoEnvDamp(on);
const syncHash=()=>writeHash(rig.activePreset,mood,concepts.concept);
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
  onCutaway:()=>{cutaway.cycle();},
  onStyle:c=>concepts.set(c),
  onPhotoreal:photoreal});
doors.onChange=open=>{hud.setDoors(open);walk.setDoorBlocks(doors.collisionBlocks());};
walk.setDoorBlocks(doors.collisionBlocks());
cutaway.onChange=h=>hud.setCutaway(h);
concepts.onChange=c=>{hud.setConcept(c,CONCEPTS[c].title);syncHash();};
tour.onState=()=>{hud.setTour(tour.status,tour.index,tour.stopCount,
  tour.stopLabel,tour.dwellProgress,tour.loop);
  if(tour.status!=='IDLE'){const p=presetById(
    ['foyer','puja','living-dining','deck-pool','master-suite','kitchen','isometric'][tour.index]);
    if(p){hud.setActivePreset(p.label);writeHash(p.id,mood,concepts.concept);}}};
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
if(link.concept)concepts.set(link.concept);
if(link.doors==='open')doors.setOpen(true,true);
if(link.walls){const h=parseFloat(link.walls);if([0.12,1,1.2,2.6].includes(h))cutaway.setHeight(h,true);}
const qPreset=new URLSearchParams(location.search).get('preset');
const startView=link.view??(qPreset?presetByLabel(qPreset)?.id:undefined);
if(startView==='walk'){enterWalk();}
else if(startView&&presetById(startView))goPreset(startView,true);
if(new URLSearchParams(location.search).get('tour')==='1')tour.start();
setLoadingProgress(90,'Ready');
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),0.05);
  walk.update(dt);rig.update(dt);tour.update(dt);picker.update(dt);
  doors.update(dt);cutaway.update(dt);ambient.update(dt);tickEnvDamp(dt);
  lighting.update(dt);postFX.render(dt);});
hideLoadingScreen();
// Part 7: stream hero GLB after first shell frame; proxies stay until swap succeeds
// Part 8.5: deck-pool streams in parallel with hero (no stale proxy deck)
requestAnimationFrame(()=>{void Promise.all([
  loadHeroPack(apartmentRoot,doors,cutaway,renderer),
  loadZonePacks(apartmentRoot,cutaway)]);});
(window as any).__SHOWROOM_DEBUG__={scene,camera,controls,apartmentRoot,
  setLoadingProgress,hideLoadingScreen,rig,tour,walk,picker,
  loadZone:(id:string)=>loadZone(id,apartmentRoot),getStats:()=>getStats(renderer,scene),
  doors,cutaway,concepts,ambient,
  getHeroStats:()=>({...getHeroStats(),drawCalls:renderer.info.render.calls}),
  getZoneStats:()=>getZoneStats(),
  getPart5State:()=>({doorsOpen:doors.isOpen,doorProgress:+doors.progress.toFixed(3),
    cutawayHeight:+cutaway.height.toFixed(3),cutawayTarget:cutaway.target,
    concept:concepts.concept,reducedMotion:ambient.reducedMotion,
    exposure:renderer.toneMappingExposure}),
  setMood:(m:Mood)=>{mood=m;lighting.setMood(m);hud.setMood(m);},lighting,postFX,
  goPreset:(id:string,instant=false)=>goPreset(id,instant),
  getCameraState:()=>({...rig.state(),tourStatus:tour.status,tourIndex:tour.index,
    hoveredCell:picker.hoveredCell}),
  getMaterialStats:()=>{const s=getStats(renderer,scene);return{texturesCached:textureCacheSize(),
    drawCalls:(()=>{let n=0;scene.traverse(o=>{if((o as THREE.Mesh).isMesh)n++;});return n;})(),
    rendererCalls:s.drawCalls,triangles:s.triangles,currentMood:lighting.mood,
    gtaoEnabled:postFX.gtaoEnabled,pointLightCount:lighting.pointLightCount,
    randomness:RANDOMNESS_ENABLED,grainEnabled:postFX.grainPass.enabled};}};
