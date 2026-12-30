import {CELLS,OPENINGS,PANES,PLAN,buildEdges} from '../data/layout';
import {GRID,occupancy} from '../camera/occupancy';
/** Vector floor plan drawn from the same data as the 3D shell, with true furniture footprints. */
const S=46,PX=64,PY=58,W=PLAN.width*S+PX*2,H=PLAN.depth*S+PY*2+34;
const X=(bx:number)=>+(PX+bx*S).toFixed(1),Y=(by:number)=>+(PY+(PLAN.depth-by)*S).toFixed(1);
export const feet=(m:number)=>{let i=Math.round(m*39.3701);const f=Math.floor(i/12);i-=f*12;return`${f}'${i?`-${i}"`:''}`;};
const esc=(s:string)=>s.replace(/&/g,'&amp;');
/** outline of the furniture grid as closed loops (marching squares, chamfered corners) */
function furniturePath(){
  const{w,h,cell}=GRID,v=(i:number,j:number)=>i>=0&&j>=0&&i<w&&j<h&&occupancy[j*w+i]?1:0,next=new Map<string,string[]>();
  const seg=(a:[number,number],b:[number,number])=>{const k=a.join();next.set(k,[...(next.get(k)??[]),b.join()]);};
  for(let j=-1;j<h;j++)for(let i=-1;i<w;i++){const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1),n=a|b<<1|c<<2|d<<3;if(!n||n===15)continue;
    const B:[number,number]=[i+1,j+.5],R:[number,number]=[i+1.5,j+1],T:[number,number]=[i+1,j+1.5],L:[number,number]=[i+.5,j+1];
    const m:Record<number,[number,number][][]>={1:[[B,L]],2:[[R,B]],3:[[R,L]],4:[[T,R]],5:[[B,R],[T,L]],6:[[T,B]],7:[[T,L]],8:[[L,T]],9:[[B,T]],10:[[L,B],[R,T]],11:[[R,T]],12:[[L,R]],13:[[B,R]],14:[[L,B]]};
    for(const[p,q]of m[n])seg(p,q);}
  let out='';
  while(next.size){const start=next.keys().next().value as string;let k=start;const pts:string[]=[];
    for(;;){const list=next.get(k);if(!list)break;const nx=list.pop()!;if(!list.length)next.delete(k);const[x,y]=k.split(',').map(Number);pts.push(X(x*cell)+' '+Y(y*cell));k=nx;if(k===start)break;}
    if(pts.length>6)out+='M'+pts.join('L')+'Z';}
  return out;}
export class Plan2DOverlay{
  open=false;private el=document.createElement('div');private back:HTMLElement|null=null;
  constructor(private onJump:(cell:string)=>void,private getPos:()=>{bx:number;by:number;yaw:number}|null){
    this.el.id='plan2d';this.el.className='card';this.el.hidden=true;this.el.setAttribute('role','dialog');this.el.setAttribute('aria-label','2D floor plan');document.body.append(this.el);
    const pick=(t:EventTarget|null)=>{const c=(t as HTMLElement).closest<HTMLElement>('.room')?.dataset.cell;if(c){this.toggle();this.onJump(c);}};
    this.el.addEventListener('click',e=>{const id=(e.target as HTMLElement).closest('button')?.id;if(id==='planClose')this.toggle();else if(id==='planSave')this.save();else pick(e.target);});
    this.el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if((e.target as HTMLElement).closest('.room')){e.preventDefault();e.stopPropagation();pick(e.target);}}else if(e.key==='Escape'){e.stopPropagation();this.toggle();}});}
  private save(){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([this.svgString()],{type:'image/svg+xml'}));a.href=u;a.download='3250sqft-3bhk-plan.svg';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  svgString(){
    const line=(axis:string,c:number,a:number,b:number,col:string,w:number,extra='')=>`<line x1="${X(axis==='y'?a:c)}" y1="${Y(axis==='y'?c:a)}" x2="${X(axis==='y'?b:c)}" y2="${Y(axis==='y'?c:b)}" stroke="${col}" stroke-width="${w}" ${extra}/>`;
    const fill=(id:string,outdoor?:boolean)=>outdoor?'#3d342b':/Bath|Wash|PassageSouth/.test(id)?'#2f4356':/Bed|Dressing|Wardrobe|Kitchen/.test(id)?'#3b3a3c':'#33475b';
    const rooms=CELLS.map(c=>`<rect x="${X(c.x0)}" y="${Y(c.y1)}" width="${(c.x1-c.x0)*S}" height="${(c.y1-c.y0)*S}" fill="${fill(c.id,c.outdoor)}"/>`).join('');
    const walls=buildEdges().map(e=>e.kind==='wall'?line(e.axis,e.coord,e.a-.05,e.b+.05,'#f1ead9',5.5):line(e.axis,e.coord,e.a,e.b,'#d9b878',1.4)).join('');
    const pool=`<rect x="${X(10.35)}" y="${Y(14.76)}" width="${3.7*S}" height="${2.04*S}" rx="3" fill="#1a98b3" stroke="#d8cbb0" stroke-width="4"/>`;
    const glass=PANES.map(p=>line(p.axis,p.coord+(p.slide?.035:-.035),p.a,p.b,'#9fdcea',2.2)).join('');
    const doors=OPENINGS.filter(o=>o[4]==='door'||o[4]==='entry').map(([ax,c,a,b,k])=>{
      const leaf=(hinge:number,end:number,dir:number)=>{const r=Math.abs(end-hinge)*S,p=ax==='y'?[X(hinge),Y(c)]:[X(c),Y(hinge)],q=ax==='y'?[X(hinge),Y(c+dir*Math.abs(end-hinge))]:[X(c+dir*Math.abs(end-hinge)),Y(hinge)],e=ax==='y'?[X(end),Y(c)]:[X(c),Y(end)];
        const cross=(q[0]-p[0])*(e[1]-p[1])-(q[1]-p[1])*(e[0]-p[0]);
        return k==='entry'?`<path d="M${p}L${q}" stroke="#d9b878" stroke-width="3"/><path d="M${q}A${r} ${r} 0 0 ${cross>0?1:0} ${e}" fill="none" stroke="#d9b878" stroke-width="1"/>`:`<path d="M${p}L${q}A${r} ${r} 0 0 ${cross>0?1:0} ${e}" fill="none" stroke="#d9b878" stroke-width="1" stroke-dasharray="4 3"/>`;};
      return k==='entry'?leaf(a,(a+b)/2,1)+leaf(b,(a+b)/2,1):leaf(a,b,ax==='y'?-1:1);}).join('');
    const labels=CELLS.map(c=>{const w=c.x1-c.x0,d=c.y1-c.y0,x=X((c.x0+c.x1)/2),y=Y((c.y0+c.y1)/2),tall=w<1.7&&d>w,fs=Math.min(15,Math.max(10,(tall?d:w)*S/(c.name.length*.62)));
      const words=c.name.split(' '),lines=c.name.length*fs*.58>(tall?d:w)*S-8&&words.length>1?[words.slice(0,Math.ceil(words.length/2)).join(' '),words.slice(Math.ceil(words.length/2)).join(' ')]:[c.name];
      const dfs=Math.min(11.5,Math.max(8.5,((tall?d:w)*S-10)/8.2)),dim=[`${feet(w)} × ${feet(d)}`,`${w.toFixed(2)} × ${d.toFixed(2)} m`],n=lines.length*fs*1.15+dfs*2.4,h=n+8,bw=Math.min((tall?d:w)*S-6,Math.max(...lines.map(l=>l.length*fs*.6),dfs*8.4)+12);let ty=-n/2+fs*.85;
      const t=lines.map(l=>{const r=`<text y="${ty.toFixed(1)}" font-size="${fs.toFixed(1)}" font-weight="700" fill="#fff">${esc(l)}</text>`;ty+=fs*1.15;return r;}).join('')+dim.map(l=>{const r=`<text y="${ty.toFixed(1)}" font-size="${dfs.toFixed(1)}" fill="#e8dcc0">${l}</text>`;ty+=dfs*1.2;return r;}).join('');
      return`<g class="room" data-cell="${c.id}" tabindex="0" role="button" aria-label="${esc(c.name)}, ${w.toFixed(1)} by ${d.toFixed(1)} metres"><rect class="hit" x="${X(c.x0)}" y="${Y(c.y1)}" width="${w*S}" height="${d*S}" fill="transparent"/><g transform="translate(${x} ${y})${tall?' rotate(-90)':''}" text-anchor="middle" pointer-events="none"><rect x="${-bw/2}" y="${-h/2}" width="${bw}" height="${h}" rx="4" fill="#131d29" fill-opacity=".74"/>${t}</g></g>`;}).join('');
    const p=this.getPos(),here=p?`<g transform="translate(${X(p.bx)} ${Y(p.by)}) rotate(${(-p.yaw*180/Math.PI).toFixed(1)})"><path d="M0 0L-22 -44A50 50 0 0 1 22 -44Z" fill="#d9b878" fill-opacity=".45"/></g><circle cx="${X(p.bx)}" cy="${Y(p.by)}" r="7" fill="#d9b878" stroke="#131d29" stroke-width="2.5"/><text x="${X(p.bx)+12}" y="${Y(p.by)+4}" fill="#ffe2a6" font-size="12" font-weight="700" paint-order="stroke" stroke="#131d29" stroke-width="3">You are here</text>`:'';
    const dimH=`${line('y',-.5,0,20,'#9db0c2',1)}<text x="${X(10)}" y="${Y(-.5)-5}" text-anchor="middle" font-size="12" fill="#c9d6e2">20.00 m (${feet(20)})</text>`,dimV=`${line('x',-.6,0,15,'#9db0c2',1)}<text transform="translate(${X(-.6)-6} ${Y(7.5)}) rotate(-90)" text-anchor="middle" font-size="12" fill="#c9d6e2">15.00 m (${feet(15)})</text>`;
    const by=H-20,scale=`<g><rect x="${PX}" y="${by-6}" width="${S}" height="6" fill="#f1ead9"/><rect x="${PX+S}" y="${by-6}" width="${S}" height="6" fill="#5d7286"/><rect x="${PX+2*S}" y="${by-6}" width="${3*S}" height="6" fill="#f1ead9"/>${[0,1,2,5].map(m=>`<text x="${PX+m*S}" y="${by+12}" font-size="11" fill="#c9d6e2" text-anchor="middle">${m}${m===5?' m':''}</text>`).join('')}</g>`;
    const north=`<g transform="translate(${W-32} 40)"><path d="M0-22L9 12L0 5L-9 12Z" fill="#d9b878"/><text y="28" text-anchor="middle" font-size="14" font-weight="700" fill="#d9b878">N</text></g>`;
    return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Inter,system-ui,sans-serif"><rect width="${W}" height="${H}" fill="#1a2a3b"/>${rooms}<path d="${furniturePath()}" fill="#c9b48f" fill-opacity=".5" fill-rule="evenodd" stroke="#e8dcc0" stroke-width=".9"/>${pool}${glass}${walls}${doors}${labels}${here}${dimH}${dimV}${scale}${north}<text x="${W-PX}" y="${by}" text-anchor="end" font-size="12" fill="#b9c7d6">3,250 sq.ft. 3 BHK. Design visualization, not a construction drawing.</text></svg>`;}
  toggle(){this.open=!this.open;this.el.hidden=!this.open;
    if(!this.open){this.back?.focus({preventScroll:true});return;}
    this.back=document.activeElement as HTMLElement;
    this.el.innerHTML=`<div class="planHead"><b>2D PLAN</b><span>Select a room to fly into it</span><button id="planSave">Save as SVG</button><button id="planClose" aria-label="Close plan">✕</button></div><div class="scroll">${this.svgString()}</div>`;
    this.el.querySelector<HTMLElement>('#planClose')!.focus({preventScroll:true});}
}
