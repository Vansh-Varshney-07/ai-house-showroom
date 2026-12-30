import * as THREE from 'three';
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Preset} from './cameraPresets';
import type {PostFX} from '../scene/postFX';
const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
interface Flight{t:number;dur:number;path:THREE.CatmullRomCurve3;t0:THREE.Vector3;t1:THREE.Vector3;f0:number;f1:number;then?:()=>void;resolve?:()=>void}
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
    controls.minDistance=2.2;controls.maxDistance=82;
    controls.maxPolarAngle=Math.PI*0.475;
    controls.addEventListener('start',()=>{
      if(this.flight){this.flight=null;}
      this.onUserInterrupt?.();});
    addEventListener('resize',()=>this.resize());}
  getActiveCamera(){return this.active;}
  get flying(){return !!this.flight;}
  private frustumHeight(){return Math.max(19.6,(innerWidth<1024?21.5:28)/(innerWidth/innerHeight));}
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
  goTo(source:Preset,instant=false,dur?:number):number{
    const preset=this.fit(source);
    this.activePreset=preset.id;this.onPresetChange?.(preset.id);
    if(this.walkActive)return 0;
    if(preset.mode==='ORTHO'){
      if(instant||this.mode==='ORTHO'){
        this.ortho.position.copy(preset.pos);this.controls.target.copy(preset.target);
        this.setOrtho(true);return 0;}
      // fly persp overhead, then swap to ortho matched height
      const overhead:Preset={...preset,mode:'PERSP',
        fov:35,pos:new THREE.Vector3(preset.target.x,this.frustumHeight()/(2*Math.tan(THREE.MathUtils.degToRad(17.5))),preset.target.z+0.01)};
      return this.fly(overhead,dur??1.1,()=>{
        this.ortho.position.copy(preset.pos);this.ortho.zoom=1;this.applyOrthoFrustum();
        this.controls.target.copy(preset.target);this.setOrtho(true);});}
    if(this.mode==='ORTHO'){
      // swap back to persp overhead first, then arc to destination
      const t=this.controls.target.clone();
      this.persp.fov=35;this.persp.updateProjectionMatrix();
      this.persp.position.set(t.x,this.frustumHeight()/Math.max(this.ortho.zoom,.01)/(2*Math.tan(THREE.MathUtils.degToRad(17.5))),t.z+0.01);
      this.setOrtho(false);
      if(instant){this.persp.position.copy(preset.pos);this.controls.target.copy(preset.target);
        this.persp.fov=preset.fov;this.persp.updateProjectionMatrix();this.controls.update();return 0;}
      return this.fly(preset,dur);}
    if(instant){this.persp.fov=preset.fov;this.persp.updateProjectionMatrix();this.flight=null;this.persp.position.copy(preset.pos);
      this.controls.target.copy(preset.target);this.controls.update();return 0;}
    return this.fly(preset,dur);}
  /** narrow and portrait screens step back so the same subject stays in frame */
  exact=false; // comparison needs the untouched render camera
  private fit(p:Preset):Preset{const a=innerWidth/innerHeight;if(this.exact)return p;
    if(p.mode==='ORTHO')return innerWidth<1024?{...p,target:p.target.clone().setX(0),pos:p.pos.clone().setX(0)}:p;
    if(a>=1.6)return p;const k=Math.min(2.8,Math.pow(1.6/a,p.id==='isometric'?.86:.72)),pos=p.target.clone().add(p.pos.clone().sub(p.target).multiplyScalar(k)),target=p.target.clone();
    if(innerWidth<1024&&p.id==='isometric'){pos.x-=1.35;target.x-=1.35;} // no side panel here, so centre it
    return{...p,pos,target};}
  /** spline flight: rises over partitions on long moves, field of view glides with it */
  private fly(preset:Preset,dur?:number,then?:()=>void):number{
    const p0=this.persp.position.clone(),p1=preset.pos.clone(),dist=p0.distanceTo(p1),mid=p0.clone().lerp(p1,.5);
    if(dist>5.5)mid.y=Math.max(mid.y,4.6)+Math.min(1.6,dist*.07);
    const d=dur??Math.max(.9,Math.min(2.8,.7+dist*.11));
    this.flight={t:0,dur:d,path:new THREE.CatmullRomCurve3([p0,mid,p1],false,'centripetal'),t0:this.controls.target.clone(),t1:preset.target.clone(),f0:this.persp.fov,f1:preset.fov,then};
    return d;}
  /** opening shot: from high above into the preset along a curve */
  flyHome(p:Preset,dur=3.2){const preset=this.fit(p);this.activePreset=p.id;if(this.mode==='ORTHO')this.setOrtho(false);
    const from=new THREE.Vector3(9,30,14);this.persp.position.copy(from);this.persp.fov=32;this.persp.updateProjectionMatrix();this.controls.target.set(0,0,-.6);
    this.flight={t:0,dur,path:new THREE.CatmullRomCurve3([from,new THREE.Vector3(7,25,19),new THREE.Vector3(preset.pos.x+2.4,(preset.pos.y+22)/2,preset.pos.z+1.5),preset.pos.clone()],false,'centripetal'),
      t0:this.controls.target.clone(),t1:preset.target.clone(),f0:32,f1:preset.fov};return dur;}
  private held=false;
  /** keep the opening shot still while the welcome card is up */
  hold(){this.held=true;}
  cancelFlight(){this.flight=null;this.held=false;}
  /** Ken Burns micro-drift during tour dwell (ortho: gentle zoom). */
  drift(t:number){if(t<.05)this.sway=0;
    if(this.mode==='ORTHO'){this.ortho.zoom=1+Math.min(0.03,t*0.01);
      this.ortho.updateProjectionMatrix();return;}
    const a=Math.sin(t*.5)*THREE.MathUtils.degToRad(2.5),d=a-this.sway;this.sway=a;
    this.persp.position.sub(this.controls.target).applyAxisAngle(new THREE.Vector3(0,1,0),d).add(this.controls.target);}
  private sway=0;
  setWalkActive(on:boolean){
    this.walkActive=on;this.flight=null;
    if(on){if(this.mode==='ORTHO')this.setOrtho(false);this.mode='WALK';
      this.controls.enabled=false;}
    else{this.mode='PERSP';this.controls.enabled=true;}}
  update(dt:number){
    if(this.walkActive)return;
    if(this.flight&&!this.held){
      const f=this.flight;f.t+=dt;const k=ease(Math.min(1,f.t/f.dur));
      this.persp.position.copy(f.path.getPointAt(k));this.controls.target.lerpVectors(f.t0,f.t1,k);
      this.persp.fov=f.f0+(f.f1-f.f0)*k;this.persp.updateProjectionMatrix();
      if(f.t>=f.dur){const then=f.then;this.flight=null;then?.();}}
    const t=this.controls.target;
    t.x=THREE.MathUtils.clamp(t.x,-12,12);
    t.y=THREE.MathUtils.clamp(t.y,0,2.8);
    t.z=THREE.MathUtils.clamp(t.z,-10,9);
    this.controls.update();}
  state(){const c=this.active as THREE.PerspectiveCamera;
    return{activePreset:this.activePreset,mode:this.mode,
      pos:c.position.toArray().map(v=>+v.toFixed(2)),
      target:this.controls.target.toArray().map(v=>+v.toFixed(2)),
      zoom:+(this.ortho.zoom??1).toFixed(2)};}
}
