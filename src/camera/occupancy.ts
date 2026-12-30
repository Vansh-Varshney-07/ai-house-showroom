import * as THREE from 'three';
/** 0.1 m floor grid of real furniture. Each loaded triangle between shin and head height is rasterised,
 *  so joined meshes (island + counter in one node) block exactly where they stand and nowhere else. */
export const GRID={w:200,h:150,cell:0.1};
export const occupancy=new Uint8Array(GRID.w*GRID.h);
const IGNORE=/rug|kaleen|floor|groove|leaf|grass|fern|foliage|flower|stem|_led|^led|water|deckwest|decknorth|deckedge|curtain|runner|undermat|under_mat|seam|door_leaf|handle_|hinge_|pivot_|astragal|rebate|glide/i;
let version=0;export const occupancyVersion=()=>version;
/** geo + matrix must land in apartmentRoot space (x = plan x, z = -plan y, y = height). */
export function markFurniture(name:string,geo:THREE.BufferGeometry,matrix?:THREE.Matrix4){
  if(IGNORE.test(name))return;
  const pos=geo.attributes.position,idx=geo.index,n=idx?idx.count:pos.count;
  const v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  for(let i=0;i<n;i+=3){
    for(let k=0;k<3;k++){v[k].fromBufferAttribute(pos,idx?idx.getX(i+k):i+k);if(matrix)v[k].applyMatrix4(matrix);}
    if(Math.max(v[0].y,v[1].y,v[2].y)<0.16||Math.min(v[0].y,v[1].y,v[2].y)>1.5)continue;
    const len=Math.max(v[0].distanceTo(v[1]),v[1].distanceTo(v[2]),v[2].distanceTo(v[0]));
    const steps=Math.min(80,Math.max(1,Math.ceil(len/0.07)));
    for(let a=0;a<=steps;a++)for(let b=0;b<=steps-a;b++){
      const p=a/steps,q=b/steps,r=1-p-q,y=v[0].y*p+v[1].y*q+v[2].y*r;
      if(y<0.16||y>1.5)continue;
      const cx=Math.floor((v[0].x*p+v[1].x*q+v[2].x*r)/GRID.cell),cy=Math.floor(-(v[0].z*p+v[1].z*q+v[2].z*r)/GRID.cell);
      if(cx>=0&&cy>=0&&cx<GRID.w&&cy<GRID.h)occupancy[cy*GRID.w+cx]=1;}}
  version++;}
/** true if furniture stands within r metres of the plan position */
export function occupied(bx:number,by:number,r=0){
  const c=GRID.cell,i0=Math.floor((bx-r)/c),i1=Math.floor((bx+r)/c),j0=Math.floor((by-r)/c),j1=Math.floor((by+r)/c);
  for(let j=Math.max(0,j0);j<=Math.min(GRID.h-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(GRID.w-1,i1);i++){
    if(!occupancy[j*GRID.w+i])continue;
    const dx=Math.max(i*c-bx,0,bx-(i+1)*c),dy=Math.max(j*c-by,0,by-(j+1)*c);
    if(dx*dx+dy*dy<=r*r)return true;}
  return false;}
