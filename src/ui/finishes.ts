import {overrideColor,type MaterialKey} from '../materials/materialLibrary';
import {overrideFloor} from '../materials/floorMaterials';
/** Finishes: six categories, each bound to its own library materials, so changing doors never recolours furniture. */
interface Cat{label:string;keys:MaterialKey[];options:[string,number][]}
export const FINISH_CATEGORIES:Record<string,Cat>={
 floor:{label:'Marble floor',keys:[],options:[['Calacatta Ivory',0xf3ece0],['Statuario Grey',0xd9dad8],['Travertine',0xdcc6a6],['Sandstone',0xcbb693],['Rosa',0xdcc0b2],['Sage Stone',0xb9c0ac],['Slate',0x7e8790],['Nero',0x4a4a50]]},
 wall:{label:'Wall plaster',keys:['wallPlaster'],options:[['Ivory Lime',0xf6f0e6],['Warm Cream',0xf0e2c8],['Greige',0xcabfae],['Sage',0xaeb8a4],['Clay',0xc4a189],['Slate Blue',0x7d93a8],['Charcoal',0x5a5a5e],['Blush',0xdcc0b4]]},
 cabinet:{label:'Cabinet fronts',keys:['cabinetWood'],options:[['Walnut',0xf0e2d0],['Honey Oak',0xffdca4],['Matte Ivory',0xfff8e8],['Sage Matte',0xb8d0b0],['Navy Matte',0x7090b8],['Charcoal',0x8a8a90],['Smoked Oak',0xb09078],['Rosewood',0xe09a7c]]},
 counter:{label:'Countertops',keys:['counterStone'],options:[['Calacatta',0xf5efe4],['Quartz Grey',0xc9c9c6],['Travertine',0xd8c3a5],['Granite',0x8a8d90],['Nero',0x3c3c42],['Butcher Oak',0xb08a5e],['Jade',0x9db8a4],['Slate',0x5c666e]]},
 door:{label:'Main door',keys:['doorWood','doorFlute'],options:[['Fluted Walnut',0x5f4432],['Teak',0x8a6544],['Ivory Lacquer',0xe8e1d4],['Charcoal',0x36363a],['Sage',0x93a58e],['Navy',0x2e4055],['Oak Veneer',0xa07c55],['Oxblood',0x5a2a28]]},
 metal:{label:'Metals and handles',keys:['brassBrushed','brassAntique'],options:[['Brushed Brass',0xd4b16e],['Antique Bronze',0x8a6a45],['Chrome',0xc9ced4],['Matte Black',0x2a2a2c],['Copper',0xb87355],['Nickel',0xb8bcc0],['Champagne',0xdcc79a],['Gunmetal',0x555c63]]}};
const KEY='showroom-finishes';
export class FinishesPanel{
  open=false;selection:Record<string,number>={};onChange:(()=>void)|null=null;private el=document.createElement('div');
  constructor(fromHash?:string){
    try{const v=JSON.parse(fromHash??localStorage.getItem(KEY)??'{}');for(const k in FINISH_CATEGORIES)if(Number.isInteger(v[k])&&v[k]>=0&&v[k]<8)this.selection[k]=v[k];}catch{/* ignore bad state */}
    this.el.id='finishes';this.el.className='card';this.el.hidden=true;this.el.setAttribute('role','dialog');this.el.setAttribute('aria-label','Finishes');document.body.append(this.el);
    this.el.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;
      if(b.id==='finClose')return this.toggle();if(b.id==='finReset')return this.reset();
      const k=b.dataset.cat!,i=+b.dataset.i!;if(this.selection[k]===i)delete this.selection[k];else this.selection[k]=i;this.apply(k);this.save();this.render(`[data-cat="${k}"][data-i="${i}"]`);});
    this.applyAll();}
  private save(){try{Object.keys(this.selection).length?localStorage.setItem(KEY,JSON.stringify(this.selection)):localStorage.removeItem(KEY);}catch{/* private mode */}this.onChange?.();}
  /** clears every override, so the active concept's own colours return */
  reset(){const used=Object.keys(this.selection);this.selection={};used.forEach(k=>this.apply(k));this.save();if(this.open)this.render('#finReset');}
  private apply(k:string){const c=FINISH_CATEGORIES[k],i=this.selection[k],hex=i===undefined?null:c.options[i][1];
    if(k==='floor')overrideFloor(hex);c.keys.forEach(m=>overrideColor(m,hex));}
  applyAll(){Object.keys(this.selection).forEach(k=>this.apply(k));}
  toggle(){this.open=!this.open;this.el.hidden=!this.open;if(this.open)this.render('#finClose');}
  private render(focus?:string){
    this.el.innerHTML=`<div class="planHead"><b>FINISHES</b><button id="finReset">Reset to concept</button><button id="finClose" aria-label="Close finishes">✕</button></div>`+
      Object.entries(FINISH_CATEGORIES).map(([k,c])=>`<div><div class="cat"><b>${c.label}</b><span>${this.selection[k]===undefined?'As concept':c.options[this.selection[k]][0]}</span></div><div class="sw">${
        c.options.map(([n,hex],i)=>`<button data-cat="${k}" data-i="${i}" title="${n}" aria-label="${c.label}: ${n}" aria-pressed="${this.selection[k]===i}" class="${this.selection[k]===i?'on':''}" style="background:#${hex.toString(16).padStart(6,'0')}"></button>`).join('')}</div></div>`).join('');
    if(focus)this.el.querySelector<HTMLElement>(focus)?.focus({preventScroll:true});}
}
