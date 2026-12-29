import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {setEmissiveMood,setEnvIntensityScale} from '../materials/materialLibrary';
import {sunPositionForHour,lightingConfig} from './lightingConfig';
/** Part 3 Day/Golden/Night rig + RoomEnvironment IBL. GOLDEN default. */
export type Mood='DAY'|'GOLDEN'|'NIGHT';
interface MoodSpec{voidInner:string;voidOuter:string;exposure:number;env:number;
  sunColor:number;sunI:number;sunPos:[number,number,number];
  hemiSky:number;hemiGround:number;hemiI:number;rimColor:number;rimI:number;rimPos:[number,number,number];
  points:number[];jaali:number;led:number;pool:number;gtao:number;bloom:number;bloomThreshold:number;bloomRadius:number}
export const MOODS:Record<Mood,MoodSpec>={
  // Part 5 look-dev hotfix: lower exposure/IBL, no #FFFFFF clipping, bloom emitters only
  DAY:{voidInner:'#334d66',voidOuter:'#1b2b3b',exposure:.92,env:.55,sunColor:0xfff2de,sunI:2.0,sunPos:[10,18,11],
    hemiSky:0xdce9f5,hemiGround:0x9c8c78,hemiI:.48,rimColor:0xe8f1fa,rimI:.35,rimPos:[14,11,-14],
    points:[.3,.6,0,.3,.2,.2],jaali:.25,led:.15,pool:.15,gtao:.52,bloom:0,bloomThreshold:1.45,bloomRadius:.35},
  GOLDEN:{voidInner:'#2c4359',voidOuter:'#1a2a3b',exposure:.88,env:.46,sunColor:0xffc174,sunI:2.25,sunPos:[-20,9.5,11], // Part8.5 golden contrast
    hemiSky:0xffdcb3,hemiGround:0x735c45,hemiI:.34,rimColor:0xd4e2f2,rimI:.35,rimPos:[14,10,-14],
    points:[1.0,1.4,.8,1.0,.8,.7],jaali:.75,led:.85,pool:.9,gtao:.62,bloom:.04,bloomThreshold:1.45,bloomRadius:.35},
  NIGHT:{voidInner:'#162230',voidOuter:'#090e15',exposure:.86,env:.24,sunColor:0x729ad0,sunI:.42,sunPos:[-12,16,-10],
    hemiSky:0x2c4159,hemiGround:0x221912,hemiI:.24,rimColor:0x4c6b94,rimI:.32,rimPos:[14,11,-12],
    points:[3.6,4.3,4.1,3.8,3.3,3.1],jaali:1.55,led:1.8,pool:2.2,gtao:.7,bloom:.18,bloomThreshold:1.18,bloomRadius:.42}};
// world coords: apartment centred origin (Blender x-10, -(y-6.9))
const POINT_DEFS:[string,number,[number,number,number],number][]=[
  ['Foyer',0xffcf8a,[-0.2,1.6,4.4],5.5],['Puja',0xffbe6b,[-3.0,1.4,3.7],4],
  ['LivingCove',0xffdfb0,[0.3,1.8,-0.5],10],['KitchenIsland',0xffe3ba,[-5.9,1.7,4.6],7],
  ['GamingRGB',0x8866ff,[-4.2,1.3,-2.6],4.5],['PoolGlow',0x45d2f2,[1.9,0.7,-5.4],5.5]];
export class LightingRig{
  mood:Mood='GOLDEN'; lampsOn=true; sunHour:number|null=null; sky!:THREE.Mesh; sun:THREE.DirectionalLight; hemi:THREE.HemisphereLight; rim:THREE.DirectionalLight;
  points:THREE.PointLight[]=[]; private from:MoodSpec; private to:MoodSpec; private t=1;
  onMoodChange?:(m:Mood,s:MoodSpec)=>void;
  constructor(private renderer:THREE.WebGLRenderer,private scene:THREE.Scene){
    const pmrem=new THREE.PMREMGenerator(renderer);
    scene.environment=pmrem.fromScene(new RoomEnvironment(renderer),.04).texture;
    scene.background=new THREE.Color(MOODS.GOLDEN.voidOuter);
    this.sun=new THREE.DirectionalLight(0xffc174,2.25);this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(2048,2048); // Part8.5 spec 2048 (4096 stalls software GL)
    Object.assign(this.sun.shadow.camera,{left:-14,right:14,top:11,bottom:-11,near:4,far:48});
    this.sun.shadow.bias=-.00025;this.sun.shadow.normalBias=.02;this.sun.shadow.radius=1.6;
    this.hemi=new THREE.HemisphereLight(0xffdcb3,0x735c45,.34);
    this.rim=new THREE.DirectionalLight(0xd4e2f2,.35);
    scene.add(this.sun,this.hemi,this.rim);
    for(const[name,color,pos,dist]of POINT_DEFS){
      const p=new THREE.PointLight(color,1,dist,2);p.name='Accent_'+name;p.position.set(...pos);
      p.castShadow=false;this.points.push(p);scene.add(p);}
    // procedural sky dome, visible only in walk/eye-level (setSkyVisible)
    const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
      uniforms:{top:{value:new THREE.Color(0x7fb2dd)},bottom:{value:new THREE.Color(0xe8eef2)}},
      vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform vec3 top;uniform vec3 bottom;varying vec3 vP;void main(){float h=clamp(normalize(vP).y*1.6+.25,0.,1.);gl_FragColor=vec4(mix(bottom,top,h),1.);}'});
    this.sky=new THREE.Mesh(new THREE.SphereGeometry(90,24,12),skyMat);
    this.sky.visible=false;this.sky.name='SkyDome';scene.add(this.sky);
    this.from=this.to=MOODS.GOLDEN;this.apply(MOODS.GOLDEN,MOODS.GOLDEN,1);}
  setSkyVisible(on:boolean){this.sky.visible=on;
    if(on)this.renderer.toneMappingExposure*=0.94;}
  setLamps(on:boolean){this.lampsOn=on;this.apply(this.snapshot(),this.to,1);}
  setSunHour(hour:number|null){this.sunHour=hour===null?null:Math.max(6,Math.min(22,hour));
    this.apply(this.snapshot(),this.to,1);}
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
    if(!this.lampsOn){this.points.forEach(p=>p.intensity=0);
      setEmissiveMood(0.03,0.02,0.02);}
    if(this.sunHour!==null){const sp=sunPositionForHour(this.sunHour);
      this.sun.position.set(sp.x,sp.y,sp.z);this.sun.intensity=sp.intensity;
      this.sun.color.setHex(sp.warm?0xffc174:0xfff2de);
      const u=(this.sky.material as THREE.ShaderMaterial).uniforms;
      u.top.value.setHex(sp.warm?0x8fb6d9:0x6fa8dc);
      u.bottom.value.setHex(sp.warm?0xf2d9b8:0xe8eef2);}
    document.body.style.background=`radial-gradient(ellipse at 50% 42%, #${inner.getHexString()} 0%, #${outer.getHexString()} 100%)`;}
  get pointLightCount(){return this.points.length;}
}
const ease=(t:number)=>1-Math.pow(1-t,3);
