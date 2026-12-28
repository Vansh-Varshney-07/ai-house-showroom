import * as THREE from 'three';
/** Blender: +X East, +Y North, +Z Up. Three/glTF: +Y Up, North = -Z. */
export const toThreePos=(x:number,y:number,z:number)=>new THREE.Vector3(x,z,-y);
export const toThreeRotY=(rotZDeg:number)=>THREE.MathUtils.degToRad(rotZDeg);
export const APARTMENT_OFFSET=new THREE.Vector3(-10,0,6.9);
export function alignBoxToFootprint(obj:THREE.Object3D,w:number,d:number,h:number){
  const box=new THREE.Box3().setFromObject(obj);const size=box.getSize(new THREE.Vector3());
  if(size.x>0&&size.y>0&&size.z>0)obj.scale.multiply(new THREE.Vector3(w/size.x,h/size.y,d/size.z));
  return obj;
}
