import type {LoadTier} from './manifest';
export interface ZonePlacement{zoneId:string;source:string;blender:[number,number,number];three:[number,number,number];scale:number;loadTier:LoadTier;footprint:[number,number,number]}
export const ZONE_PLACEMENTS:ZonePlacement[]=[
{zoneId:'DRAWING_LivingDining',source:'zone-assembly-v2',blender:[6.06,0.81,0],three:[6.06,0,-0.81],scale:1.20,loadTier:'EAGER',footprint:[7.7,6.25,1]},
{zoneId:'FOYER',source:'zone-assembly-v2',blender:[6.13,1.17,0],three:[6.13,0,-1.17],scale:0.95,loadTier:'EAGER',footprint:[3.1,3.65,1]},
{zoneId:'KITCHEN_PantryUtilityPuja',source:'kitchen-assembly',blender:[0.05,0.50,0],three:[0.05,0,-0.50],scale:0.64,loadTier:'EAGER_SHELL',footprint:[8.2,3.65,1]},
{zoneId:'DECK_PoolPergola',source:'deck-assembly',blender:[7.55,10.42,0],three:[7.55,0,-10.42],scale:0.36,loadTier:'EAGER_SHELL',footprint:[7.7,3.4,1]},
{zoneId:'UPPER_Bed1_BathWardrobe',source:'upper-bedroom-assembly',blender:[14.61,4.57,0],three:[14.61,0,-4.57],scale:0.78,loadTier:'LAZY',footprint:[5.6,6.65,1]},
{zoneId:'LOWER_Bedroom2',source:'lower-bedroom-assembly',blender:[16.45,2.30,0],three:[16.45,0,-2.30],scale:0.72,loadTier:'LAZY',footprint:[4.8,3.65,1]},
{zoneId:'ROOM1_DressingMakeup',source:'22-room1-makeup-storage-v2',blender:[12.05,3.20,0],three:[12.05,0,-3.20],scale:0.58,loadTier:'LAZY',footprint:[1.55,1.8,1]},
{zoneId:'ROOM2_WardrobeCloset',source:'23-room2-lower-walkin-closet',blender:[13.60,3.20,0],three:[13.60,0,-3.20],scale:0.58,loadTier:'LAZY',footprint:[1.55,1.8,1]},
{zoneId:'ROOM3_Washroom',source:'24-room3-lower-bathroom',blender:[13.40,1.15,0],three:[13.40,0,-1.15],scale:0.55,loadTier:'LAZY',footprint:[2,2.3,1]},
{zoneId:'BED3_GamingWardrobeWashroomBalconies',source:'bed3-assembly',blender:[0.05,6.95,0],three:[0.05,0,-6.95],scale:0.78,loadTier:'LAZY',footprint:[6.7,6.7,1]},
];
/** 16 standard master chairs 0.614x0.591x0.824, seat .46, faces +Y Blender / -Z Three */
export const MASTER_CHAIR_INSTANCES=[
 ...[[-0.92,-0.76],[-0.92,0],[-0.92,0.76],[0.92,-0.76],[0.92,0],[0.92,0.76],[0,-1.58],[0,1.58]].map(([x,y],i)=>({parent:'04-dining-table-set-v2',name:`Chair_0${i+1}`,local:[x,y,0] as const,rotZ:0})),
 {parent:'20-bedroom-lower-computer-table-chair',name:'MasterChair_Bed2Desk',local:[-0.08,-0.78,0] as const,rotZ:4},
 {parent:'36-bed3-desk-chair',name:'MasterChair_Bed3Desk',local:[-0.08,-0.78,0] as const,rotZ:4},
 {parent:'44-kitchen-breakfast',name:'MasterChair_Breakfast1',local:[0,-0.82,0] as const,rotZ:3},
 {parent:'44-kitchen-breakfast',name:'MasterChair_Breakfast2',local:[0,0.82,0] as const,rotZ:177},
 ...[[0,0],[0,0],[0,0],[0,0]].map((_,i)=>({parent:'49-deck-dining-bar',name:`MasterChair_Deck${i+1}`,local:[0,0,0] as const,rotZ:0})),
];
export const STOOL_INSTANCES={master_island_stool:4,master_bar_stool:3} as const; // seat .65 / .72
