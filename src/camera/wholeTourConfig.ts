import {CELLS} from '../data/layout';
export interface TourStop{id:string;presetId:string;caption:string;dims:string;dwell:number;doors?:string[];curtains?:boolean;mood?:'DAY'|'GOLDEN'|'NIGHT'}
const dims=(id:string)=>{const c=CELLS.find(k=>k.id===id)!;return`${(c.x1-c.x0).toFixed(1)} × ${(c.y1-c.y0).toFixed(1)} m`;};
const D=3.1;
export const FULL_TOUR:TourStop[]=[
 {id:'hero',presetId:'isometric',caption:'The Residence',dims:'20 × 15 m · 3,250 sq.ft.',dwell:4,mood:'GOLDEN'},
 {id:'foyer',presetId:'foyer',caption:'Foyer Entrance',dims:dims('EntranceFoyer'),dwell:D,doors:['foyer'],mood:'GOLDEN'},
 {id:'living',presetId:'living-dining',caption:'Grand Living & Dining',dims:dims('Drawing'),dwell:D+.4,mood:'GOLDEN'},
 {id:'puja',presetId:'puja',caption:'Puja Room, entered from the living side',dims:dims('PujaRoom'),dwell:D,mood:'NIGHT'},
 {id:'dining',presetId:'dining-detail',caption:'Dining for Eight',dims:'Oval Calacatta top',dwell:D,mood:'NIGHT'},
 {id:'deck',presetId:'deck-pool',caption:'Deck, Pergola & Pool',dims:dims('DeckPool'),dwell:D+.4,doors:['deck'],curtains:true,mood:'NIGHT'},
 {id:'master',presetId:'master-suite',caption:'Master Suite',dims:dims('Bedroom1'),dwell:D,doors:['master'],curtains:true,mood:'GOLDEN'},
 {id:'master-bath',presetId:'master-bath',caption:'Master Bath & Wardrobe',dims:dims('BathWardrobeEast'),dwell:D,mood:'GOLDEN'},
 {id:'junior',presetId:'junior-suite',caption:'Junior Suite',dims:dims('Bedroom2'),dwell:D,mood:'GOLDEN'},
 {id:'baths',presetId:'baths-closets',caption:'Dressing, Closet & Washroom',dims:'Three separate rooms',dwell:D,mood:'GOLDEN'},
 {id:'kitchen',presetId:'kitchen',caption:'Kitchen & Island, beside the Puja room',dims:dims('KitchenBlock'),dwell:D,mood:'GOLDEN'},
 {id:'pantry',presetId:'pantry-utility',caption:'Pantry & Utility',dims:dims('KitchenUtility'),dwell:D,mood:'GOLDEN'},
 {id:'bed3',presetId:'bed3-gaming',caption:'Bedroom 3 & Gaming Lounge',dims:dims('Bed3Block'),dwell:D,mood:'NIGHT'},
 {id:'plan',presetId:'top-down',caption:'The Complete Plan',dims:'20 × 15 m',dwell:4,mood:'DAY'}];
export const QUICK_TOUR=['hero','foyer','living','puja','deck','kitchen'].map(id=>FULL_TOUR.find(s=>s.id===id)!);
