import * as THREE from 'three';
/** Part 7: precision bbox helpers for fitting GLB groups inside CELLS. */
export function bboxOf(obj:THREE.Object3D){obj.updateWorldMatrix(true,true);
  return new THREE.Box3().setFromObject(obj);}
export function groundToY(obj:THREE.Object3D,targetY:number){
  const b=bboxOf(obj);obj.position.y+=targetY-b.min.y;return obj;}
/** Uniform-scale + centre obj inside XZ bounds (world), grounded at minY.
 *  Returns before/after sizes in metres for audit logging. */
export function fitGroupInsideBounds(obj:THREE.Object3D,
  bounds:{minX:number;maxX:number;minZ:number;maxZ:number},
  opts:{marginM?:number;maxScale?:number;groundY?:number}={}){
  const margin=opts.marginM??0.1,before=bboxOf(obj);
  const size=before.getSize(new THREE.Vector3());
  const availX=(bounds.maxX-bounds.minX)-margin*2,availZ=(bounds.maxZ-bounds.minZ)-margin*2;
  const s=Math.min(availX/size.x,availZ/size.z,opts.maxScale??Infinity);
  obj.scale.multiplyScalar(s);
  const after=bboxOf(obj),c=after.getCenter(new THREE.Vector3());
  obj.position.x+=(bounds.minX+bounds.maxX)/2-c.x;
  obj.position.z+=(bounds.minZ+bounds.maxZ)/2-c.z;
  obj.position.y+=(opts.groundY??0)-after.min.y;
  const final=bboxOf(obj);
  return{scale:s,beforeSize:size,afterSize:final.getSize(new THREE.Vector3()),box:final};}
export function auditOverlap(a:THREE.Object3D,b:THREE.Object3D){
  const ba=bboxOf(a),bb=bboxOf(b);return ba.intersectsBox(bb)?ba.clone().intersect(bb):null;}
export const fmtBox=(b:THREE.Box3)=>
  `x ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)} y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)} z ${b.min.z.toFixed(2)}..${b.max.z.toFixed(2)}`;
