import './ui/hud.css';
import {createScene} from './scene/createScene';
import {buildBaseShell} from './scene/baseShell';
import {createHud} from './ui/hud';
import {createLoadingScreen,setLoadingProgress,hideLoadingScreen} from './ui/loadingScreen';
import {getStats,loadZone} from './engine/assetLoader';

createLoadingScreen(); setLoadingProgress(30,'Building cutaway…');
const app=document.getElementById('app')!;
const {renderer,scene,camera,controls}=createScene(app);
const apartmentRoot=buildBaseShell(); scene.add(apartmentRoot);
createHud(); // Parts 4-9 wire tour/lighting/photoreal callbacks
setLoadingProgress(90,'Ready');
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
hideLoadingScreen();
(window as any).__SHOWROOM_DEBUG__={scene,camera,controls,apartmentRoot,setLoadingProgress,hideLoadingScreen,
  loadZone:(id:string)=>loadZone(id,apartmentRoot),getStats:()=>getStats(renderer,scene)};
