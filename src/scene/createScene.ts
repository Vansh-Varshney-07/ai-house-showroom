import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {LightingRig,MOODS} from './lightingRig';
import {PostFX} from './postFX';
import {initMaterialLibrary} from '../materials/materialLibrary';
import {baseContactShadow} from '../materials/proceduralTextures';
export function createScene(container:HTMLElement){
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.88; // GOLDEN; OutputPass applies ACES+sRGB once
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.localClippingEnabled=true; // Part 8.5 cutaway slice clipping
  container.appendChild(renderer.domElement);
  initMaterialLibrary(renderer);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,0.1,200);
  camera.position.set(.9,20.4,16.5);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.target.set(.9,0,.15);controls.enableDamping=true;controls.dampingFactor=0.06;
  controls.maxPolarAngle=Math.PI/2.08;controls.minDistance=4;controls.maxDistance=42;controls.update();
  const lighting=new LightingRig(renderer,scene);
  const postFX=new PostFX(renderer,scene,camera);
  lighting.onBlend=s=>postFX.blend(s);postFX.blend(MOODS.GOLDEN);
  // Part 5: alpha-only contact shadow hugging silhouette; no white slab/shadow plane
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(27,21),
    new THREE.MeshBasicMaterial({map:baseContactShadow(),color:0x000000,transparent:true,depthWrite:false}));
  contact.name='BaseContactShadow';
  contact.rotation.x=-Math.PI/2;contact.position.set(0,-.27,-.6);scene.add(contact);
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);postFX.resize();});
  return{renderer,scene,camera,controls,lighting,postFX};
}
