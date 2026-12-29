import * as THREE from 'three';
export const FINISH_CATEGORIES:Record<string,{label:string;match:RegExp;options:[string,number][]}>={
 floor:{label:'Floor Stone/Wood',match:/marble|herringbone|oak|walnut.*floor|floor/i,options:
  [['Calacatta Ivory',0xe3ddd2],['Statuario Grey',0xcfd0cc],['Travertine',0xd8c3a5],['European Oak',0x9a7a58],['Smoked Oak',0x6b5138],['Nero Marble',0x3a3a40],['Sandstone',0xcbb693],['Terrazzo',0xd6cfc2]]},
 wall:{label:'Wall Plaster',match:/plaster|wall|lime/i,options:
  [['Ivory Lime',0xe3dcd0],['Warm White',0xefe9dd],['Greige',0xcabfae],['Sage',0xaeb8a4],['Clay',0xc4a189],['Slate Blue',0x7d93a8],['Charcoal',0x4a4a4e],['Blush',0xdcc0b4]]},
 cabinet:{label:'Cabinet Fronts',match:/cabinet|wardrobe|almirah|kitchen.*front|drawer/i,options:
  [['Walnut',0x6e4f36],['Oak',0xa07c55],['Matte Ivory',0xe6dfd2],['Sage Matte',0x8fa08a],['Navy Matte',0x2e4055],['Charcoal',0x3c3c40],['Brass Mesh',0xb08d57],['Fluted Teak',0x7d5a3c]]},
 counter:{label:'Countertops',match:/counter|island|table_top|vanity.*top/i,options:
  [['Calacatta',0xe5dfd4],['Nero',0x2c2c30],['Quartz White',0xf0eee8],['Travertine',0xd8c3a5],['Granite Grey',0x8a8d90],['Butcher Oak',0x9a7a58],['Terrazzo',0xd6cfc2],['Slate',0x4c565e]]},
 door:{label:'Doors',match:/door/i,options:
  [['Fluted Walnut',0x5f4630],['Teak',0x8a6544],['Ivory Lacquer',0xe8e1d4],['Charcoal',0x36363a],['Sage',0x93a58e],['Navy',0x2e4055],['Oak Veneer',0xa07c55],['Bronze Glass',0x7a6a55]]},
 metal:{label:'Metals / Handles',match:/brass|bronze|gold|handle|metal/i,options:
  [['Brushed Brass',0xb08d57],['Antique Bronze',0x8a6a45],['Chrome',0xc9ced4],['Matte Black',0x2a2a2c],['Copper',0xb87355],['Nickel',0xb8bcc0],['Champagne',0xcbb27f],['Gunmetal',0x555c63]]}};
export class FinishesPanel{
  private el:HTMLElement;open=false;selection:Record<string,number>={};
  constructor(private scene:THREE.Scene){
    try{this.selection=JSON.parse(localStorage.getItem('showroom-finishes')||'{}');}catch{this.selection={};}
    this.el=document.createElement('div');this.el.id='finishes';this.el.className='card';
    this.el.style.display='none';document.body.append(this.el);this.render();this.applyAll();}
  private render(){
    this.el.innerHTML=`<div class="planHead"><b>FINISHES</b><button id="finReset">Reset Concept 2</button>
     <button id="finClose" aria-label="Close finishes">✕</button></div>`+
     Object.entries(FINISH_CATEGORIES).map(([k,c])=>`<label>${c.label}
      <select data-fin="${k}"><option value="-1">Concept 2 default</option>
      ${c.options.map(([n],i)=>`<option value="${i}" ${this.selection[k]===i?'selected':''}>${n}</option>`).join('')}
      </select></label>`).join('');
    this.el.querySelector('#finClose')!.addEventListener('click',()=>this.toggle());
    this.el.querySelector('#finReset')!.addEventListener('click',()=>{
      this.selection={};localStorage.removeItem('showroom-finishes');this.render();});
    this.el.querySelectorAll<HTMLSelectElement>('[data-fin]').forEach(s=>
      s.onchange=()=>{const k=s.dataset.fin!,v=+s.value;
        if(v<0)delete this.selection[k];else this.selection[k]=v;
        localStorage.setItem('showroom-finishes',JSON.stringify(this.selection));
        history.replaceState(null,'',location.hash.split('&fin=')[0]+
          (Object.keys(this.selection).length?'&fin='+encodeURIComponent(JSON.stringify(this.selection)):''));
        this.apply(k);});}
  apply(k:string){const c=FINISH_CATEGORIES[k],idx=this.selection[k];if(idx===undefined)return;
    const color=c.options[idx][1];
    this.scene.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;
      const mats=Array.isArray(m.material)?m.material:[m.material];
      for(const mat of mats){const sm=mat as THREE.MeshStandardMaterial;
        if(sm.color&&(c.match.test(m.name)||c.match.test(sm.name)))sm.color.setHex(color);}});}
  applyAll(){Object.keys(this.selection).forEach(k=>this.apply(k));}
  toggle(){this.open=!this.open;this.el.style.display=this.open?'block':'none';if(this.open)this.render();}
}
