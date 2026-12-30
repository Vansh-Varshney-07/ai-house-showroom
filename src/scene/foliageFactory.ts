import * as THREE from 'three';
import {markFurniture} from '../camera/occupancy';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
/** Part 8.5: organic procedural plants replacing green cylinder proxies.
 *  3 prototypes (olive/ficus tree, areca palm, hedge trough) built from
 *  instanced alpha leaf cards + merged pots/trunks: ~6 draw calls total.
 *  Wind sway via vertex-shader displacement (ambientMotion ticks time). */
let windUniform={value:0};
export function tickFoliageWind(t:number,reduced:boolean){
  windUniform.value=reduced?0:t;}
function sprigTexture(palm=false){
  const c=document.createElement('canvas');c.width=c.height=128;
  const x=c.getContext('2d')!;x.clearRect(0,0,128,128);
  const tones=['#5d7650','#728a5e','#4d6544','#8a9c70'];
  let seed=palm?7:3;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  if(palm){ // serrated frond: central rib + leaflets
    x.strokeStyle='#3d5c33';x.lineWidth=3;x.beginPath();
    x.moveTo(64,126);x.quadraticCurveTo(60,64,64,4);x.stroke();
    for(let i=0;i<26;i++){const t=i/26,y=118-t*108,len=8+Math.sin(t*Math.PI)*46;
      x.strokeStyle=tones[i%4];x.lineWidth=2.4;
      x.beginPath();x.moveTo(64,y);x.quadraticCurveTo(64-len*.6,y-6,64-len,y-14);x.stroke();
      x.beginPath();x.moveTo(64,y);x.quadraticCurveTo(64+len*.6,y-6,64+len,y-14);x.stroke();}
  }else{ // olive sprig: stem + oval leaves
    x.strokeStyle='#4a3a28';x.lineWidth=2.5;x.beginPath();
    x.moveTo(64,126);x.quadraticCurveTo(58,64,66,6);x.stroke();
    for(let i=0;i<34;i++){const t=rnd(),y=118-t*108,side=rnd()>.5?1:-1;
      const lx=64+side*(6+rnd()*34),ang=side*(0.5+rnd()*0.7);
      x.save();x.translate(lx,y);x.rotate(ang);
      x.fillStyle=tones[Math.floor(rnd()*4)];
      x.beginPath();x.ellipse(0,0,5+rnd()*4,13+rnd()*8,0,0,Math.PI*2);x.fill();
      x.restore();}
  }
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;return tex;}
function leafMaterial(palm=false){
  const m=new THREE.MeshStandardMaterial({map:sprigTexture(palm),
    alphaTest:.42,side:THREE.DoubleSide,roughness:0.55,envMapIntensity:.3});
  m.onBeforeCompile=sh=>{sh.uniforms.uWind=windUniform;
    sh.vertexShader='uniform float uWind;\n'+sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         float swayPh=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3;
         float swayAmt=smoothstep(0.4,2.2,instanceMatrix[3][1]);
         transformed.x+=sin(uWind*1.3+swayPh)*0.035*swayAmt;
         transformed.z+=cos(uWind*1.05+swayPh)*0.028*swayAmt;
       #endif`);};
  return m;}
interface PlantSpec{kind:'olive'|'palm'|'hedge';x:number;y:number;s?:number;rot?:number;len?:number}
// Blender coords (x, y); group children use x, z=-y like baseShell
const PLANTS:PlantSpec[]=[
  // garden deck off bedroom 3
  {kind:'olive',x:0.6,y:13.05,s:0.95},{kind:'palm',x:3.35,y:13.1,s:0.9},{kind:'olive',x:6.15,y:13.05,s:0.9},{kind:'palm',x:0.55,y:11.05,s:0.85},
  // master decks
  {kind:'olive',x:14.95,y:13.1,s:0.95},{kind:'palm',x:16.9,y:13.15,s:0.85},{kind:'olive',x:19.5,y:13.1,s:0.95},
  {kind:'hedge',x:19.74,y:9.9,len:2.2,rot:Math.PI/2},
  // junior balcony
  {kind:'hedge',x:19.74,y:2.3,len:2.4,rot:Math.PI/2},
  // pool deck corners
  {kind:'olive',x:7.15,y:11.25,s:0.9},{kind:'palm',x:14.02,y:12.05,s:0.8},{kind:'hedge',x:8.45,y:14.82,len:2.6},
  // interior: living corners by the glass, gallery and passage
  {kind:'olive',x:7.55,y:9.6,s:0.8},{kind:'olive',x:13.75,y:9.6,s:0.82},{kind:'olive',x:6.15,y:6.3,s:0.75},{kind:'palm',x:0.6,y:6.3,s:0.75}];
export function buildOrganicFoliage(){
  const g=new THREE.Group();g.name='part85_organic_foliage';
  let seed=12345;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const leafMats:THREE.Matrix4[]=[],palmMats:THREE.Matrix4[]=[];
  const potGeos:THREE.BufferGeometry[]=[],terraGeos:THREE.BufferGeometry[]=[];
  const trunkGeos:THREE.BufferGeometry[]=[],soilGeos:THREE.BufferGeometry[]=[];
  const dummy=new THREE.Object3D();
  const pushGeo=(arr:THREE.BufferGeometry[],geo:THREE.BufferGeometry,
      x:number,y:number,z:number,ry=0,sx=1,sy=1,sz=1)=>{
    const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),
      new THREE.Vector3(sx,sy,sz));
    geo.applyMatrix4(m);arr.push(geo);};
  const branch=(x:number,y:number,z:number,dx:number,dy:number,dz:number,r:number)=>{
    const len=Math.hypot(dx,dy,dz);
    const geo=new THREE.CylinderGeometry(r*.55,r,len,7);
    const mid=new THREE.Vector3(x+dx/2,y+dy/2,z+dz/2);
    const quat=new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0,1,0),new THREE.Vector3(dx,dy,dz).normalize());
    geo.applyMatrix4(new THREE.Matrix4().compose(mid,quat,new THREE.Vector3(1,1,1)));
    trunkGeos.push(geo);};
  const leafCluster=(cx:number,cy:number,cz:number,rad:number,count:number,palm=false)=>{
    for(let i=0;i<count;i++){
      const th=rnd()*Math.PI*2,ph=Math.acos(2*rnd()-1),rr=rad*(0.45+rnd()*0.55);
      dummy.position.set(cx+rr*Math.sin(ph)*Math.cos(th),
        cy+rr*Math.cos(ph)*0.78,cz+rr*Math.sin(ph)*Math.sin(th));
      dummy.rotation.set(rnd()*Math.PI,rnd()*Math.PI,rnd()*Math.PI);
      const s=(palm?0.58:0.28)+rnd()*0.2;dummy.scale.set(s,s,s);
      dummy.updateMatrix();
      (palm?palmMats:leafMats).push(dummy.matrix.clone());}};
  for(const p of PLANTS){
    const s=p.s??1,z=-p.y;
    if(p.kind==='hedge'){
      const len=p.len??2,rot=p.rot??0;markFurniture('planter',new THREE.BoxGeometry(len,.6,.42).rotateY(rot).translate(p.x,.3,z));
      pushGeo(potGeos,new THREE.BoxGeometry(len,0.34,0.42),p.x,0.17,z,rot);
      pushGeo(soilGeos,new THREE.BoxGeometry(len-0.06,0.05,0.36),p.x,0.35,z,rot);
      const n=Math.floor(len*17);
      for(let i=0;i<n;i++){const t=(i/(n-1)-0.5)*(len-0.25);
        const lx=p.x+Math.cos(rot)*t,lz=z-Math.sin(rot)*t;
        dummy.position.set(lx+(rnd()-.5)*.16,0.48+rnd()*0.18,lz+(rnd()-.5)*.2);
        dummy.rotation.set(rnd()*Math.PI,rnd()*Math.PI,rnd()*Math.PI);
        const sc=0.24+rnd()*0.16;dummy.scale.set(sc,sc,sc);dummy.updateMatrix();
        leafMats.push(dummy.matrix.clone());}
      continue;}
    markFurniture('planter',new THREE.CylinderGeometry(.34*s,.27*s,.6,12).translate(p.x,.3,z));
    const terra=p.kind==='olive'&&rnd()>.5;
    // beveled planter: tapered cylinder + lip + soil + pebbles
    pushGeo(terra?terraGeos:potGeos,
      new THREE.CylinderGeometry(0.34*s,0.27*s,0.52*s,18),p.x,0.26*s,z);
    pushGeo(terra?terraGeos:potGeos,
      new THREE.CylinderGeometry(0.37*s,0.37*s,0.07*s,18),p.x,0.53*s,z);
    pushGeo(soilGeos,new THREE.CylinderGeometry(0.32*s,0.32*s,0.05*s,18),p.x,0.55*s,z);
    for(let i=0;i<7;i++){const a=rnd()*Math.PI*2,r=rnd()*0.24*s;
      pushGeo(soilGeos,new THREE.SphereGeometry(0.035*s,7,5),
        p.x+Math.cos(a)*r,0.58*s,z+Math.sin(a)*r,0,1,0.55,1);}
    if(p.kind==='olive'){
      // multi-stem branching trunk + layered canopy clusters
      const tops:[number,number,number][]=[];
      const limbs=3+Math.floor(rnd()*3);
      for(let i=0;i<limbs;i++){const a=(i/limbs)*Math.PI*2+rnd();
        const lean=0.22+rnd()*0.22,h=(0.82+rnd()*0.32)*s;
        const tx=p.x+Math.cos(a)*lean*s,tz=z+Math.sin(a)*lean*s;
        branch(p.x,0.5*s,z,Math.cos(a)*lean*s*0.5,h*0.55,Math.sin(a)*lean*s*0.5,0.05*s);
        branch(p.x+Math.cos(a)*lean*s*0.5,0.5*s+h*0.55,z+Math.sin(a)*lean*s*0.5,
          Math.cos(a)*lean*s*0.5,h*0.45,Math.sin(a)*lean*s*0.5,0.032*s);
        tops.push([tx,0.5*s+h,tz]);}
      for(const[tx,ty,tz]of tops)leafCluster(tx,ty+0.14*s,tz,0.33*s,24);
      leafCluster(p.x,1.48*s,z,0.4*s,36); // olive total ~1.6-2.0m
    }else{ // palm: short trunk + arching fronds
      branch(p.x,0.5*s,z,0.06*s,0.58*s,0.03*s,0.05*s);
      for(let i=0;i<12;i++){const a=(i/12)*Math.PI*2+rnd()*0.4;
        dummy.position.set(p.x+Math.cos(a)*0.3*s,1.28*s,z+Math.sin(a)*0.3*s);
        dummy.rotation.set(Math.sin(a)*0.85,a,Math.cos(a)*0.85);
        const sc=0.72*s;dummy.scale.set(sc,sc,sc);dummy.updateMatrix();
        palmMats.push(dummy.matrix.clone());}
      leafCluster(p.x,1.12*s,z,0.27*s,16,true);
    }
  }
  const merged=(geos:THREE.BufferGeometry[],mat:THREE.Material,name:string)=>{
    if(!geos.length)return;
    const geo=mergeGeometries(geos,false);if(!geo)return;
    const m=new THREE.Mesh(geo,mat);m.name=name;
    m.castShadow=m.receiveShadow=true;g.add(m);};
  merged(potGeos,new THREE.MeshStandardMaterial({color:0x8d8579,roughness:.88,envMapIntensity:.25}),
    'part85_planters_charcoal');
  merged(terraGeos,new THREE.MeshStandardMaterial({color:0xb07a58,roughness:.86,envMapIntensity:.28}),
    'part85_planters_terracotta');
  merged(trunkGeos,new THREE.MeshStandardMaterial({color:0x5a4332,roughness:.92,envMapIntensity:.2}),
    'part85_trunks');
  merged(soilGeos,new THREE.MeshStandardMaterial({color:0x2d2219,roughness:1,envMapIntensity:.12}),
    'part85_soil_pebbles');
  const instanced=(mats:THREE.Matrix4[],palm:boolean,name:string)=>{
    const geo=new THREE.PlaneGeometry(1,1);
    const im=new THREE.InstancedMesh(geo,leafMaterial(palm),mats.length);
    mats.forEach((m,i)=>im.setMatrixAt(i,m));
    im.name=name;im.castShadow=true;im.receiveShadow=false;
    im.instanceMatrix.needsUpdate=true;g.add(im);};
  instanced(leafMats,false,'part85_leaf_cards');
  instanced(palmMats,true,'part85_palm_fronds');
  return g;
}
