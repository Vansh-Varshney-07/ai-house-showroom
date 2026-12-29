import * as THREE from 'three';
import {blenderToWorld,getCellWorldBounds} from './worldCoords';
export interface Preset{id:string;label:string;mode:'PERSP'|'ORTHO';
  pos:THREE.Vector3;target:THREE.Vector3;fov:number;hud?:boolean}
const P=(id:string,label:string,anchor:[number,number,number],
  off:[number,number,number],fov=38,hud=true):Preset=>{
  const target=blenderToWorld(...anchor);
  return{id,label,mode:'PERSP',target,pos:target.clone().add(new THREE.Vector3(...off)),fov,hud};};
/** 9 HUD presets in panel order (spec anchors/offsets; isometric keeps Part1-3 hero framing). */
export const PRESETS:Preset[]=[
 {id:'top-down',label:'Top-Down 2D Plan',mode:'ORTHO',fov:34,hud:true,
  target:new THREE.Vector3(0.8,0,0.02),pos:new THREE.Vector3(0.8,30,0.03)},
 {id:'isometric',label:'Isometric Cutaway',mode:'PERSP',fov:35,hud:true,
  pos:new THREE.Vector3(-6.8,17,26),target:new THREE.Vector3(0.8,0,-0.6)},
 P('foyer','Foyer Entrance',[9.45,1.95,0.75],[0.55,3.5,4.9],40), // SE elevated, door+mirror+console clear of panel
 P('puja','Puja Room',[7.0,3.2,0.7],[-1.2,3.4,-3.6],38), // NE puja, viewed from Drawing entry
 P('living-dining','Grand Living & Dining',[10.55,7.1,0.6],[4.6,6.2,7.8],38),
 P('deck-pool','Deck & Pool',[10.55,12.05,0.3],[5.4,5.4,6.2],38),
 P('master-suite','Master Suite',[16.8,8.8,0.6],[-4.8,5.6,5.4],40),
 P('junior-suite','Junior Suite',[16.8,2.28,0.6],[-4.4,5.2,5.6],40),
 P('kitchen','Kitchen & Pantry',[3.8,2.25,0.65],[3.4,5.2,-4.9],38), // from Drawing, entry beside Puja
 // secondary (tap-to-focus / extra panel rows kept from Part 1)
 P('bed3-gaming','Bed 3 & Gaming',[3.6,8.9,0.5],[3.4,6.4,6.6],40,false),
 P('dining-detail','Dining Detail',[12.6,7.6,0.6],[3.6,4.6,5.6],38,false),
 P('master-bath','Master Bath',[17.2,5.5,0.5],[-3.8,5.4,5.2],40,false),
 P('pantry-utility','Pantry & Utility',[1.9,2.3,0.6],[4.6,5.2,5.0],40,false),
 P('baths-closets','Baths & Closets',[12.95,2.75,0.45],[-1.4,6.8,5.2],40,false), // Room1/2/3 triad
];
export const presetById=(id:string)=>PRESETS.find(p=>p.id===id);
export const presetByLabel=(label:string)=>PRESETS.find(p=>p.label===label);
/** Generic fit for any cell: 3/4 polar ~46deg, distance from bounding sphere. */
export function fitCellPreset(cellId:string,padding=1.35):Preset{
  const b=getCellWorldBounds(cellId);
  if(!b)return PRESETS[1];
  const r=Math.hypot(b.width,b.depth)/2,fov=40;
  const dist=Math.max(4.5,(r*padding)/Math.tan(THREE.MathUtils.degToRad(fov/2))*0.72);
  const dir=new THREE.Vector3(0.55,0.95,0.85).normalize();
  return{id:'cell-'+cellId,label:b.cell.name,mode:'PERSP',fov,
    target:b.center.clone().setY(0.4),pos:b.center.clone().add(dir.multiplyScalar(dist))};}
export const CELL_PRESET:Record<string,string>={
  Drawing:'living-dining',DrawingWest:'living-dining',EntranceFoyer:'foyer',
  KitchenBlock:'kitchen',KitchenUtility:'kitchen',PujaRoom:'puja',DeckPool:'deck-pool',Bedroom1:'master-suite',
  Bedroom2:'junior-suite',Bed3Block:'bed3-gaming',Dressing:'baths-closets',
  WardrobeSouth:'baths-closets',WashroomSouth:'baths-closets',BathWardrobeEast:'baths-closets'};
export function presetForCell(cellId:string):Preset{
  const id=CELL_PRESET[cellId];
  return id?presetById(id)!:fitCellPreset(cellId);}
