import * as THREE from 'three';
/** Part 4: single source of truth Blender (x 0..20, y 0..15) -> Three world.
 * apartmentRoot offset is (-10,0,6.9): world=(bx-10, bz, 6.9-by). North=-Z. */
import {CELLS,PLAN,type CellDef} from '../data/layout';
export {CELLS,type CellDef};
export const blenderToWorld=(bx:number,by:number,bz=0)=>new THREE.Vector3(bx-10,bz,6.9-by);
export const worldToBlender=(p:THREE.Vector3)=>({bx:p.x+10,by:6.9-p.z,bz:p.y});
export function getCell(id:string){return CELLS.find(c=>c.id===id);}
export function getCellWorldBounds(id:string){
  const c=getCell(id); if(!c)return null;
  const min=blenderToWorld(c.x0,c.y1,0),max=blenderToWorld(c.x1,c.y0,0);
  return{cell:c,min,max,center:min.clone().add(max).multiplyScalar(.5),
    width:c.x1-c.x0,depth:c.y1-c.y0};}
export function getApartmentBounds(){
  return{min:blenderToWorld(0,PLAN.depth,0),max:blenderToWorld(PLAN.width,0,0),
    center:blenderToWorld(PLAN.width/2,PLAN.depth/2,0),width:PLAN.width,depth:PLAN.depth};}
export const dimsLabel=(c:CellDef)=>{
  const w=c.x1-c.x0,d=c.y1-c.y0,ft=(m:number)=>Math.round(m*3.28084);
  return `${w.toFixed(1)} × ${d.toFixed(1)} m (${ft(w)}' × ${ft(d)}')`;};
