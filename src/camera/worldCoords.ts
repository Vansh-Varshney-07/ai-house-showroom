import * as THREE from 'three';
/** Part 4: single source of truth Blender (x 0..20, y 0..13.75) -> Three world.
 * apartmentRoot offset is (-10,0,6.9): world=(bx-10, bz, 6.9-by). North=-Z. */
export interface CellDef{id:string;name:string;x0:number;y0:number;x1:number;y1:number}
export const CELLS:CellDef[]=[
{id:'Bed3Block',name:'Bedroom 3 + Gaming',x0:0,y0:6.9,x1:6.7,y1:10.65},
{id:'BalconyNorthWest',name:'Garden Balcony (Bed 3)',x0:0,y0:10.65,x1:6.7,y1:13.6},
{id:'PassageWest',name:'Passage',x0:0,y0:4.1,x1:3.6,y1:6.9},
{id:'DrawingWest',name:'Grand Living & Dining',x0:3.6,y0:4.1,x1:6.7,y1:6.9},
{id:'DeckPool',name:'Deck & Pool',x0:6.7,y0:10.35,x1:14.4,y1:13.75},
{id:'Drawing',name:'Grand Living & Dining',x0:6.7,y0:4.1,x1:14.4,y1:10.35},
{id:'BalconyEastBed1',name:'Balcony (Master)',x0:19.2,y0:6.95,x1:20,y1:13.6},
{id:'BalconyNorthBed1',name:'Garden Balcony (Master)',x0:14.4,y0:10.7,x1:19.2,y1:13.6},
{id:'Bedroom1',name:'Master Suite',x0:14.4,y0:6.95,x1:19.2,y1:10.7},
{id:'BathWardrobeEast',name:'Bath & Wardrobe',x0:14.4,y0:4.1,x1:20,y1:6.95},
{id:'KitchenBlock',name:'Kitchen & Pantry',x0:0,y0:0.45,x1:5.85,y1:4.1},
{id:'KitchenUtility',name:'Utility',x0:5.85,y0:0.45,x1:8.2,y1:2.3},
{id:'PujaRoom',name:'Puja Room',x0:5.85,y0:2.3,x1:8.2,y1:4.1},
{id:'EntranceFoyer',name:'Foyer Entrance',x0:8.2,y0:0.45,x1:11.3,y1:4.1},
{id:'Dressing',name:'Dressing',x0:11.3,y0:2.3,x1:12.85,y1:4.1},
{id:'WardrobeSouth',name:'Wardrobe',x0:12.85,y0:2.3,x1:14.4,y1:4.1},
{id:'PassageSouth',name:'Passage',x0:11.3,y0:0.45,x1:12.4,y1:2.3},
{id:'WashroomSouth',name:'Washroom',x0:12.4,y0:0,x1:14.4,y1:2.3},
{id:'Bedroom2',name:'Junior Suite',x0:14.4,y0:0.45,x1:19.2,y1:4.1},
{id:'BalconyEastBed2',name:'Balcony (Junior)',x0:19.2,y0:0.45,x1:20,y1:4.1}];
export const blenderToWorld=(bx:number,by:number,bz=0)=>new THREE.Vector3(bx-10,bz,6.9-by);
export const worldToBlender=(p:THREE.Vector3)=>({bx:p.x+10,by:6.9-p.z,bz:p.y});
export function getCell(id:string){return CELLS.find(c=>c.id===id);}
export function getCellWorldBounds(id:string){
  const c=getCell(id); if(!c)return null;
  const min=blenderToWorld(c.x0,c.y1,0),max=blenderToWorld(c.x1,c.y0,0);
  return{cell:c,min,max,center:min.clone().add(max).multiplyScalar(.5),
    width:c.x1-c.x0,depth:c.y1-c.y0};}
export function getApartmentBounds(){
  return{min:blenderToWorld(0,13.75,0),max:blenderToWorld(20,0,0),
    center:blenderToWorld(10,6.875,0),width:20,depth:13.75};}
export const dimsLabel=(c:CellDef)=>{
  const w=c.x1-c.x0,d=c.y1-c.y0,ft=(m:number)=>Math.round(m*3.28084);
  return `${w.toFixed(1)} × ${d.toFixed(1)} m (${ft(w)}' × ${ft(d)}')`;};
