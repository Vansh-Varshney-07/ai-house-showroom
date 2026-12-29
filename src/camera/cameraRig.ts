import * as THREE from 'three';
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Preset} from './cameraPresets';
import type {PostFX} from '../scene/postFX';
const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
interface Flight{t:number;dur:number;p0:THREE.Vector3;p1:THREE.Vector3;
  t0:THREE.Vector3;t1:THREE.Vector3;lift:number;then?:()=>void;preset:Preset}
/** Twin persp/ortho rig: smooth arc flights, true ortho top-down, user interrupt. */
export class CameraRig{
  ortho:THREE.OrthographicCamera; active:THREE.Camera;
  mode:'PERSP'|'ORTHO'|'WALK'='PERSP'; activePreset='isometric';
  onUserInterrupt:(()=>void)|null=null; onPresetChange:((id:string)=>void)|null=null;
  onOrthoChange:((ortho:boolean)=>void)|null=null;
  private flight:Flight|null=null; walkActive=false;
  constructor(public persp:THREE.PerspectiveCamera,public controls:OrbitControls,
              private postFX:PostFX){
    this.ortho=new THREE.OrthographicCamera(-1,1,1,-1,0.1,120);
    this.ortho.position.set(0.8,30,0.03);this.ortho.up.set(0,1,0);
    this.active=persp;this.applyOrthoFrustum();
    controls.enableDamping=true;controls.dampingFactor=0.065;
    controls.minDistance=2.2;controls.maxDistance=36;
    controls.maxPolarAngle=Math.PI*0.475;
    controls.addEventListener('start',()=>{
      if(this.flight){this.flight=null;}
      this.onUserInterrupt?.();});
    addEventListener('resize',()=>this.resize());}
  getActiveCamera(){return this.active;}
  get flying(){return !!this.flight;}
  private frustumHeight(){return Math.max(18.8,26/(innerWidth/innerHeight));}
  private applyOrthoFrustum(){
    const a=innerWidth/innerHeight,h=this.frustumHeight();
    Object.assign(this.ortho,{left:-h*a/2,right:h*a/2,top:h/2,bottom:-h/2});
    this.ortho.updateProjectionMatrix();}
  resize(){this.persp.aspect=innerWidth/innerHeight;this.persp.updateProjectionMatrix();
    this.applyOrthoFrustum();}
  private setOrtho(on:boolean){
    this.mode=on?'ORTHO':'PERSP';this.active=on?this.ortho:this.persp;
    (this.controls as any).object=this.active;
    this.controls.enableRotate=!on;
    this.controls.minZoom=on?0.65:0;this.controls.maxZoom=on?4.5:Infinity;
    this.postFX.setActiveCamera(this.active,on);this.onOrthoChange?.(on);this.controls.update();}
  /** Fly to preset; returns flight seconds (tour dwell scheduling). */
  goTo(preset:Preset,instant=false):number{
    this.activePreset=preset.id;this.onPresetChange?.(preset.id);
    if(this.walkActive)return 0;
    if(preset.mode==='ORTHO'){
      if(instant||this.mode==='ORTHO'){
        this.ortho.position.copy(preset.pos);this.controls.target.copy(preset.target);
        this.setOrtho(true);return 0;}
      // fly persp overhead, then swap to ortho matched height
      const overhead:Preset={...preset,mode:'PERSP',
        pos:new THREE.Vector3(preset.target.x,30,preset.target.z+0.01)};
      return this.fly(overhead,0.85,()=>{
        this.ortho.position.copy(preset.pos);this.ortho.zoom=1;this.applyOrthoFrustum();
        this.controls.target.copy(preset.target);this.setOrtho(true);});}
    if(this.mode==='ORTHO'){
      // swap back to persp overhead first, then arc to destination
      const t=this.controls.target.clone();
      const h=this.frustumHeight()/Math.max(this.ortho.zoom,0.01);
      const y=h/(2*Math.tan(THREE.MathUtils.degToRad(this.persp.fov/2)));
      this.persp.position.set(t.x,Math.min(y,42),t.z+0.01);
      this.persp.fov=preset.fov;this.persp.updateProjectionMatrix();
      this.setOrtho(false);
      if(instant){this.persp.position.copy(preset.pos);this.controls.target.copy(preset.target);
        this.controls.update();return 0;}
      return this.fly(preset);}
    this.persp.fov=preset.fov;this.persp.updateProjectionMatrix();
    if(instant){this.flight=null;this.persp.position.copy(preset.pos);
      this.controls.target.copy(preset.target);this.controls.update();return 0;}
    return this.fly(preset);}
  private fly(preset:Preset,dur?:number,then?:()=>void):number{
    const p0=this.persp.position.clone(),t0=this.controls.target.clone();
    const dist=p0.distanceTo(preset.pos);
    const d=dur??Math.max(0.85,Math.min(2.8,dist*0.16));
    this.flight={t:0,dur:d,p0,p1:preset.pos.clone(),t0,t1:preset.target.clone(),
      lift:dist>5.5?Math.max(0,Math.min(4.6,4.6-Math.max(p0.y,preset.pos.y))+1.2):0,then,preset};
    return d;}
  cancelFlight(){this.flight=null;}
  /** Ken Burns micro-drift during tour dwell (ortho: gentle zoom). */
  drift(dt:number,t:number){
    if(this.mode==='ORTHO'){this.ortho.zoom=1+Math.min(0.03,t*0.01);
      this.ortho.updateProjectionMatrix();return;}
    const a=dt*0.045,off=this.persp.position.clone().sub(this.controls.target);
    const r=Math.hypot(off.x,off.z);if(r<0.5)return;
    const th=Math.atan2(off.z,off.x)+a;
    this.persp.position.x=this.controls.target.x+Math.cos(th)*r;
    this.persp.position.z=this.controls.target.z+Math.sin(th)*r;}
  setWalkActive(on:boolean){
    this.walkActive=on;this.flight=null;
    if(on){if(this.mode==='ORTHO')this.setOrtho(false);this.mode='WALK';
      this.controls.enabled=false;}
    else{this.mode='PERSP';this.controls.enabled=true;}}
  update(dt:number){
    if(this.walkActive)return;
    if(this.flight){
      const f=this.flight;f.t+=dt;const k=ease(Math.min(1,f.t/f.dur));
      this.persp.position.lerpVectors(f.p0,f.p1,k);
      this.persp.position.y+=Math.sin(k*Math.PI)*f.lift;
      this.controls.target.lerpVectors(f.t0,f.t1,k);
      if(f.t>=f.dur){const then=f.then;this.flight=null;then?.();}}
    const t=this.controls.target;
    t.x=THREE.MathUtils.clamp(t.x,-11.5,11.5);
    t.y=THREE.MathUtils.clamp(t.y,0,2.8);
    t.z=THREE.MathUtils.clamp(t.z,-8.5,8.5);
    this.controls.update();}
  state(){const c=this.active as THREE.PerspectiveCamera;
    return{activePreset:this.activePreset,mode:this.mode,
      pos:c.position.toArray().map(v=>+v.toFixed(2)),
      target:this.controls.target.toArray().map(v=>+v.toFixed(2)),
      zoom:+(this.ortho.zoom??1).toFixed(2)};}
}
