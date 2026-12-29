import * as THREE from 'three';
import {CELLS,blenderToWorld} from './worldCoords';
import {OPENINGS} from './walkController';
export interface StandingSpot{id:string;label:string;bx:number;by:number;pos:THREE.Vector3}
const SPOT_DEFS:[string,string,number,number][]=[
 ['foyer','Foyer',9.8,2.2],['puja','Puja',7.0,3.15],['living','Living',8.6,9.2],
 ['dining','Dining',13.4,8.9],['deck','Deck',10.5,11.0],['kitchen','Kitchen',4.6,2.2],
 ['pantry','Pantry',1.2,2.2],['utility','Utility',6.6,1.4],['master','Master Bed',16.8,8.8],
 ['master-bath','Master Bath',17.2,5.5],['junior','Junior Bed',16.8,2.3],
 ['room1','Room 1 Dressing',12.05,3.2],['room2','Room 2 Closet',13.6,3.2],
 ['room3','Room 3 Bath',13.4,1.15],['bed3','Bed 3',3.2,8.8],['gaming','Gaming Room',5.6,7.6],
 ['passage-west','PassageWest',1.8,5.5],['drawing-west','DrawingWest',4.2,5.5]];
export const standingSpots:StandingSpot[]=SPOT_DEFS.map(([id,label,bx,by])=>
 ({id,label,bx,by,pos:blenderToWorld(bx,by,1.62)}));
const W=200,H=138,CELL=0.1; // blender x 0..20, y 0..13.8
export class WalkNav{
  private furniture:{x0:number;y0:number;x1:number;y1:number}[]=[];
  refreshFurniture(root:THREE.Object3D){
    this.furniture=[];const box=new THREE.Box3(),size=new THREE.Vector3();
    root.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh||!m.visible)return;
      if(/floor|rug|wall|ceiling|leaf|foliage|plant|glass|mirror|jaali|curtain|led|pool|water|deck.*floor|slab/i.test(m.name))return;
      box.setFromObject(m);box.getSize(size);
      if(size.y<0.25||size.y>1.8||box.max.y<0.3||size.x>2.2||size.z>2.2||size.x*size.z<0.04||size.x*size.z>3.5)return; // merged zone meshes excluded
      // world -> blender: bx=x+10, by=6.9-z
      this.furniture.push({x0:box.min.x+10,x1:box.max.x+10,y0:6.9-box.max.z,y1:6.9-box.min.z});});
  }
  private insideCell(bx:number,by:number){return CELLS.some(c=>bx>=c.x0&&bx<=c.x1&&by>=c.y0&&by<=c.y1);}
  private nearWall(bx:number,by:number,r:number,doorsOpen:boolean){
    // distance to cell edges, ignoring opening gaps (and foyer door if closed)
    for(const c of CELLS){
      const edges:[string,number,number,number][]=[
        ['y',c.y0,c.x0,c.x1],['y',c.y1,c.x0,c.x1],['x',c.x0,c.y0,c.y1],['x',c.x1,c.y0,c.y1]];
      for(const[axis,coord,a,b]of edges){
        const along=axis==='y'?bx:by,dist=Math.abs((axis==='y'?by:bx)-coord);
        if(dist>=r||along<a-r||along>b+r)continue;
        const gap=OPENINGS.some(([oa,oc,of,ot])=>oa===axis&&Math.abs(oc-coord)<0.01&&along>=of&&along<=ot);
        const foyerDoor=axis==='y'&&Math.abs(coord-0.45)<0.01&&along>=9.2&&along<=10.45;
        if(gap&&!(foyerDoor&&!doorsOpen))continue;
        // interior shared edge with opening elsewhere still blocks here
        return true;}}
    return false;}
  blocked(bx:number,by:number,r=0.2,doorsOpen=true,useFurniture=true){
    if(bx<0.05||bx>19.95||by<0.05||by>13.7)return true;
    if(!this.insideCell(bx,by))return true;
    if(this.nearWall(bx,by,r,doorsOpen))return true;
    if(useFurniture)for(const f of this.furniture)
      if(bx>f.x0-r&&bx<f.x1+r&&by>f.y0-r&&by<f.y1+r)return true;
    return false;}
  private grid(doorsOpen:boolean,useFurniture:boolean){
    const g=new Uint8Array(W*H);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++)
      g[j*W+i]=this.blocked((i+0.5)*CELL,(j+0.5)*CELL,0.2,doorsOpen,useFurniture)?1:0;
    return g;}
  /** Flood fill from foyer, 20cm body radius, 0.10m grid. */
  runWalkTest(doorsOpen=true){
    const g=this.grid(doorsOpen,true);
    const start=standingSpots[0];
    const si=Math.floor(start.bx/CELL),sj=Math.floor(start.by/CELL);
    const seen=new Uint8Array(W*H);const q:[number,number][]=[[si,sj]];
    seen[sj*W+si]=1;let stuck=0;
    while(q.length){const[i,j]=q.pop()!;
      for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
        const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;
        if(seen[nj*W+ni]||g[nj*W+ni])continue;
        if(di&&dj&&(g[j*W+ni]||g[nj*W+i]))continue;
        seen[nj*W+ni]=1;q.push([ni,nj]);}}
    const unreachable:{spot:string;blockedBy:string}[]=[];let reached=0;
    for(const s of standingSpots){
      // reachable if any free seen cell within 0.45m of spot centre
      let ok=false;
      for(let j=0;j<H&&!ok;j++)for(let i=0;i<W;i++){
        if(!seen[j*W+i])continue;
        const dx=(i+0.5)*CELL-s.bx,dy=(j+0.5)*CELL-s.by;
        if(dx*dx+dy*dy<0.65*0.65){ok=true;break;}}
      if(ok)reached++;else{stuck++;unreachable.push({spot:s.id,
        blockedBy:doorsOpen?'furniture/wall pinch (check navgrid overlay)':'closed foyer door / pinch'});}}
    return{doorsOpen,reachedSpots:reached,totalSpots:standingSpots.length,
      unreachable,stuckEvents:stuck,bodyRadiusM:0.2,gridM:CELL,furnitureBoxes:this.furniture.length};}
  /** A* on navgrid, returns world waypoints (y=1.62). */
  findPath(from:THREE.Vector3,to:THREE.Vector3):THREE.Vector3[]{
    const g=this.grid(true,true);
    const toCell=(p:THREE.Vector3)=>[Math.floor((p.x+10)/CELL),Math.floor((6.9-p.z)/CELL)] as const;
    let[si,sj]=toCell(from);const[ti,tj]=toCell(to);
    const free=(i:number,j:number)=>i>=0&&j>=0&&i<W&&j<H&&!g[j*W+i];
    if(!free(si,sj)){outer:for(let r=1;r<8;r++)for(let j=sj-r;j<=sj+r;j++)for(let i=si-r;i<=si+r;i++)
      if(free(i,j)){si=i;sj=j;break outer;}}
    if(!free(ti,tj))return[];
    const open=new Map<number,number>(),came=new Map<number,number>(),gs=new Map<number,number>();
    const h=(i:number,j:number)=>Math.hypot(i-ti,j-tj);
    const start=sj*W+si;gs.set(start,0);open.set(start,h(si,sj));
    while(open.size){
      let cur=-1,best=1e9;for(const[k,v]of open)if(v<best){best=v;cur=k;}
      open.delete(cur);const ci=cur%W,cj=(cur/W)|0;
      if(ci===ti&&cj===tj){const path:THREE.Vector3[]=[];let k=cur;
        while(k!==undefined){const i=k%W,j=(k/W)|0;
          path.push(blenderToWorld((i+0.5)*CELL,(j+0.5)*CELL,1.62));k=came.get(k)!;}
        return path.reverse().filter((_,idx,a)=>idx%3===0||idx===a.length-1);}
      for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
        const ni=ci+di,nj=cj+dj;if(!free(ni,nj))continue;
        if(di&&dj&&(!free(ci+di,cj)||!free(ci,cj+dj)))continue;
        const nk=nj*W+ni,ng=(gs.get(cur)??0)+Math.hypot(di,dj);
        if(ng<(gs.get(nk)??1e9)){gs.set(nk,ng);came.set(nk,cur);open.set(nk,ng+h(ni,nj));}}}
    return[];}
}
