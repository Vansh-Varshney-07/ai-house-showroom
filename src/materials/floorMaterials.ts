import * as THREE from 'three';
import * as PT from './proceduralTextures';
/** Part 3: 18 CELLS -> floor material, world-space metric UVs (u=x/span, v=y/span). */
export interface FloorSpec{generator:string;spanM:number;roughness:number;notes:string}
export const FLOOR_SPECS:Record<string,FloorSpec>={
  Drawing:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.22,notes:'1.2m slabs'},
  DrawingWest:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.22,notes:'1.2m slabs'},
  EntranceFoyer:{generator:'marbleStatuarioTile',spanM:2.4,roughness:.22,notes:'1.2m slabs'},
  KitchenBlock:{generator:'herringboneWalnut',spanM:1.8,roughness:.48,notes:'45deg herringbone'},
  Bedroom1:{generator:'walnutPlank',spanM:1.8,roughness:.5,notes:'E-W planks'},
  Bedroom2:{generator:'walnutPlank',spanM:1.8,roughness:.5,notes:'E-W planks'},
  Bed3Block:{generator:'walnutPlankWarm',spanM:1.8,roughness:.5,notes:'honey-walnut tint'},
  DeckPool:{generator:'deckTeakPlank',spanM:1.6,roughness:.64,notes:'E-W slats'},
  WashroomSouth:{generator:'travertineStoneTile',spanM:1.2,roughness:.42,notes:'0.6m tiles'},
  BathWardrobeEast:{generator:'travertineStoneTile',spanM:1.2,roughness:.42,notes:'0.6m tiles'},
  PassageWest:{generator:'travertineLight',spanM:1.6,roughness:.38,notes:'0.8m slabs'},
  PassageSouth:{generator:'travertineLight',spanM:1.6,roughness:.38,notes:'0.8m slabs'},
  Dressing:{generator:'walnutPlankPale',spanM:1.6,roughness:.46,notes:'champagne oak N-S'},
  WardrobeSouth:{generator:'walnutPlankPale',spanM:1.6,roughness:.46,notes:'champagne oak N-S'},
  BalconyNorthWest:{generator:'mossLawn',spanM:1.2,roughness:.95,notes:'moss pad + teak border'},
  BalconyNorthBed1:{generator:'mossLawn',spanM:1.2,roughness:.95,notes:'moss pad + teak border'},
  BalconyEastBed1:{generator:'mossLawn',spanM:1.2,roughness:.95,notes:'moss pad + teak border'},
  BalconyEastBed2:{generator:'mossLawn',spanM:1.2,roughness:.95,notes:'moss pad + teak border'},
};
function setFor(gen:string):PT.TextureSet{
  switch(gen){
    case 'marbleStatuarioTile':return PT.marbleStatuarioTile();
    case 'herringboneWalnut':return PT.herringboneWalnut();
    case 'deckTeakPlank':return PT.deckTeakPlank();
    case 'travertineStoneTile':case 'travertineLight':return PT.travertineStoneTile();
    case 'mossLawn':return PT.mossLawn();
    default:return PT.walnutPlank();}}
const tint:Record<string,number>={walnutPlankWarm:0xc9a37e,walnutPlankPale:0xd8c4a8,travertineLight:0xf2ecdf};
const floorCache=new Map<string,THREE.Material>();
export function floorMaterial(cellId:string):THREE.Material{
  const hit=floorCache.get(cellId);if(hit)return hit;
  const spec=FLOOR_SPECS[cellId]??FLOOR_SPECS.Drawing,set=setFor(spec.generator);
  const marble=spec.generator==='marbleStatuarioTile';
  const m=marble?new THREE.MeshPhysicalMaterial({color:0xffffff,map:set.map,roughnessMap:set.roughnessMap,
      normalMap:set.normalMap,normalScale:new THREE.Vector2(.12,.12),roughness:spec.roughness,metalness:.02,
      clearcoat:.45,clearcoatRoughness:.14,envMapIntensity:1.05})
    :new THREE.MeshStandardMaterial({color:tint[spec.generator]??0xffffff,map:set.map,roughnessMap:set.roughnessMap,
      normalMap:set.normalMap,normalScale:new THREE.Vector2(.55,.55),roughness:spec.roughness,envMapIntensity:.6});
  m.name='FloorMat_'+cellId;floorCache.set(cellId,m);return m;}
/** Floor plane in Blender coords with world-metric UVs. Returns mesh (cast=false, receive=true). */
export function makeFloor(cellId:string,x0:number,y0:number,x1:number,y1:number){
  const w=x1-x0,d=y1-y0,spec=FLOOR_SPECS[cellId]??FLOOR_SPECS.Drawing;
  const geo=new THREE.PlaneGeometry(w,d);
  const uv=geo.attributes.uv as THREE.BufferAttribute;
  for(let i=0;i<uv.count;i++){ // plane local x in [-w/2,w/2], y in [-d/2,d/2] -> Blender world
    const bx=x0+uv.getX(i)*w, by=y0+uv.getY(i)*d;
    uv.setXY(i,bx/spec.spanM,by/spec.spanM);}
  const mesh=new THREE.Mesh(geo,floorMaterial(cellId));
  mesh.name='Floor_'+cellId;mesh.rotation.x=-Math.PI/2;
  mesh.position.set((x0+x1)/2,0.001,-(y0+y1)/2);
  mesh.castShadow=false;mesh.receiveShadow=true;return mesh;}
