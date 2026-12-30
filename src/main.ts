import './ui/hud.css';
import * as THREE from 'three';
import {createScene} from './scene/createScene';
import {buildBaseShell} from './scene/baseShell';
import {CurtainSystem} from './scene/curtains';
import {AmbientMotion} from './scene/ambientMotion';
import {Resilience} from './scene/resilience';
import {requestShadows} from './scene/shadows';
import type {Mood} from './scene/lightingRig';
import {setOrthoEnvDamp,tickEnvDamp,tickColorFades} from './materials/materialLibrary';
import {LightmapLoader} from './materials/lightmapLoader';
import {prepaint,textureCacheSize} from './materials/proceduralTextures';
import {RANDOMNESS_ENABLED} from './materials/randomness';
import {loadHeroPack,getHeroStats} from './assets/heroSwap';
import {loadZonePacks,getZoneStats} from './assets/zoneSwap';
import {getStats,prefetchGLB} from './engine/assetLoader';
import {CELLS} from './data/layout';
import {INTERACTABLES} from './data/interactables';
import {CameraRig} from './camera/cameraRig';
import {TourPlayer} from './camera/tourPlayer';
import {WalkController} from './camera/walkController';
import {WalkNav,standingSpots} from './camera/walkNav';
import {PRESETS,presetById,presetByLabel,presetForCell,type Preset} from './camera/cameraPresets';
import {DoorController} from './interaction/doorController';
import {CutawayController} from './interaction/cutawayController';
import {warmUp} from './scene/warmUp';
import {ConceptSwitcher,CONCEPTS} from './interaction/conceptSwitcher';
import {RoomPicker} from './interaction/roomPicker';
import {installShortcuts,readHash,writeHash} from './interaction/shortcuts';
import {VrMode,vrSupported} from './interaction/vrMode';
import {createHud} from './ui/hud';
import {createLoadingScreen,setLoadingProgress,hideLoadingScreen} from './ui/loadingScreen';
import {PhotorealCompare} from './ui/photorealCompare';
import {TourOverlay} from './ui/tourOverlay';
import {installMobileDrawer} from './ui/mobileDrawer';
import {Plan2DOverlay} from './ui/plan2DOverlay';
import {FinishesPanel} from './ui/finishes';
import {showWelcome,welcomeSeen} from './ui/welcomeOverlay';

if(Resilience.webglOk()){
  createLoadingScreen();setLoadingProgress(5,'Preparing materials…');
  prefetchGLB(['core-living-foyer-puja','deck-pool','kitchen-pantry','bed1-upper','bed2-lower','rooms-123','bed3-gaming'].map(n=>`/models/${n}.glb`));
  void prepaint((n,total)=>setLoadingProgress(5+n/total*35,'Preparing materials…')).then(start);
}else Resilience.showFallback();

function start(){
  // real counts for the audit, not constants
  let consoleErrors=0,failedRequests=0;
  const rawError=console.error;console.error=(...a:unknown[])=>{consoleErrors++;rawError(...a);};
  addEventListener('error',e=>{if(e.target instanceof HTMLElement)failedRequests++;else consoleErrors++;},true);addEventListener('unhandledrejection',()=>consoleErrors++);
  const query=new URLSearchParams(location.search),link=readHash(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  setLoadingProgress(45,'Building the apartment…');
  const {renderer,scene,camera,controls,lighting,postFX}=createScene(document.getElementById('app')!);
  const canvas=renderer.domElement;canvas.tabIndex=-1;canvas.setAttribute('aria-label','3D model of the apartment');
  const root=buildBaseShell();scene.add(root);
  const rig=new CameraRig(camera,controls,postFX),tour=new TourPlayer(rig),walk=new WalkController(rig,canvas),nav=new WalkNav();
  const picker=new RoomPicker(scene,CELLS.map(c=>c.id),()=>rig.getActiveCamera(),canvas);
  const doors=new DoorController(root),cutaway=new CutawayController(root),curtains=new CurtainSystem(root);cutaway.registerScaled(curtains.group);
  const concepts=new ConceptSwitcher(),ambient=new AmbientMotion(root),lightmaps=new LightmapLoader(scene),vr=new VrMode(renderer,scene,camera);
  rig.onOrthoChange=setOrthoEnvDamp;
  let mood:Mood='GOLDEN',lampsOn=true,sunHour=17,spot=-1,wallsBefore=1.2;

  const finishes=new FinishesPanel(link.finishes?decodeFinishes(link.finishes):undefined);
  function decodeFinishes(s:string){return JSON.stringify(Object.fromEntries(s.split('.').map(p=>[p.replace(/\d+$/,''),+p.replace(/^\D+/,'')])));}
  const syncHash=()=>writeHash(walk.active?'walk':rig.activePreset,mood,concepts.concept,Object.entries(finishes.selection).map(([k,v])=>k+v).join('.'));
  finishes.onChange=syncHash;
  const snapshot=()=>{postFX.render(0);const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=`showroom-${rig.activePreset}.png`;a.click();hud.toast('Image saved');};
  const compare=new PhotorealCompare(()=>rig.activePreset,id=>{rig.exact=true;goPreset(id,true);},snapshot,open=>{picker.enabled=!open;controls.enabled=!open;if(!open){rig.exact=false;return;}
    // renders are taken at golden hour with the default slice
    if(open){if(mood!=='GOLDEN')setMood('GOLDEN');if(cutaway.target!==1.2)cutaway.setHeight(1.2);}});
  const setMood=(m:Mood,instant=false)=>{mood=m;lighting.setMood(m,instant);lightmaps.setMood(m);hud.setMood(m);syncHash();};
  const setLamps=(on:boolean)=>{lampsOn=on;lighting.setLamps(on);lightmaps.setLamps(on,mood);hud.setLamps(on);hud.announce(on?'Lamps on':'Lamps off');};
  const setSun=(h:number)=>{sunHour=Math.max(6,Math.min(22,h));lighting.setSunHour(sunHour);hud.setSunHour(sunHour);
    lightmaps.setSunFactor(sunHour>19?.3:sunHour<8||sunHour>17?.7:1,mood);};
  const fly=(p:Preset,instant=false)=>{if(walk.active)exitWalk();rig.goTo(p,instant||still);hud.setActivePreset(p.hud?p.label:null);hud.fadeHint();syncHash();};
  const goPreset=(id:string,instant=false)=>{const p=presetById(id);if(p)fly(p,instant);};
  function enterWalk(){if(walk.active)return;if(compare.open)compare.close();tour.stop();picker.clear();picker.enabled=false;wallsBefore=cutaway.target;
    walk.enter();cutaway.setHeight(2.6,true);cutaway.setCeilings(true);lighting.setSkyVisible(true);
    document.body.classList.add('walking');hud.setMode('WALK');hud.setActivePreset(null);hud.closeMore();syncHash();}
  function exitWalk(){if(!walk.active)return;walk.exit();cutaway.setCeilings(false);cutaway.setHeight(wallsBefore,true);lighting.setSkyVisible(false);picker.enabled=true;reticle.visible=false;
    if(!doors.pinned)doors.setOpen(false);document.body.classList.remove('walking');hud.setMode('ORBIT');}
  const plan=new Plan2DOverlay(id=>{tour.stop();
      // 2D to 3D morph: straight down on the plan first, then swing into the room
      if(walk.active)exitWalk();if(!still)rig.goTo(presetById('top-down')!,true);rig.goTo(presetForCell(id),still,1.6);const p=presetForCell(id);hud.setActivePreset(p.hud?p.label:null);syncHash();},
    ()=>walk.active?{bx:walk.pos.x+10,by:6.9-walk.pos.z,yaw:walk.yaw}:null);
  const manualDoors=(open:boolean)=>{doors.pinned=true;doors.setOpen(open);};
  const hud=createHud({
    onPreset:l=>{tour.stop();const p=presetByLabel(l);if(p)fly(p);},
    onTour:()=>{if(walk.active)exitWalk();tour.status==='IDLE'?tour.start():tour.stop();},onTourPrev:()=>tour.prev(),onTourNext:()=>tour.next(),
    onTourPlay:()=>{if(walk.active)exitWalk();tour.togglePlay();},onTourLoop:()=>tour.toggleLoop(),
    onLighting:m=>setMood(m as Mood),onDoors:()=>manualDoors(!doors.isOpen),onCurtains:()=>curtains.toggle(),
    onStyle:c=>concepts.set(c),onMode:m=>m==='WALK'?enterWalk():exitWalk(),
    onPhotoreal:()=>photoreal(),onCutaway:()=>{cutaway.cycle();},onPlan:()=>{tour.pause();plan.toggle();},onFinishes:()=>finishes.toggle(),
    onLamps:()=>setLamps(!lampsOn),onSunHour:setSun,onSnapshot:snapshot,
    onVr:()=>{enterWalk();vr.start(walk.pos.x,walk.pos.z,exitWalk).catch(()=>{exitWalk();hud.toast('The headset session could not start');});}});
  function photoreal(){tour.stop();if(walk.active)exitWalk();compare.toggle();}
  void compare.init();void vrSupported().then(hud.setVr);installMobileDrawer();
  doors.onChange=open=>{hud.setDoors(open);walk.setDoorBlocks(doors.collisionBlocks());};walk.setDoorBlocks(doors.collisionBlocks());
  curtains.onChange=closed=>{hud.setCurtains(closed);hud.announce(closed?'Curtains drawn':'Curtains open');};
  cutaway.onChange=h=>hud.setCutaway(h);
  concepts.onChange=c=>{hud.setConcept(c,CONCEPTS[c].title);syncHash();};

  // --- tour: doors, curtains and mood are borrowed for the tour and handed back afterwards ---
  const overlay=new TourOverlay({jump:i=>tour.jump(i),mode:m=>tour.setMode(m),speed:v=>tour.setSpeed(v),autoMood:on=>tour.setAutoMood(on)});
  let before:{doors:Record<string,boolean>;curtains:boolean;mood:Mood;walls:number}|null=null;
  tour.onCue=s=>{
    if(walk.active)exitWalk();
    before??={doors:doors.snapshot(),curtains:curtains.closed,mood,walls:cutaway.target};if(cutaway.target!==1.2)cutaway.setHeight(1.2);
    for(const id of Object.keys(before.doors))doors.setDoor(id,(s.doors??[]).includes(id)||before.doors[id]);
    curtains.set(s.curtains?false:before.curtains);if(tour.autoMood&&s.mood&&s.mood!==mood)setMood(s.mood);
    hud.announce(`Stop ${tour.index+1} of ${tour.stopCount}: ${s.caption}`);};
  tour.onStop=()=>{if(!before)return;doors.restore(before.doors);if(curtains.closed!==before.curtains)curtains.set(before.curtains);
    if(tour.autoMood&&mood!==before.mood)setMood(before.mood);if(cutaway.target!==before.walls)cutaway.setHeight(before.walls);before=null;};
  tour.onState=()=>{const on=tour.status!=='IDLE';hud.setTour(tour.status,tour.index,tour.stopCount,tour.stopLabel,tour.dwellProgress,tour.loop);
    overlay.render(tour.stops,tour.index,tour.mode,tour.speed,tour.autoMood,on);
    if(on){const p=presetById(tour.currentStop.presetId);if(p&&shown!==p.id){shown=p.id;hud.setActivePreset(p.hud?p.label:null);syncHash();}}else shown='';};
  let shown='';
  rig.onUserInterrupt=()=>{tour.pause();hud.fadeHint();};
  picker.onPick=id=>{tour.stop();fly(presetForCell(id));};
  const goSpot=(d:number)=>{if(!walk.active)enterWalk();spot=(spot+d+standingSpots.length)%standingSpots.length;const s=standingSpots[spot];
    walk.path=[];walk.pos.copy(s.pos);walk.yaw=s.yaw;walk.pitch=-.08;hud.announce(s.label);hud.toast(s.label);};
  installShortcuts({
    presetByIndex:i=>{tour.stop();if(PRESETS[i])goPreset(PRESETS[i].id);},preset:id=>{tour.stop();goPreset(id);},
    toggleWalk:()=>walk.active?exitWalk():enterWalk(),toggleTour:()=>{if(walk.active)exitWalk();tour.togglePlay();},isWalking:()=>walk.active,
    escape:()=>{if(plan.open)plan.toggle();else if(finishes.open)finishes.toggle();else if(compare.open)compare.close();else if(walk.active)exitWalk();else tour.stop();},
    loop:()=>tour.toggleLoop(),mood:()=>{const o:Mood[]=['DAY','GOLDEN','NIGHT'];setMood(o[(o.indexOf(mood)+1)%3]);},
    hideHud:()=>document.body.classList.toggle('hud-hidden'),
    tourStep:d=>{if(compare.open)compare.scrub(d*5);else if(tour.status!=='IDLE')d>0?tour.next():tour.prev();},
    photoreal,lamps:()=>setLamps(!lampsOn),sun:d=>setSun((lighting.sunHour??17)+d),doorsAll:manualDoors,nextSpot:goSpot});

  // --- pointer: door leaves toggle in any view; in walk mode the floor is clickable ---
  const reticle=new THREE.Mesh(new THREE.RingGeometry(.15,.2,40),new THREE.MeshBasicMaterial({color:0xe2bd74,transparent:true,opacity:.9,depthWrite:false}));
  reticle.rotation.x=-Math.PI/2;reticle.visible=false;scene.add(reticle);
  const ray=new THREE.Raycaster(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0),hitPt=new THREE.Vector3(),tap={x:0,y:0,t:0};
  const aim=(e:PointerEvent)=>ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1),rig.getActiveCamera());
  const doorNodes=():[string,THREE.Object3D][]=>[...doors.leaves()];
  const inside=(p:THREE.Vector3)=>Math.abs(p.x)<10&&p.z<6.9&&p.z>-8.1;
  canvas.addEventListener('pointermove',e=>{if(!walk.active||e.pointerType==='touch')return;aim(e);
    const h=ray.ray.intersectPlane(floor,hitPt);reticle.visible=!!h&&inside(hitPt)&&hitPt.distanceTo(walk.pos)<9;if(reticle.visible)reticle.position.set(hitPt.x,.02,hitPt.z);});
  canvas.addEventListener('pointerdown',e=>{Object.assign(tap,{x:e.clientX,y:e.clientY,t:performance.now()});},true);
  canvas.addEventListener('pointerup',e=>{
    if(compare.open||e.button!==0||performance.now()-tap.t>350||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)return;aim(e);
    let best:{id:string;d:number}|null=null;
    if(walk.active||rig.activePreset!=='isometric')for(const[id,o]of doorNodes()){const h=ray.intersectObject(o,true)[0];if(h&&(!best||h.distance<best.d))best={id,d:h.distance};}
    if(best&&(!walk.active||best.d<4)){e.stopImmediatePropagation();doors.pinned=true;doors.toggleDoor(best.id);return;}
    if(!walk.active)return;
    if(!ray.ray.intersectPlane(floor,hitPt)||!inside(hitPt))return;
    const path=nav.findPath(walk.pos,hitPt,doors.isDoorOpen('foyer'));
    if(path.length)walk.followPath(path);else hud.toast('No clear path there');},true);

  // --- main loop ---
  const resilience=new Resilience(renderer,r=>postFX.setPixelRatio(r),m=>hud.toast(m));
  renderer.info.autoReset=false; // count every pass of a frame, not just the last one
  const clock=new THREE.Clock();
  // the graphics driver builds the shaders in the background; frames start once they are ready
  let warm=false;const prepare=async()=>{warm=false;await warmUp(renderer,scene,camera,postFX);warm=true;};
  renderer.debug.checkShaderErrors=import.meta.env.DEV;
  renderer.setAnimationLoop(()=>{if(document.hidden||!warm)return;
    const dt=Math.min(clock.getDelta(),.05);
    if(vr.active){doors.update(dt);curtains.update(dt);ambient.update(dt);lighting.update(dt);vr.render();return;}
    resilience.tick(dt);walk.update(dt);if(walk.active)doors.proximity(walk.pos.x+10,6.9-walk.pos.z);
    rig.update(dt);tour.update(dt);picker.update(dt);doors.update(dt);curtains.update(dt);cutaway.update(dt);tickColorFades(dt);tickEnvDamp(dt);
    lighting.update(dt);ambient.update(dt);renderer.info.reset();postFX.render(dt);});

  // --- restore a shared link, then introduce the apartment ---
  if(link.mood&&['day','golden','night'].includes(link.mood))setMood(link.mood.toUpperCase() as Mood,true);
  if(link.concept)concepts.set(link.concept);
  if(link.doors==='open'){doors.pinned=true;doors.setOpen(true,true);}
  const h=parseFloat(link.walls??'');if([.12,1,1.2,2.6].includes(h))cutaway.setHeight(h,true);
  const legacy=query.get('preset'),view=link.view??(legacy?presetByLabel(legacy)?.id:undefined),home=presetById('isometric')!;
  const deep=view==='walk'||!!(view&&presetById(view)&&location.hash),skip=query.get('welcome')==='0'||deep||welcomeSeen()||query.get('tour')==='1';
  if(view==='walk')enterWalk();else goPreset(view&&presetById(view)?view:'isometric',true);
  if(query.get('tour')==='1')tour.start();
  else if(!deep&&query.get('welcome')!=='0'){
    // welcome card waits over the opening shot, then the camera flies home; any drag, key or click interrupts it
    const flyIn=()=>{if(!still)rig.flyHome(home);};
    if(skip)flyIn();
    else{if(!still){rig.flyHome(home);rig.hold();}showWelcome(e=>{rig.cancelFlight();if(e==='tour'){goPreset('isometric',true);tour.start();}else if(e==='walk')enterWalk();else{flyIn();}});}}
  // the furniture has a few seconds to arrive before the curtain lifts; on a slow line simple masses stand in for it
  void lightmaps.load(mood);
  setLoadingProgress(60,'Bringing in the furniture…');
  const furnished=Promise.all([loadHeroPack(root,doors,cutaway,renderer),loadZonePacks(root,cutaway)]).then(()=>{finishes.applyAll();requestShadows(4);});
  // a failed model must never leave visitors on the loading screen
  const settled=furnished.catch(e=>console.error('[showroom] some furniture did not load',e));
  void Promise.race([settled,new Promise(ok=>setTimeout(ok,4000,'late'))]).then(async v=>{
    setLoadingProgress(85,'Setting up the light…');await prepare();requestAnimationFrame(()=>requestAnimationFrame(hideLoadingScreen));
    if(v==='late')await settled.then(prepare);});

  (window as any).__SHOWROOM_DEBUG__={scene,camera,controls,apartmentRoot:root,renderer,rig,tour,walk,picker,doors,cutaway,curtains,concepts,ambient,lighting,postFX,nav,plan2d:plan,finishes,standingSpots,INTERACTABLES,
    setMood,setLamps,setSun,enterWalk,exitWalk,goSpot,goPreset,
    getStats:()=>getStats(renderer,scene),getHeroStats:()=>({...getHeroStats(),drawCalls:renderer.info.render.calls}),getZoneStats,
    getTourState:()=>tour.state(),getPhotorealState:()=>compare.state(),
    runWalkTest:()=>({open:nav.runWalkTest(true),closed:nav.runWalkTest(false)}),
    getLevel2State:()=>({lampsOn,sunHour:lighting.sunHour,skyVisible:lighting.sky.visible,finishes:finishes.selection,planOpen:plan.open,curtainsClosed:curtains.closed}),
    getPart5State:()=>({doors:doors.snapshot(),doorProgress:+doors.progress.toFixed(3),cutawayHeight:+cutaway.height.toFixed(3),concept:concepts.concept,reducedMotion:still,exposure:renderer.toneMappingExposure}),
    getCameraState:()=>({...rig.state(),tourStatus:tour.status,tourIndex:tour.index,hoveredCell:picker.hoveredCell}),
    getMaterialStats:()=>({texturesCached:textureCacheSize(),currentMood:lighting.mood,gtaoEnabled:postFX.gtaoEnabled,pointLightCount:lighting.pointLightCount,randomness:RANDOMNESS_ENABLED}),
    getFinalAudit:()=>{const z=getZoneStats(),bytes=performance.getEntriesByType('resource').filter(r=>/\.glb/.test(r.name)).reduce((a,r)=>a+(r as PerformanceResourceTiming).decodedBodySize,0);return{
      webglVersion:renderer.capabilities.isWebGL2?2:1,dpr:renderer.getPixelRatio(),avgFps:resilience.avgFps,drawCalls:renderer.info.render.calls,triangles:getStats(renderer,scene).triangles,
      loadedPacks:z.loaded.length+(getHeroStats().loaded?1:0),totalModelMB:+(bytes/1e6).toFixed(2),lightmapsReady:lightmaps.ready,rendersReady:compare.readyCount,consoleErrors,failedRequests,pujaOwner:getHeroStats().pujaOwner};}};
}
