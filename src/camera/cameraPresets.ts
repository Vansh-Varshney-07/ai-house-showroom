import * as THREE from 'three';
import {blenderToWorld,getCellWorldBounds} from './worldCoords';
/** Camera presets. Positions are written in plan metres: [x east, y north, height]. */
export interface Preset{id:string;label:string;mode:'PERSP'|'ORTHO';pos:THREE.Vector3;target:THREE.Vector3;fov:number;hud?:boolean}
type P3=[number,number,number];
const P=(id:string,label:string,pos:P3,target:P3,fov=38,hud=true):Preset=>
  ({id,label,mode:'PERSP',pos:blenderToWorld(...pos),target:blenderToWorld(...target),fov,hud});
export const PRESETS:Preset[]=[
 {id:'top-down',label:'Top-Down 2D Plan',mode:'ORTHO',fov:34,hud:true,target:new THREE.Vector3(0.9,0,-0.6),pos:new THREE.Vector3(0.9,30,-0.59)},
 P('isometric','Isometric Cutaway',[11.35,-10.3,21.1],[11.35,6.6,0],35),
 P('foyer','Foyer Entrance',[10.5,-3.0,6.6],[10.25,2.5,.3],40),
 P('puja','Puja Room',[7.75,7.3,5.6],[6.9,3.35,.35],34),
 P('living-dining','Grand Living & Dining',[12.4,-.2,6.9],[10.6,7.0,.35],42),
 P('deck-pool','Deck & Pool',[11.6,5.4,5.4],[11,12.9,.3],42),
 P('master-suite','Master Suite',[15.2,3.4,5.4],[17.3,9.1,.4],40),
 P('junior-suite','Junior Suite',[17.0,-2.5,6.7],[17.3,2.45,.2],38),
 P('kitchen','Kitchen & Pantry',[4.3,-2.9,7.6],[4.0,2.35,.2],42),
 P('bed3-gaming','Bed 3 & Gaming',[4.2,3.2,5.8],[3.9,9.1,.3],42),
 P('baths-closets','Baths & Closets',[13.0,-2.0,8.0],[13.45,2.15,.1],36),
 // detail views used by the tour and room taps
 P('dining-detail','Dining Detail',[9.9,4.9,3.0],[13,7.4,.6],38,false),
 P('master-bath','Master Bath & Wardrobe',[17.0,1.0,7.2],[17.7,5.6,.2],38,false),
 P('pantry-utility','Pantry & Utility',[4.3,-2.6,8.0],[4.5,1.9,.1],46,false)];
export const presetById=(id:string)=>PRESETS.find(p=>p.id===id);
export const presetByLabel=(label:string)=>PRESETS.find(p=>p.label===label);
/** Fit any other cell from the south, matching the head-on dollhouse direction. */
export function fitCellPreset(cellId:string):Preset{
  const b=getCellWorldBounds(cellId);if(!b)return PRESETS[1];
  const r=Math.max(b.width*.62,b.depth*.8),fov=40,dist=Math.max(4.5,r/Math.tan(THREE.MathUtils.degToRad(fov/2))*1.15);
  return{id:'cell-'+cellId,label:b.cell.name,mode:'PERSP',fov,target:b.center.clone().setY(.3),
    pos:b.center.clone().add(new THREE.Vector3(.05,.82,.72).normalize().multiplyScalar(dist))};}
export const CELL_PRESET:Record<string,string>={Drawing:'living-dining',EntranceFoyer:'foyer',KitchenBlock:'kitchen',PujaRoom:'puja',
  DeckPool:'deck-pool',Bedroom1:'master-suite',Bedroom2:'junior-suite',Bed3Block:'bed3-gaming',Dressing:'baths-closets',WardrobeSouth:'baths-closets',
  WashroomSouth:'baths-closets',PassageSouth:'baths-closets',BathWardrobeEast:'master-bath'};
export const presetForCell=(cellId:string):Preset=>CELL_PRESET[cellId]?presetById(CELL_PRESET[cellId])!:fitCellPreset(cellId);
