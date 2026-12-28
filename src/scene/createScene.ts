import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {LightingRig} from './lightingRig';
import {PostFX} from './postFX';
import {initMaterialLibrary} from '../materials/materialLibrary';
import {baseContactShadow} from '../materials/proceduralTextures';
export function createScene(container:HTMLElement){
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  initMaterialLibrary(renderer);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,0.1,200);
  camera.position.set(-6.8,17,26);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.target.set(0.8,0,-0.6);controls.enableDamping=true;controls.dampingFactor=0.06;
  controls.maxPolarAngle=Math.PI/2.08;controls.minDistance=4;controls.maxDistance=42;controls.update();
  const lighting=new LightingRig(renderer,scene);
  const postFX=new PostFX(renderer,scene,camera);
  lighting.onMoodChange=m=>postFX.setMood(m);
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(27,20),
    new THREE.MeshBasicMaterial({map:baseContactShadow(),transparent:true,opacity:.85,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.y=-0.098;scene.add(contact);
  const shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:0.28}));
  shadowPlane.rotation.x=-Math.PI/2;shadowPlane.position.y=-0.095;shadowPlane.receiveShadow=true;scene.add(shadowPlane);
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);postFX.resize();});
  return{renderer,scene,camera,controls,lighting,postFX};
}
