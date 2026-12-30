import * as THREE from 'three';
import * as PT from './proceduralTextures';
import {registerEnvMaterial,fadeColor,type ConceptId} from './materialLibrary';
import {applyMarbleRandomness} from './randomness';
/** Part 3: 18 CELLS -> floor material, world-space metric UVs (u=x/span, v=y/span). */
export interface FloorSpec{generator:string;spanM:number;roughness:number;notes:string}
export const FLOOR_SPECS:Record<string,FloorSpec>={
  Drawing:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.24,notes:'1.2 m slabs'},
  DrawingWest:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.24,notes:'1.2 m slabs'},
  EntranceFoyer:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.24,notes:'1.2 m slabs'},
  PujaRoom:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.24,notes:'1.2 m slabs'},
  PassageWest:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.24,notes:'1.2 m slabs'},
  Bedroom1:{generator:'herringboneOak',spanM:3.2,roughness:.9,notes:'light European oak herringbone'},
  Bedroom2:{generator:'herringboneOak',spanM:3.2,roughness:.9,notes:'light European oak herringbone'},
  Bed3Block:{generator:'herringboneOak',spanM:3.2,roughness:.9,notes:'light European oak herringbone'},
  Dressing:{generator:'herringboneOak',spanM:3.2,roughness:.9,notes:'light European oak herringbone'},
  WardrobeSouth:{generator:'herringboneOak',spanM:3.2,roughness:.9,notes:'light European oak herringbone'},
  KitchenBlock:{generator:'herringboneWalnut',spanM:3.6,roughness:.95,notes:'satin oak herringbone'},
  KitchenUtility:{generator:'herringboneWalnut',spanM:3.6,roughness:.95,notes:'satin oak herringbone'},
  DeckPool:{generator:'deckTeakPlank',spanM:1.6,roughness:.85,notes:'teak decking'},
  BalconyNorthWest:{generator:'deckTeakPlank',spanM:1.6,roughness:.85,notes:'teak decking'},
  BalconyEastBed1:{generator:'deckTeakPlank',spanM:1.6,roughness:.85,notes:'teak decking'},
  BalconyNorthBed1:{generator:'deckTeakPlank',spanM:1.6,roughness:.85,notes:'teak decking'},
  BalconyEastBed2:{generator:'deckTeakPlank',spanM:1.6,roughness:.85,notes:'teak decking'},
  WashroomSouth:{generator:'travertineStoneTile',spanM:1.2,roughness:.7,notes:'0.6 m tiles'},
  BathWardrobeEast:{generator:'travertineStoneTile',spanM:1.2,roughness:.7,notes:'0.6 m tiles'},
  PassageSouth:{generator:'travertineStoneTile',spanM:1.2,roughness:.7,notes:'0.6 m tiles'},
};
function setFor(gen:string):PT.TextureSet{
  switch(gen){
    case 'marbleStatuarioTile':return PT.marbleStatuarioTile();
    case 'herringboneWalnut':return PT.herringboneWalnut();
    case 'herringboneOak':return PT.herringboneOak();
    case 'deckTeakPlank':return PT.deckTeakPlank();
    case 'travertineStoneTile':case 'travertineLight':return PT.travertineStoneTile();
    case 'mossLawn':return PT.mossLawn();
    default:return PT.walnutPlank();}}
const tint:Record<string,number>={walnutPlankWarm:0xe8c9a0,walnutPlankPale:0xf0ddba,travertineLight:0xe9e2d2};
const floorCache=new Map<string,THREE.Material>();
export function floorMaterial(cellId:string):THREE.Material{
  const hit=floorCache.get(cellId);if(hit)return hit;
  const spec=FLOOR_SPECS[cellId]??FLOOR_SPECS.Drawing,set=setFor(spec.generator);
  const marble=spec.generator==='marbleStatuarioTile';
  const m=marble?new THREE.MeshPhysicalMaterial({color:0xf3ece0,map:set.map,roughnessMap:set.roughnessMap,
      normalMap:set.normalMap,normalScale:new THREE.Vector2(.12,.12),roughness:spec.roughness,metalness:.02,
      clearcoat:.18,clearcoatRoughness:.2,envMapIntensity:.35})
    :new THREE.MeshStandardMaterial({color:tint[spec.generator]??0xffffff,map:set.map,roughnessMap:set.roughnessMap,
      normalMap:set.normalMap,normalScale:new THREE.Vector2(.55,.55),roughness:spec.roughness,envMapIntensity:.35});
  m.name='FloorMat_'+cellId;
  // Randomness proof (2026-12-29): living marble only; foyer marble untouched.
  if(marble)
    applyMarbleRandomness(m as THREE.MeshPhysicalMaterial);
  floorCache.set(cellId,m);registerEnvMaterial(m);return m;}
/** Part 5 concept floor tints (c2 = Part 5 hotfix baseline). */
const FLOOR_CONCEPT:Record<ConceptId,Record<string,number>>={
  c2:{herringboneOak:0xffffff,marbleStatuarioTile:0xf3ece0,herringboneWalnut:0xffffff,walnutPlank:0xffffff,
    walnutPlankWarm:0xe8c9a0,walnutPlankPale:0xf0ddba,deckTeakPlank:0xffffff,
    travertineStoneTile:0xffffff,travertineLight:0xe9e2d2,mossLawn:0xffffff},
  c1:{herringboneOak:0xf3dcb4,marbleStatuarioTile:0xd8c3a5,herringboneWalnut:0xf0d8ae,walnutPlank:0xf0d8ae,
    walnutPlankWarm:0xf5e0ba,walnutPlankPale:0xf8e8c8,deckTeakPlank:0xf0dcbc,
    travertineStoneTile:0xeeddbe,travertineLight:0xf2e4c6,mossLawn:0xe4e8c8},
  c3:{herringboneOak:0x9c8472,marbleStatuarioTile:0x8f8a94,herringboneWalnut:0xa88a70,walnutPlank:0xa88a70,
    walnutPlankWarm:0xbfa07e,walnutPlankPale:0xcbb294,deckTeakPlank:0xc4a888,
    travertineStoneTile:0xb8ac9c,travertineLight:0xc2b6a4,mossLawn:0xaab49a}};
let concept:ConceptId='c2';let stone:number|null=null;
/** stone/wood finish override applies to the marble rooms; null returns to the concept colour */
export function overrideFloor(hex:number|null){stone=hex;applyFloorConcept(concept);}
export function applyFloorConcept(c:ConceptId){concept=c;
  floorCache.forEach((m,cellId)=>{const gen=(FLOOR_SPECS[cellId]??FLOOR_SPECS.Drawing).generator;
    fadeColor(m as THREE.MeshStandardMaterial,stone!==null&&gen==='marbleStatuarioTile'?stone:FLOOR_CONCEPT[c][gen]??0xffffff);});}
/** Floor plane in Blender coords with world-metric UVs. Returns mesh (cast=false, receive=true). */
export function makeFloor(cellId:string,x0:number,y0:number,x1:number,y1:number){
  const w=x1-x0,d=y1-y0,spec=FLOOR_SPECS[cellId]??FLOOR_SPECS.Drawing;
  const geo=new THREE.PlaneGeometry(w,d);
  const uv=geo.attributes.uv as THREE.BufferAttribute;
  for(let i=0;i<uv.count;i++){ // plane local x in [-w/2,w/2], y in [-d/2,d/2] -> Blender world
    const bx=x0+uv.getX(i)*w, by=y0+uv.getY(i)*d;
    // herringbone runs diagonally, the way it is laid
    if(/^herringbone/.test(spec.generator))uv.setXY(i,(bx+by)*Math.SQRT1_2/spec.spanM,(by-bx)*Math.SQRT1_2/spec.spanM);
    else uv.setXY(i,bx/spec.spanM,by/spec.spanM);}
  const mesh=new THREE.Mesh(geo,floorMaterial(cellId));
  mesh.name='Floor_'+cellId;mesh.rotation.x=-Math.PI/2;
  mesh.position.set((x0+x1)/2,0.001,-(y0+y1)/2);
  mesh.castShadow=false;mesh.receiveShadow=true;return mesh;}
