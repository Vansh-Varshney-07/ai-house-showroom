export interface TourStop{id:string;presetId:string;caption:string;dims:string;
  dwell:number;cue?:'doors-open'|'deck-glass-open';mood?:string}
export const FULL_TOUR:TourStop[]=[
 {id:'hero',presetId:'isometric',caption:'Hero Cutaway',dims:'20.0 × 13.75 m',dwell:4.5},
 {id:'foyer',presetId:'foyer',caption:'Foyer Entrance',dims:'3.1 × 3.65 m',dwell:3.4,cue:'doors-open'},
 {id:'living',presetId:'living-dining',caption:'Grand Living & Dining',dims:'7.7 × 6.25 m',dwell:3.4},
 {id:'puja',presetId:'puja',caption:'Puja Room (Empty) — entry from Drawing',dims:'2.35 × 1.8 m',dwell:3.4,mood:'NIGHT'},
 {id:'kitchen',presetId:'kitchen',caption:'Kitchen & Island — entry from Drawing beside Puja',dims:'Kitchen 5.85 × 3.65 m + Utility',dwell:3.4},
 {id:'pantry',presetId:'pantry-utility',caption:'Pantry & Utility',dims:'West bay',dwell:3.4},
 {id:'dining',presetId:'dining-detail',caption:'Dining Detail',dims:'8-seater oval',dwell:3.4},
 {id:'deck',presetId:'deck-pool',caption:'Deck, Pergola & Pool',dims:'7.7 × 3.4 m',dwell:3.4,cue:'deck-glass-open',mood:'NIGHT'},
 {id:'master',presetId:'master-suite',caption:'Master Suite',dims:'4.8 × 3.75 m',dwell:3.4},
 {id:'master-bath',presetId:'master-bath',caption:'Master Bath & Wardrobe',dims:'5.6 × 2.85 m',dwell:3.4},
 {id:'junior',presetId:'junior-suite',caption:'Junior Suite',dims:'4.8 × 3.65 m',dwell:3.4},
 {id:'baths',presetId:'baths-closets',caption:'Dressing, Closet & Bath',dims:'Rooms 1–3',dwell:3.4},
 {id:'bed3',presetId:'bed3-gaming',caption:'Bed 3 & Gaming Mini',dims:'6.7 × 3.75 m',dwell:3.4,mood:'NIGHT'},
 {id:'plan',presetId:'top-down',caption:'Top-Down 2D Plan',dims:'20.0 × 13.75 m',dwell:4.5,mood:'DAY'}];
export const QUICK_TOUR=FULL_TOUR.filter(s=>
  ['hero','foyer','living','puja','kitchen','deck','bed3'].includes(s.id));
