interface RenderEntry{presetId:string;label:string;url:string|null;status:string;mood?:string}
/** PHOTOREAL (R): draggable WebGL-vs-Cycles wipe; snapshot drawer when pending. */
export class PhotorealCompare{
  open=false; wipe=50; presetId='living-dining';
  private entries:RenderEntry[]=[]; private root:HTMLElement|null=null;
  constructor(private canvas:HTMLCanvasElement,
              private currentPreset:()=>string,
              private goPreset:(id:string)=>void){}
  get readyCount(){return this.entries.filter(e=>e.status==='ready').length;}
  async init(){
    try{const r=await fetch('/renders/renders.json');
      if(r.ok)this.entries=(await r.json()).renders??[];}catch{this.entries=[];}
  }
  toggle(){this.open?this.close():this.show();}
  close(){this.open=false;this.root?.remove();this.root=null;}
  scrub(d:number){if(this.open)this.setWipe(this.wipe+d);}
  private setWipe(p:number){
    this.wipe=Math.max(0,Math.min(100,p));
    const img=this.root?.querySelector<HTMLElement>('.pr-img');
    const line=this.root?.querySelector<HTMLElement>('.pr-line');
    if(img)img.style.clipPath=`inset(0 0 0 ${this.wipe}%)`;
    if(line)line.style.left=this.wipe+'%';
  }
  private snapshot(){
    const a=document.createElement('a');
    a.href=this.canvas.toDataURL('image/png');
    a.download=`showroom-${this.presetId}.png`;a.click();
  }
  show(presetId?:string){
    this.presetId=presetId??this.currentPreset();
    if(!this.entries.some(e=>e.presetId===this.presetId))this.presetId='living-dining';
    const entry=this.entries.find(e=>e.presetId===this.presetId);
    this.goPreset(this.presetId);
    this.close();this.open=true;this.wipe=50;
    const root=document.createElement('div');root.id='photoreal';
    root.setAttribute('role','dialog');root.setAttribute('aria-label','Photoreal Cycles comparison');
    root.style.cssText='position:fixed;inset:0;z-index:45;touch-action:none';
    const chips=this.entries.map(e=>
      `<button data-pr="${e.presetId}" class="${e.presetId===this.presetId?'active':''}" `+
      `style="padding:5px 9px;font-size:11px">${e.label}${e.status==='ready'?' •':''}</button>`).join('');
    if(entry?.status==='ready'&&entry.url){
      root.innerHTML=
      `<img class="pr-img" src="${entry.url}" alt="Blender Cycles render — ${entry.label}" `+
      `style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;clip-path:inset(0 0 0 50%)">`+
      `<div class="pr-line" style="position:absolute;top:0;bottom:0;left:50%;width:2px;background:#d4b16e;transform:translateX(-1px)">`+
      `<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:42px;height:42px;border-radius:50%;background:rgba(20,32,46,.85);border:2px solid #d4b16e;color:#d4b16e;display:flex;align-items:center;justify-content:center;font-weight:800">⇔</div></div>`+
      `<div style="position:absolute;top:118px;left:18px" class="card pr-tag">REAL-TIME WEBGL</div>`+
      `<div style="position:absolute;top:118px;right:18px" class="card pr-tag">CYCLES PHOTOREAL · ${entry.label.toUpperCase()}</div>`+
      `<div class="card" style="position:absolute;left:50%;bottom:76px;transform:translateX(-50%);padding:8px 10px;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:94vw">`+
      `<button data-act="wipe">50/50 WIPE</button><button data-act="full">FULL CYCLES</button>`+
      `<button data-act="snap">DOWNLOAD FRAME PNG</button><button data-act="exit">EXIT (R/Esc)</button>${chips}</div>`;
      const drag=(x:number)=>this.setWipe(x/innerWidth*100);
      root.addEventListener('pointerdown',e=>{
        if((e.target as HTMLElement).closest('button'))return;
        drag(e.clientX);
        const mv=(ev:PointerEvent)=>drag(ev.clientX);
        const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);};
        addEventListener('pointermove',mv);addEventListener('pointerup',up);});
      root.addEventListener('dblclick',()=>this.setWipe(50));
    }else{
      root.style.background='rgba(10,16,24,.45)';
      root.innerHTML=
      `<div class="card" style="position:absolute;left:50%;bottom:76px;transform:translateX(-50%);padding:14px 16px;max-width:min(680px,94vw);text-align:center">`+
      `<p style="margin:0 0 6px;font-size:12px;letter-spacing:.08em">CYCLES RENDER PENDING · ${this.readyCount}/${this.entries.length||11} READY</p>`+
      `<p style="margin:0 0 10px;font-size:12px;color:#b9c7d6">Drop matching Blender Cycles PNGs into public/renders/ &amp; set status:'ready' in renders.json to unlock live wipe comparison.</p>`+
      `<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">`+
      `<button data-act="snap">DOWNLOAD CURRENT FRAME PNG</button><button data-act="exit">EXIT (R/Esc)</button>${chips}</div></div>`;
    }
    root.querySelectorAll<HTMLElement>('[data-act]').forEach(b=>b.onclick=()=>{
      const a=b.dataset.act;
      if(a==='exit')this.close(); else if(a==='snap')this.snapshot();
      else if(a==='wipe')this.setWipe(50); else if(a==='full')this.setWipe(0);});
    root.querySelectorAll<HTMLElement>('[data-pr]').forEach(b=>
      b.onclick=()=>this.show(b.dataset.pr));
    document.body.appendChild(root);this.root=root;
  }
  state(){return{open:this.open,wipePercent:this.wipe,presetId:this.presetId,
    readyRenders:this.readyCount,totalPresets:this.entries.length||11};}
}
