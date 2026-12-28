import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {setEmissiveMood,setEnvIntensityScale} from '../materials/materialLibrary';
/** Part 3 Day/Golden/Night rig + RoomEnvironment IBL. GOLDEN default. */
export type Mood='DAY'|'GOLDEN'|'NIGHT';
interface MoodSpec{voidInner:string;voidOuter:string;exposure:number;env:number;
  sunColor:number;sunI:number;sunPos:[number,number,number];
  hemiSky:number;hemiGround:number;hemiI:number;rimColor:number;rimI:number;rimPos:[number,number,number];
  points:number[];jaali:number;led:number;pool:number;gtao:number;bloom:number;bloomThreshold:number}
export const MOODS:Record<Mood,MoodSpec>={
  DAY:{voidInner:'#334d66',voidOuter:'#1b2b3b',exposure:1.12,env:.85,sunColor:0xfff6e8,sunI:2.8,sunPos:[8,22,10],
    hemiSky:0xdce9f5,hemiGround:0x9c8c78,hemiI:.9,rimColor:0xe8f1fa,rimI:.45,rimPos:[14,11,-14],
    points:[.3,.6,0,.3,.2,.2],jaali:.25,led:.15,pool:.15,gtao:.52,bloom:0,bloomThreshold:1.25},
  GOLDEN:{voidInner:'#2c4359',voidOuter:'#1a2a3b',exposure:1.04,env:.68,sunColor:0xffd79e,sunI:2.65,sunPos:[-14,15,12],
    hemiSky:0xc8d8eb,hemiGround:0x70563c,hemiI:.62,rimColor:0xd4e2f2,rimI:.58,rimPos:[14,10,-14],
    points:[1.8,2.4,1.6,1.8,1.4,1.2],jaali:.75,led:.85,pool:.9,gtao:.62,bloom:.1,bloomThreshold:1.25},
  NIGHT:{voidInner:'#162230',voidOuter:'#090e15',exposure:.94,env:.32,sunColor:0x7da2cf,sunI:.55,sunPos:[-12,16,-10],
    hemiSky:0x2c4159,hemiGround:0x221912,hemiI:.28,rimColor:0x4c6b94,rimI:.4,rimPos:[14,11,-12],
    points:[4.2,5,4.8,4.4,3.8,3.6],jaali:1.55,led:1.8,pool:2.2,gtao:.7,bloom:.22,bloomThreshold:1.05}};
// world coords: apartment centred origin (Blender x-10, -(y-6.9))
const POINT_DEFS:[string,number,[number,number,number],number][]=[
  ['Foyer',0xffcf8a,[-0.2,1.6,4.4],5.5],['Puja',0xffbe6b,[-2.2,1.4,4.6],4],
  ['LivingCove',0xffdfb0,[0.3,1.8,-0.5],10],['KitchenIsland',0xffe3ba,[-5.9,1.7,4.6],7],
  ['GamingRGB',0x8866ff,[-4.2,1.3,-2.6],4.5],['PoolGlow',0x45d2f2,[1.9,0.7,-5.4],5.5]];
export class LightingRig{
  mood:Mood='GOLDEN'; sun:THREE.DirectionalLight; hemi:THREE.HemisphereLight; rim:THREE.DirectionalLight;
  points:THREE.PointLight[]=[]; private from:MoodSpec; private to:MoodSpec; private t=1;
  onMoodChange?:(m:Mood,s:MoodSpec)=>void;
  constructor(private renderer:THREE.WebGLRenderer,private scene:THREE.Scene){
    const pmrem=new THREE.PMREMGenerator(renderer);
    scene.environment=pmrem.fromScene(new RoomEnvironment(renderer),.04).texture;
    scene.background=new THREE.Color(MOODS.GOLDEN.voidOuter);
    this.sun=new THREE.DirectionalLight(0xffd79e,2.65);this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(2048,2048);
    Object.assign(this.sun.shadow.camera,{left:-14,right:14,top:11,bottom:-11,near:4,far:48});
    this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.025;this.sun.shadow.radius=2.5;
    this.hemi=new THREE.HemisphereLight(0xc8d8eb,0x70563c,.62);
    this.rim=new THREE.DirectionalLight(0xd4e2f2,.58);
    scene.add(this.sun,this.hemi,this.rim);
    for(const[name,color,pos,dist]of POINT_DEFS){
      const p=new THREE.PointLight(color,1,dist,2);p.name='Accent_'+name;p.position.set(...pos);
      p.castShadow=false;this.points.push(p);scene.add(p);}
    this.from=this.to=MOODS.GOLDEN;this.apply(MOODS.GOLDEN,MOODS.GOLDEN,1);}
  setMood(mood:Mood){if(mood===this.mood&&this.t>=1)return;
    this.from=this.snapshot();this.to=MOODS[mood];this.mood=mood;this.t=0;
    this.onMoodChange?.(mood,this.to);}
  private snapshot():MoodSpec{ // current interpolated values as start
    const a=this.from,b=this.to,t=ease(Math.min(this.t,1)),L=(x:number,y:number)=>x+(y-x)*t;
    return{...b,exposure:L(a.exposure,b.exposure),env:L(a.env,b.env),sunI:L(a.sunI,b.sunI),
      hemiI:L(a.hemiI,b.hemiI),rimI:L(a.rimI,b.rimI),points:a.points.map((p,i)=>L(p,b.points[i])),
      jaali:L(a.jaali,b.jaali),led:L(a.led,b.led),pool:L(a.pool,b.pool),
      sunPos:a.sunPos.map((p,i)=>L(p,b.sunPos[i])) as [number,number,number]};}
  update(dt:number){if(this.t<1){this.t=Math.min(1,this.t+dt/.45);this.apply(this.from,this.to,ease(this.t));}}
  private apply(a:MoodSpec,b:MoodSpec,t:number){
    const L=(x:number,y:number)=>x+(y-x)*t;
    this.renderer.toneMappingExposure=L(a.exposure,b.exposure);
    setEnvIntensityScale(L(a.env,b.env)/MOODS.GOLDEN.env);
    this.sun.color.setHex(a.sunColor).lerp(new THREE.Color(b.sunColor),t);
    this.sun.intensity=L(a.sunI,b.sunI);
    this.sun.position.set(L(a.sunPos[0],b.sunPos[0]),L(a.sunPos[1],b.sunPos[1]),L(a.sunPos[2],b.sunPos[2]));
    this.hemi.color.setHex(a.hemiSky).lerp(new THREE.Color(b.hemiSky),t);
    this.hemi.groundColor.setHex(a.hemiGround).lerp(new THREE.Color(b.hemiGround),t);
    this.hemi.intensity=L(a.hemiI,b.hemiI);
    this.rim.color.setHex(a.rimColor).lerp(new THREE.Color(b.rimColor),t);
    this.rim.intensity=L(a.rimI,b.rimI);this.rim.position.set(...b.rimPos);
    this.points.forEach((p,i)=>p.intensity=L(a.points[i],b.points[i]));
    setEmissiveMood(L(a.jaali,b.jaali),L(a.led,b.led),L(a.pool,b.pool));
    const inner=new THREE.Color(a.voidInner).lerp(new THREE.Color(b.voidInner),t);
    const outer=new THREE.Color(a.voidOuter).lerp(new THREE.Color(b.voidOuter),t);
    (this.scene.background as THREE.Color).copy(outer);
    document.body.style.background=`radial-gradient(ellipse at 50% 42%, #${inner.getHexString()} 0%, #${outer.getHexString()} 100%)`;}
  get pointLightCount(){return this.points.length;}
}
const ease=(t:number)=>1-Math.pow(1-t,3);
