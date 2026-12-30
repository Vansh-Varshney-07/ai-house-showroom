/** Single source of truth for the plan (Blender metres: x east 0..20, y north 0..15).
 *  Shell walls, walk collision, nav grid, 2D plan and doors all read from here. */
export interface CellDef{id:string;name:string;x0:number;y0:number;x1:number;y1:number;outdoor?:boolean}
const MB=7.22; // master bedroom / bath wall: furniture in bed1-upper.glb is modelled against this line
export const CELLS:CellDef[]=[
{id:'Bed3Block',name:'Bedroom 3 + Gaming',x0:0,y0:6.9,x1:6.7,y1:10.65},
{id:'BalconyNorthWest',name:'Garden Deck (Bed 3)',x0:0,y0:10.65,x1:6.7,y1:13.6,outdoor:true},
{id:'PassageWest',name:'Gallery Passage',x0:0,y0:4.1,x1:3.6,y1:6.9},
{id:'DrawingWest',name:'Drawing Gallery',x0:3.6,y0:4.1,x1:6.7,y1:6.9},
{id:'DeckPool',name:'Deck & Pool',x0:6.7,y0:10.35,x1:14.4,y1:15,outdoor:true},
{id:'Drawing',name:'Grand Living & Dining',x0:6.7,y0:4.1,x1:14.4,y1:10.35},
{id:'BalconyEastBed1',name:'East Deck (Master)',x0:19.2,y0:MB,x1:20,y1:13.6,outdoor:true},
{id:'BalconyNorthBed1',name:'Garden Deck (Master)',x0:14.4,y0:10.7,x1:19.2,y1:13.6,outdoor:true},
{id:'Bedroom1',name:'Master Suite',x0:14.4,y0:MB,x1:19.2,y1:10.7},
{id:'BathWardrobeEast',name:'Master Bath & Wardrobe',x0:14.4,y0:4.1,x1:20,y1:MB},
{id:'KitchenBlock',name:'Kitchen & Pantry',x0:0,y0:0.45,x1:5.85,y1:4.1},
{id:'KitchenUtility',name:'Utility',x0:5.85,y0:0.45,x1:8.2,y1:2.3},
{id:'PujaRoom',name:'Puja Room',x0:5.85,y0:2.3,x1:8.2,y1:4.1},
{id:'EntranceFoyer',name:'Foyer Entrance',x0:8.2,y0:0.45,x1:11.3,y1:4.1},
{id:'Dressing',name:'Dressing',x0:11.3,y0:2.3,x1:12.85,y1:4.1},
{id:'WardrobeSouth',name:'Walk-in Closet',x0:12.85,y0:2.3,x1:14.4,y1:4.1},
{id:'PassageSouth',name:'Bath Lobby',x0:11.3,y0:0.45,x1:12.4,y1:2.3},
{id:'WashroomSouth',name:'Washroom',x0:12.4,y0:0,x1:14.4,y1:2.3},
{id:'Bedroom2',name:'Junior Suite',x0:14.4,y0:0.45,x1:19.2,y1:4.1},
{id:'BalconyEastBed2',name:'Balcony (Junior)',x0:19.2,y0:0.45,x1:20,y1:4.1,outdoor:true}];
export const PLAN={width:20,depth:15};

/** entry = foyer double door, door = plain doorway, glass = glazed slider, open = no wall at all */
export type OpeningKind='entry'|'door'|'glass'|'open';
/** [axis, coord, from, to, kind]: 'y' = wall running east-west at y=coord; 'x' = wall running north-south. */
export type Opening=[('x'|'y'),number,number,number,OpeningKind];
export const OPENINGS:Opening[]=[
 ['y',0.45,8.93,10.72,'entry'],    // foyer double door
 ['y',4.1,8.8,10.9,'open'],        // foyer -> drawing
 ['y',4.1,6.6,7.6,'door'],         // drawing -> puja (only puja entry)
 ['y',4.1,4.8,5.7,'door'],         // drawing gallery -> kitchen (only kitchen entry, beside puja)
 ['x',5.85,0.6,1.5,'door'],        // kitchen -> utility
 ['x',6.7,4.3,5.25,'open'],        // drawing -> drawing gallery, south of the TV wall
 ['x',3.6,5.0,6.0,'door'],         // drawing gallery -> passage
 ['y',6.9,2.6,3.5,'door'],         // passage -> bed 3, clear of the desk
 ['x',6.7,9.3,10.05,'door'],       // drawing -> gaming lounge, north of the TV wall
 ['x',14.4,7.26,7.87,'door'],      // drawing -> master, south of the master TV wall
 ['x',14.4,4.2,4.92,'door'],       // drawing -> wardrobe corridor
 ['y',MB,16.26,16.88,'door'],      // master -> master bath
 ['y',4.1,15.15,16.0,'door'],      // wardrobe corridor -> junior
 ['y',4.1,11.7,12.3,'door'],       // drawing -> dressing
 ['x',12.85,2.4,3.05,'door'],      // dressing -> walk-in closet
 ['y',2.3,11.6,12.3,'door'],       // dressing -> bath lobby
 ['x',12.4,0.8,1.5,'door'],        // bath lobby -> washroom
 ['y',10.35,8.4,12.6,'glass'],     // drawing -> deck
 ['y',10.65,0.15,3.75,'glass'],    // bed 3 -> garden deck
 ['y',10.7,15.9,17.7,'glass'],     // master -> garden deck
 ['x',19.2,1.5,3.1,'glass'],       // junior -> balcony
 ['x',6.7,10.7,13.55,'open'],['x',14.4,10.75,13.55,'open'],['x',19.2,10.75,13.55,'open']]; // decks run together
/** Outer deck edges drawn as glass railings instead of plaster walls. */
export const RAILS:[('x'|'y'),number,number,number][]=[
 ['y',13.6,0,6.7],['x',0,10.65,13.6],['y',15,6.7,14.4],['x',6.7,13.5,15],['x',14.4,13.5,15],
 ['y',13.6,14.4,20],['x',20,MB,13.6],['x',20,0.45,4.1],['y',0.45,19.2,20]];
/** Edge that already has its railing inside the bed3 model: blocks walking, draws nothing. */
export const HIDDEN_EDGES:[('x'|'y'),number,number,number][]=[['x',0,6.95,10.65]];

/** Free-standing partitions that are not cell edges (pantry bay divider). */
export const PARTITIONS:[('x'|'y'),number,number,number][]=[['x',1.8,0.45,2.1],['x',1.8,3.1,4.1]];

export interface Edge{axis:'x'|'y';coord:number;a:number;b:number;kind:'wall'|'rail'|'hidden'}
const within=(list:[('x'|'y'),number,number,number][],axis:string,coord:number,mid:number)=>
  list.some(([ax,c,f,t])=>ax===axis&&Math.abs(c-coord)<0.01&&mid>f&&mid<t);
/** Every cell edge with openings removed and overlapping duplicates merged. */
export function buildEdges():Edge[]{
  const lines=new Map<string,[number,number][]>();
  const add=(axis:'x'|'y',coord:number,a:number,b:number)=>{
    const k=axis+coord.toFixed(2);lines.set(k,[...(lines.get(k)??[]),[a,b]]);};
  for(const c of CELLS){add('y',c.y0,c.x0,c.x1);add('y',c.y1,c.x0,c.x1);add('x',c.x0,c.y0,c.y1);add('x',c.x1,c.y0,c.y1);}
  const out:Edge[]=[];
  for(const[k,spans]of lines){
    const axis=k[0] as 'x'|'y',coord=+k.slice(1);
    // split at every breakpoint so each piece has exactly one kind, then join equal neighbours
    const cuts=new Set<number>();spans.forEach(s=>s.forEach(v=>cuts.add(+v.toFixed(3))));
    for(const[ax,c,f,t]of[...OPENINGS,...RAILS,...HIDDEN_EDGES])if(ax===axis&&Math.abs(c-coord)<0.01){cuts.add(f);cuts.add(t);}
    const s=[...cuts].sort((p,q)=>p-q);let prev:Edge|null=null;
    for(let i=0;i<s.length-1;i++){
      const a=s[i],b=s[i+1],mid=(a+b)/2;
      const real=spans.some(([p,q])=>mid>p&&mid<q)&&
        !OPENINGS.some(([ax,c,f,t])=>ax===axis&&Math.abs(c-coord)<0.01&&mid>f&&mid<t);
      if(!real){prev=null;continue;}
      const kind=within(RAILS,axis,coord,mid)?'rail':within(HIDDEN_EDGES,axis,coord,mid)?'hidden':'wall';
      if(prev&&prev.kind===kind){prev.b=b;continue;}
      prev={axis,coord,a,b,kind};out.push(prev);}}
  for(const[axis,coord,a,b]of PARTITIONS)out.push({axis,coord,a,b,kind:'wall'});
  return out.filter(e=>e.b-e.a>0.06);}

/** Animated openings. pivot/slide positions are plan coordinates. */
export interface DoorDef{id:string;label:string;type:'hinge'|'slide';x:number;y:number}
export const DOORS:DoorDef[]=[
 {id:'foyer',label:'Foyer double door',type:'hinge',x:9.825,y:0.45},
 {id:'deck',label:'Deck sliding glass',type:'slide',x:10.5,y:10.35},
 {id:'bed3',label:'Bedroom 3 sliding glass',type:'slide',x:2.25,y:10.65},
 {id:'master',label:'Master sliding glass',type:'slide',x:16.8,y:10.7},
 {id:'junior',label:'Junior sliding glass',type:'slide',x:19.2,y:2.3}];

/** Glazed openings split into fixed + sliding panes. Two narrow panes, or four with a sliding centre pair. */
export interface Pane{door:string;axis:'x'|'y';coord:number;a:number;b:number;slide:number}
export const PANES:Pane[]=OPENINGS.filter(o=>o[4]==='glass').flatMap(([axis,coord,a,b])=>{
  const door=DOORS.find(d=>d.type==='slide'&&Math.abs((axis==='y'?d.y:d.x)-coord)<.01&&(axis==='y'?d.x:d.y)>a&&(axis==='y'?d.x:d.y)<b)!.id,w=b-a;
  const p=(f:number,t:number,slide:number):Pane=>({door,axis,coord,a:a+w*f,b:a+w*t,slide});
  return w>2.4?[p(0,.25,0),p(.25,.5,-w*.24),p(.5,.75,w*.24),p(.75,1,0)]:[p(0,.5,0),p(.5,1,-w*.48)];});
/** Collision segments for doors: fixed panes always block, moving leaves only while closed. */
export function doorSegments(isOpen:(id:string)=>boolean):Edge[]{
  const out:Edge[]=PANES.filter(p=>p.slide===0||!isOpen(p.door)).map(p=>({axis:p.axis,coord:p.coord,a:p.a,b:p.b,kind:'hidden'}));
  if(!isOpen('foyer')){const e=OPENINGS.find(o=>o[4]==='entry')!;out.push({axis:e[0],coord:e[1],a:e[2],b:e[3],kind:'hidden'});}
  return out;}
