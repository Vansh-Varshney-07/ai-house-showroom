interface RenderEntry{presetId:string;label:string;url:string|null;status:string}
/** PHOTOREAL (R): draggable wipe between the live view and the supplied Blender Cycles concept render of that room. */
export class PhotorealCompare{
  open=false;wipe=50;presetId='living-dining';private entries:RenderEntry[]=[];private root:HTMLElement|null=null;
  constructor(private currentPreset:()=>string,private goPreset:(id:string)=>void,private snapshot:()=>void,private onToggle:(open:boolean)=>void){}
  get readyCount(){return this.entries.filter(e=>e.status==='ready'&&e.url).length;}
  async init(){try{const r=await fetch('/renders/renders.json');if(r.ok)this.entries=(await r.json()).renders??[];}catch{this.entries=[];}}
  toggle(){this.open?this.close():this.show();}
  close(){const was=this.open;this.open=false;this.root?.remove();this.root=null;document.body.classList.remove('comparing');if(was)this.onToggle(false);}
  scrub(d:number){if(this.open)this.setWipe(this.wipe+d);}
  private setWipe(p:number){this.wipe=Math.max(0,Math.min(100,p));
    const img=this.root?.querySelector<HTMLElement>('img'),line=this.root?.querySelector<HTMLElement>('.line');
    if(img)img.style.clipPath=`inset(0 0 0 ${this.wipe}%)`;if(line){line.style.left=this.wipe+'%';line.setAttribute('aria-valuenow',String(Math.round(this.wipe)));}}
  show(presetId?:string){
    this.presetId=presetId??this.currentPreset();if(!this.entries.some(e=>e.presetId===this.presetId))this.presetId='living-dining';
    const entry=this.entries.find(e=>e.presetId===this.presetId);this.goPreset(this.presetId);
    const first=!this.open;this.root?.remove();this.open=true;this.wipe=50;document.body.classList.add('comparing');if(first)this.onToggle(true);
    const root=document.createElement('div');root.id='photorealView';root.setAttribute('role','dialog');root.setAttribute('aria-label','Compare with photoreal render');
    const chips=this.entries.map(e=>`<button data-pr="${e.presetId}" class="${e.presetId===this.presetId?'active':''}">${e.label.replace('&','&amp;')}${e.status==='ready'?'':' (pending)'}</button>`).join('');
    const bar=(text:string,acts:string)=>`<div class="card bar"><p>${text}</p>${acts}<button data-act="snap">Save live image</button><button data-act="exit">Exit (R)</button>${chips}</div>`;
    const pending=()=>{root.innerHTML=bar(`There is no photoreal render of this room yet. ${this.readyCount} of ${this.entries.length} are ready.`,'');bind();};
    const bind=()=>{
      root.querySelectorAll<HTMLElement>('[data-act]').forEach(b=>b.onclick=()=>{const a=b.dataset.act;if(a==='exit')this.close();else if(a==='snap')this.snapshot();else this.setWipe(a==='full'?0:50);});
      root.querySelectorAll<HTMLElement>('[data-pr]').forEach(b=>b.onclick=()=>this.show(b.dataset.pr));};
    if(entry?.status==='ready'&&entry.url){
      root.innerHTML=`<img src="${entry.url}" alt="Photoreal render of ${entry.label}" style="clip-path:inset(0 0 0 50%)"/><div class="line" role="slider" tabindex="0" aria-label="Comparison position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" style="left:50%"><i>⇔</i></div>
        <div class="card pr-tag" style="position:absolute;top:24px;left:24px">REAL-TIME 3D</div><div class="card pr-tag" style="position:absolute;top:24px;right:24px">CYCLES CONCEPT RENDER</div>`+
        bar('Drag to compare the live view with the Blender Cycles concept render (its own camera angle)','<button data-act="wipe">Half and half</button><button data-act="full">Full render</button>');
      root.querySelector('img')!.onerror=pending; // never show a broken image
      root.addEventListener('pointerdown',e=>{if((e.target as HTMLElement).closest('.bar'))return;const drag=(x:number)=>this.setWipe(x/innerWidth*100);drag(e.clientX);
        const mv=(ev:PointerEvent)=>drag(ev.clientX),up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);};addEventListener('pointermove',mv);addEventListener('pointerup',up);});
      bind();}
    else pending();
    document.body.append(root);this.root=root;(root.querySelector('.line') as HTMLElement|null)?.focus({preventScroll:true});}
  state(){return{open:this.open,wipePercent:this.wipe,presetId:this.presetId,readyRenders:this.readyCount,totalPresets:this.entries.length};}
}
