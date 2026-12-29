import {CELLS,dimsLabel} from '../camera/worldCoords';
const PRESET:Record<string,string>={EntranceFoyer:'foyer',KitchenBlock:'kitchen',KitchenUtility:'kitchen',PujaRoom:'puja',Drawing:'living-dining',
 DrawingWest:'living-dining',DeckPool:'deck-pool',Bedroom1:'master-suite',Bedroom2:'junior-suite',
 Bed3Block:'bed3-gaming',BathWardrobeEast:'baths-closets',Dressing:'baths-closets',
 WardrobeSouth:'baths-closets',WashroomSouth:'baths-closets'};
export class Plan2DOverlay{
  private el:HTMLElement; open=false;
  constructor(private onJump:(preset:string)=>void,private getPos:()=>{bx:number;by:number}|null){
    this.el=document.createElement('div');this.el.id='plan2d';this.el.className='card';
    this.el.style.display='none';document.body.append(this.el);}
  svgString(){
    const S=34,W=20*S+40,H=13.75*S+70,pos=this.getPos();
    const rooms=CELLS.map(c=>{const x=20+c.x0*S,y=20+(13.75-c.y1)*S,w=(c.x1-c.x0)*S,h=(c.y1-c.y0)*S;
      return `<g class="room" data-cell="${c.id}" style="cursor:pointer">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#24384e" stroke="#d9b878" stroke-width="1.4"/>
      <text x="${x+w/2}" y="${y+h/2-4}" fill="#eef3f8" font-size="10" text-anchor="middle">${c.name}</text>
      <text x="${x+w/2}" y="${y+h/2+10}" fill="#93a7ba" font-size="8" text-anchor="middle">${dimsLabel(c)}</text></g>`;}).join('');
    const dot=pos?`<circle cx="${20+pos.bx*S}" cy="${20+(13.75-pos.by)*S}" r="6" fill="#d9b878" stroke="#131d29" stroke-width="2"/><text x="${28+pos.bx*S}" y="${16+(13.75-pos.by)*S}" fill="#d9b878" font-size="9">you are here</text>`:'';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%">
    <rect width="${W}" height="${H}" fill="#131d29"/>${rooms}${dot}
    <text x="${W-34}" y="34" fill="#d9b878" font-size="16">N ↑</text>
    <line x1="20" y1="${H-24}" x2="${20+3*S}" y2="${H-24}" stroke="#d9b878" stroke-width="3"/>
    <text x="20" y="${H-8}" fill="#93a7ba" font-size="9">0 ——— 3 m · 3,250 sq.ft. 3BHK · Design visualization — not a construction drawing</text></svg>`;}
  toggle(){this.open=!this.open;this.el.style.display=this.open?'block':'none';
    if(!this.open)return;
    this.el.innerHTML=`<div class="planHead"><b>2D PLAN</b><span>Click a room to jump there</span>
      <button id="planSave">Save as SVG</button><button id="planClose" aria-label="Close plan">✕</button></div>${this.svgString()}`;
    this.el.querySelector('#planClose')!.addEventListener('click',()=>this.toggle());
    this.el.querySelector('#planSave')!.addEventListener('click',()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([this.svgString()],{type:'image/svg+xml'}));
      a.download='3250sqft-3bhk-plan.svg';a.click();URL.revokeObjectURL(a.href);});
    this.el.querySelectorAll<HTMLElement>('.room').forEach(g=>
      g.addEventListener('click',()=>{const p=PRESET[g.dataset.cell!];
        if(p){this.toggle();this.onJump(p);}}));}
}
