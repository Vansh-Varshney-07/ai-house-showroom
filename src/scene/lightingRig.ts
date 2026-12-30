import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {setEmissiveMood,setEnvIntensityScale} from '../materials/materialLibrary';
import {sunPositionForHour} from './lightingConfig';
import {VoidBackdrop} from './voidBackdrop';
import {createSky} from './sky';
import {requestShadows} from './shadows';
/** Day / Golden / Night. Every value (colours included) is interpolated, so nothing pops on a mood change. */
export type Mood='DAY'|'GOLDEN'|'NIGHT';
export interface MoodSpec{voidInner:number;voidOuter:number;exposure:number;env:number;
  sunColor:number;sunI:number;sunPos:[number,number,number];hemiSky:number;hemiGround:number;hemiI:number;
  rimColor:number;rimI:number;rimPos:[number,number,number];points:number[];jaali:number;led:number;pool:number;
  gtao:number;bloom:number;bloomThreshold:number;bloomRadius:number;skyTop:number;skyLow:number;city:number}
// points order: foyer, puja, living, kitchen, gaming, pool, master, junior, dining
export const MOODS:Record<Mood,MoodSpec>={
  DAY:{voidInner:0x3a5168,voidOuter:0x22344a,exposure:.98,env:.62,sunColor:0xfff4e4,sunI:2.5,sunPos:[9,19,12],
    hemiSky:0xe6eef7,hemiGround:0xa89a88,hemiI:.75,rimColor:0xe8f1fa,rimI:.35,rimPos:[14,11,-14],
    points:[0,.4,0,0,.1,.1,0,0,0],jaali:.35,led:.25,pool:.25,gtao:.62,bloom:0,bloomThreshold:1.45,bloomRadius:.35,skyTop:0x5d9fd6,skyLow:0xd9e8f2,city:0},
  GOLDEN:{voidInner:0x2c4359,voidOuter:0x1a2a3b,exposure:.98,env:.56,sunColor:0xffdfb4,sunI:2.45,sunPos:[-13,14,12],
    hemiSky:0xfff0dc,hemiGround:0x9a8468,hemiI:.62,rimColor:0xd4e2f2,rimI:.4,rimPos:[14,10,-14],
    points:[1.2,1.6,1.4,1.2,.5,.6,1.1,1.1,1],jaali:.85,led:.9,pool:.8,gtao:.7,bloom:.05,bloomThreshold:1.35,bloomRadius:.35,skyTop:0x5f8fbd,skyLow:0xffd3a0,city:.25},
  NIGHT:{voidInner:0x162230,voidOuter:0x090e15,exposure:1,env:.2,sunColor:0x7fa3d8,sunI:.5,sunPos:[-12,16,-6],
    hemiSky:0x4a5f86,hemiGround:0x3a2e24,hemiI:.62,rimColor:0x4c6b94,rimI:.35,rimPos:[14,11,-12],
    points:[6.5,4.4,9.5,8,3.2,4.2,7,7,7],jaali:1.5,led:1.8,pool:2,gtao:.75,bloom:.16,bloomThreshold:1.15,bloomRadius:.42,skyTop:0x0b1626,skyLow:0x24384f,city:1}};
const POINTS:[string,number,[number,number,number],number][]=[ // plan x, plan y, height
  ['Foyer',0xffcf8a,[9.8,2.3,1.9],5],['Puja',0xffbe6b,[7,3.2,1.5],2.6],['Living',0xffdfb0,[9.3,7.2,2.1],8],
  ['Kitchen',0xffe3ba,[3.4,2.2,1.9],5.5],['Gaming',0x8866ff,[5.7,10,1],2],['Pool',0x45d2f2,[12.2,13.7,.75],3.6],
  ['Master',0xffd9a0,[17,8.9,1.8],5.5],['Junior',0xffd9a0,[16.8,2.2,1.8],5],['Dining',0xffdfb0,[13,7.3,2],5.5]];
const ease=(t:number)=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const ca=new THREE.Color(),cb=new THREE.Color();
const COLORS=new Set(['voidInner','voidOuter','sunColor','hemiSky','hemiGround','rimColor','skyTop','skyLow']);
function blend(a:MoodSpec,b:MoodSpec,t:number):MoodSpec{
  const out:any={};
  for(const k of Object.keys(b) as (keyof MoodSpec)[]){const x=a[k] as any,y=b[k] as any;
    out[k]=COLORS.has(k)?ca.setHex(x).lerp(cb.setHex(y),t).getHex():Array.isArray(y)?y.map((v:number,i:number)=>x[i]+(v-x[i])*t):x+(y-x)*t;}
  return out;}
export class LightingRig{
  mood:Mood='GOLDEN';lampsOn=true;sunHour:number|null=null;
  readonly sky;readonly sun=new THREE.DirectionalLight();readonly hemi=new THREE.HemisphereLight();readonly rim=new THREE.DirectionalLight();
  points:THREE.PointLight[]=[];onBlend?:(s:MoodSpec)=>void;
  private cur:MoodSpec=MOODS.GOLDEN;private from:MoodSpec=MOODS.GOLDEN;private t=1;
  private lamp=1;private lampFrom=1;private lampT=1;private inWalk=false;private backdrop=new VoidBackdrop();
  constructor(private renderer:THREE.WebGLRenderer,private scene:THREE.Scene){
    const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(renderer),.04).texture;pm.dispose();
    scene.background=this.backdrop.texture;
    const s=this.sun;s.castShadow=true;s.shadow.mapSize.setScalar(innerWidth<768?2048:4096);
    Object.assign(s.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:2,far:48});
    s.shadow.bias=-.00035;s.shadow.normalBias=.025;s.shadow.radius=2.4;
    s.target.position.set(0,0,-.6);scene.add(s,s.target,this.hemi,this.rim);
    for(const[name,color,[x,y,z],dist]of POINTS){const p=new THREE.PointLight(color,0,dist,1.8);
      p.name='Accent_'+name;p.position.set(x-10,z,6.9-y);this.points.push(p);scene.add(p);}
    this.sky=createSky();this.sky.visible=false;scene.add(this.sky);this.apply();}
  get pointLightCount(){return this.points.length;}
  get transitioning(){return this.t<1;}
  /** walk mode swaps the void for a sky with a distant skyline and steps exposure down slightly */
  setSkyVisible(on:boolean){this.inWalk=on;this.sky.visible=on;this.apply();}
  setLamps(on:boolean){this.lampsOn=on;this.lampFrom=this.lamp;this.lampT=0;}
  setSunHour(h:number|null){this.sunHour=h===null?null:THREE.MathUtils.clamp(h,6,22);this.apply();requestShadows();}
  setMood(m:Mood,instant=false){
    if(m===this.mood&&this.t>=1&&this.sunHour===null)return;
    this.from=this.withSun(this.cur);this.sunHour=null;this.mood=m;this.t=instant?1:0;if(instant){this.cur=MOODS[m];this.apply();requestShadows();}}
  /** sun hour overrides the key light, sky and ambience of the current mood */
  private withSun(s:MoodSpec):MoodSpec{
    if(this.sunHour===null)return s;
    const p=sunPositionForHour(this.sunHour),h=this.sunHour,night=THREE.MathUtils.smoothstep(h,18.6,20),low=Math.max(THREE.MathUtils.smoothstep(9,h,6.2),THREE.MathUtils.smoothstep(h,15.5,18));
    const day=blend(MOODS.DAY,MOODS.GOLDEN,THREE.MathUtils.clamp(low,0,1)),out=blend(day,MOODS.NIGHT,night);
    return{...out,sunPos:[p.x,p.y,p.z],sunI:night>=1?.5:p.intensity*(1-night)+.5*night,points:s.points,jaali:s.jaali,led:s.led,pool:s.pool};}
  update(dt:number){
    if(this.t<1){this.t=Math.min(1,this.t+dt/1.1);this.cur=blend(this.from,MOODS[this.mood],ease(this.t));requestShadows();}
    else if(this.lampT>=1)return;
    if(this.lampT<1){this.lampT=Math.min(1,this.lampT+dt/.5);this.lamp=this.lampFrom+((this.lampsOn?1:0)-this.lampFrom)*ease(this.lampT);}
    this.apply();}
  private apply(){
    const s=this.withSun(this.cur),k=this.lamp;
    // looking out over a bright sky: step down; indoors the ceiling blocks the sun, so ambience rises
    this.renderer.toneMappingExposure=s.exposure*(this.inWalk?.96:1);
    setEnvIntensityScale(s.env/MOODS.GOLDEN.env*(this.inWalk?1.25:1));
    this.sun.color.setHex(s.sunColor);this.sun.intensity=s.sunI;this.sun.position.set(...s.sunPos);
    this.hemi.color.setHex(s.hemiSky);this.hemi.groundColor.setHex(s.hemiGround);this.hemi.intensity=s.hemiI*(this.inWalk?1.7:1);
    this.rim.color.setHex(s.rimColor);this.rim.intensity=s.rimI;this.rim.position.set(...s.rimPos);
    this.points.forEach((p,i)=>p.intensity=s.points[i]*k*(this.inWalk?1.25:1));
    setEmissiveMood(s.jaali*(.04+.96*k),s.led*(.03+.97*k),s.pool*(.05+.95*k));
    this.backdrop.set(s.voidInner,s.voidOuter,this.renderer.toneMappingExposure);
    const u=(this.sky.material as THREE.ShaderMaterial).uniforms;
    u.top.value.setHex(s.skyTop);u.low.value.setHex(s.skyLow);u.city.value=s.city;u.sunDir.value.set(...s.sunPos).normalize();u.sunCol.value.setHex(s.sunColor);
    document.body.style.background=`#${ca.setHex(s.voidOuter).getHexString()}`;
    this.onBlend?.(s);}
}
