import * as THREE from 'three';
import {blenderToWorld} from './worldCoords';
import {CELLS,buildEdges,doorSegments,type Edge} from '../data/layout';
import {GRID,occupied,occupancy,occupancyVersion} from './occupancy';
/** 0.1 m navigation grid built from the shared floor plan plus the real furniture footprint. */
export interface StandingSpot{id:string;label:string;bx:number;by:number;yaw:number;pos:THREE.Vector3}
const deg=THREE.MathUtils.degToRad;
const SPOTS:[string,string,number,number,number][]=[ // yaw: 0 north, 90 west, -90 east, 180 south
 ['foyer','Foyer',9.8,1.5,0],['puja','Puja Room',7.35,3.65,125],['living','Grand Living',10.6,9.4,150],
 ['dining','Dining',11.3,8.6,-125],['deck','Deck & Pool',10.9,11.6,-20],['kitchen','Kitchen',4.9,2.9,75],
 ['pantry','Pantry',1.2,1.6,20],['utility','Utility',6.9,1.1,0],['master','Master Suite',16.2,8.1,-70],
 ['master-bath','Master Bath',17.0,5.9,-60],['junior','Junior Suite',16.3,1.5,-20],
 ['room1','Dressing',12.2,2.65,55],['room2','Walk-in Closet',13.15,2.8,-70],
 ['room3','Washroom',13.0,1.0,-60],['bed3','Bedroom 3',2.1,9.55,-150],['gaming','Gaming Lounge',4.7,8.9,-35],
 ['passage-west','Gallery Passage',1.8,5.5,90],['drawing-west','Drawing Gallery',5.0,5.4,0]];
export const standingSpots:StandingSpot[]=SPOTS.map(([id,label,bx,by,y])=>({id,label,bx,by,yaw:deg(y),pos:blenderToWorld(bx,by,1.62)}));
const {w:W,h:H,cell:C}=GRID,R=.2,DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export class WalkNav{
  private walls=buildEdges();private cache=new Map<string,Uint8Array>();
  private near(list:Edge[],bx:number,by:number,r:number){
    return list.some(e=>{const along=e.axis==='y'?bx:by,across=Math.abs((e.axis==='y'?by:bx)-e.coord),d=Math.max(e.a-along,0,along-e.b);return across*across+d*d<r*r;});}
  /** closed = foyer pair shut; sliding glass still opens by proximity, exactly as in walk mode */
  private grid(foyerOpen:boolean){
    const key=foyerOpen+'|'+occupancyVersion(),hit=this.cache.get(key);if(hit)return hit;
    const doors=doorSegments(id=>id!=='foyer'||foyerOpen),g=new Uint8Array(W*H);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const bx=(i+.5)*C,by=(j+.5)*C;
      g[j*W+i]=!CELLS.some(c=>bx>=c.x0&&bx<=c.x1&&by>=c.y0&&by<=c.y1)||this.near(this.walls,bx,by,R)||this.near(doors,bx,by,R)||occupied(bx,by,R-.05)?1:0;}
    this.cache.clear();this.cache.set(key,g);return g;}
  private flood(g:Uint8Array,bx:number,by:number){
    const seen=new Uint8Array(W*H),q=[Math.floor(by/C)*W+Math.floor(bx/C)];seen[q[0]]=1;
    while(q.length){const k=q.pop()!,i=k%W,j=(k/W)|0;for(const[di,dj]of DIRS){const ni=i+di,nj=j+dj,nk=nj*W+ni;
      if(ni<0||nj<0||ni>=W||nj>=H||seen[nk]||g[nk]||(di&&dj&&(g[j*W+ni]||g[nj*W+i])))continue;seen[nk]=1;q.push(nk);}}
    return seen;}
  /** Flood fill from the foyer with a 0.20 m body. A spot counts only if its exact cell, or one within 0.3 m, is reached. */
  runWalkTest(foyerOpen=true){
    const g=this.grid(foyerOpen),seen=this.flood(g,standingSpots[0].bx,standingSpots[0].by),miss:{spot:string;blockedBy:string}[]=[];
    for(const s of standingSpots){let ok=false;
      for(let j=-3;j<=3&&!ok;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<=9&&seen[(Math.floor(s.by/C)+j)*W+Math.floor(s.bx/C)+i]){ok=true;break;}
      if(!ok)miss.push({spot:s.id,blockedBy:occupied(s.bx,s.by,R)?'furniture at the spot':'no route from the foyer'});}
    return{doorsOpen:foyerOpen,reachedSpots:standingSpots.length-miss.length,totalSpots:standingSpots.length,unreachable:miss,
      stuckEvents:miss.length,bodyRadiusM:R,gridM:C,furnitureCells:occupancy.reduce((a,b)=>a+b,0)};}
  /** ASCII map for debugging: # wall/void, o furniture, . walkable, space = unreachable */
  dump(foyerOpen=true){const g=this.grid(foyerOpen),seen=this.flood(g,standingSpots[0].bx,standingSpots[0].by),rows:string[]=[];
    for(let j=H-1;j>=0;j-=1){let r='';for(let i=0;i<W;i++)r+=seen[j*W+i]?'.':occupancy[j*W+i]?'o':g[j*W+i]?'#':' ';rows.push(r);}return rows.join('\n');}
  /** A* to the clicked point, or to the nearest free cell within 0.8 m of it */
  findPath(from:THREE.Vector3,to:THREE.Vector3,foyerOpen=true):THREE.Vector3[]{
    const g=this.grid(foyerOpen),snap=(p:THREE.Vector3)=>{const i=Math.floor((p.x+10)/C),j=Math.floor((6.9-p.z)/C);let best=-1,bd=99;
      for(let b=-8;b<=8;b++)for(let a=-8;a<=8;a++){const x=i+a,y=j+b,d=a*a+b*b;if(x>=0&&y>=0&&x<W&&y<H&&!g[y*W+x]&&d<bd){bd=d;best=y*W+x;}}return best;};
    const s=snap(from),t=snap(to);if(s<0||t<0)return[];
    const ti=t%W,tj=(t/W)|0,gs=new Float32Array(W*H).fill(1e9),came=new Int32Array(W*H).fill(-1),done=new Uint8Array(W*H);
    const heap:[number,number][]=[[0,s]];gs[s]=0;
    const push=(f:number,k:number)=>{heap.push([f,k]);let i=heap.length-1;while(i&&heap[(i-1)>>1][0]>heap[i][0]){const p=(i-1)>>1;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
    const pop=()=>{const top=heap[0],l=heap.pop()!;if(heap.length){heap[0]=l;let i=0;for(;;){let m=i;for(const c of[2*i+1,2*i+2])if(c<heap.length&&heap[c][0]<heap[m][0])m=c;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m;}}return top[1];};
    while(heap.length){const k=pop();if(done[k])continue;done[k]=1;
      if(k===t){const path:THREE.Vector3[]=[];for(let p=k;p>=0;p=came[p])path.push(blenderToWorld((p%W+.5)*C,(((p/W)|0)+.5)*C,1.62));
        return path.reverse().filter((_,i,a)=>i%3===0||i===a.length-1);}
      const i=k%W,j=(k/W)|0;
      for(const[di,dj]of DIRS){const ni=i+di,nj=j+dj,nk=nj*W+ni;if(ni<0||nj<0||ni>=W||nj>=H||g[nk]||(di&&dj&&(g[j*W+ni]||g[nj*W+i])))continue;
        const c=gs[k]+Math.hypot(di,dj);if(c<gs[nk]){gs[nk]=c;came[nk]=k;push(c+Math.hypot(ni-ti,nj-tj),nk);}}}
    return[];}
}
