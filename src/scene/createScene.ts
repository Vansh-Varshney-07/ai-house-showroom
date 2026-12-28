import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export function createScene(container:HTMLElement){
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,0.1,200);
  camera.position.set(-7.5,19,29);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.target.set(0.8,0,-0.6); controls.enableDamping=true; controls.dampingFactor=0.06;
  controls.maxPolarAngle=Math.PI/2.08; controls.minDistance=4; controls.maxDistance=42; controls.update();
  const sun=new THREE.DirectionalLight(0xffdfa8,2.6); sun.position.set(-14,18,12); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:60});
  sun.shadow.bias=-0.0005; sun.shadow.normalBias=0.02; scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xc8d8eb,0x6b5642,0.65));
  const rim=new THREE.DirectionalLight(0xd8e6f5,0.55); rim.position.set(12,10,-14); scene.add(rim);
  const shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:0.28}));
  shadowPlane.rotation.x=-Math.PI/2; shadowPlane.position.y=-0.095; shadowPlane.receiveShadow=true; scene.add(shadowPlane);
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
  return {renderer,scene,camera,controls};
}
