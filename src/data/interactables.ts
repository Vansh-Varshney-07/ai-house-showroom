import {DOORS,PANES,OPENINGS} from './layout';
import {blenderToWorld} from '../camera/worldCoords';
/** Everything in the apartment that opens. Written to public/models/interactables.json by scripts/gen-interactables.mjs. */
const ROOM:Record<string,string>={foyer:'EntranceFoyer',deck:'DeckPool',bed3:'Bed3Block',master:'Bedroom1',junior:'Bedroom2'};
const round=(v:number)=>+v.toFixed(3);
const at=(x:number,y:number)=>{const p=blenderToWorld(x,y);return[round(p.x),0,round(p.z)];};
export const INTERACTABLES=DOORS.flatMap(d=>{
  if(d.type==='hinge'){const[,y,a,b]=OPENINGS.find(o=>o[4]==='entry')!;
    return([['l',a,'L',-82],['r',b,'R',82]] as const).map(([s,x,n,deg])=>({id:`${d.id}-door-${s}`,door:d.id,room:ROOM[d.id],nodeName:`Door_Leaf_${n}`,type:'hinge',axis:'y',hingeWorld:at(x,y),minTravel:0,maxTravel:-deg,openByDefault:false,hasInterior:true}));}
  return PANES.filter(p=>p.door===d.id&&p.slide).map((p,i)=>({id:`${d.id}-glass-${i+1}`,door:d.id,room:ROOM[d.id],nodeName:`SlidingGlass_${d.id}`,type:'slide',axis:p.axis==='y'?'x':'z',
    hingeWorld:p.axis==='y'?at(p.a,p.coord):at(p.coord,p.a),minTravel:0,maxTravel:round(p.axis==='y'?p.slide:-p.slide),openByDefault:false,hasInterior:true}));});
