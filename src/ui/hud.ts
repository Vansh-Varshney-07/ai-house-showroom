export interface HudCallbacks{
  onPreset?:(label:string)=>void;onTour?:()=>void;onTourPrev?:()=>void;
  onTourNext?:()=>void;onTourPlay?:()=>void;onTourLoop?:()=>void;
  onLighting?:(m:string)=>void;onCurtains?:()=>void;onStyle?:(s:string)=>void;
  onMode?:(m:string)=>void;onPhotoreal?:()=>void;onCutaway?:()=>void;
  onPlan?:()=>void;onFinishes?:()=>void;onLamps?:()=>void;onSun?:(d:number)=>void}
export interface HudApi{
  announce:(msg:string)=>void;
  setActivePreset:(label:string|null)=>void;
  setTour:(status:string,index:number,count:number,label:string,progress:number,loop:boolean)=>void;
  setMode:(m:string)=>void; setMood:(m:string)=>void; toast:(msg:string)=>void;
  setDoors:(open:boolean)=>void; setCutaway:(h:number)=>void; setConcept:(c:string,title:string)=>void;}
const PRESETS=['Top-Down 2D Plan','Isometric Cutaway','Foyer Entrance','Puja Room','Grand Living & Dining','Deck & Pool','Master Suite','Junior Suite','Kitchen & Pantry','Bed 3 & Gaming','Baths & Closets'];
export function createHud(cb:HudCallbacks={}):HudApi{
  const el=(html:string)=>{const d=document.createElement('div');d.innerHTML=html;return d.firstElementChild as HTMLElement;};
  document.body.append(
    el('<div class="card" id="title"><h1>ARCHITECTURAL 3D SHOWROOM</h1><p>3,250 SQ.FT. 3 BHK APARTMENT</p><p class="concept">Concept 2: Modern Italian Opulence</p></div>'),
    el('<div class="card" id="tour"><div class="status" id="tourStatus">TOUR MODE: FOYER → LIVING → PUJA</div><button id="tourPrev" aria-label="Previous">|◀</button> <button id="tourPlay" aria-label="Play/Pause">▶</button> <button id="tourNext" aria-label="Next">▶|</button> <button id="tourLoop" class="loopOn" aria-label="Loop">↻</button><button id="startTour">START TOUR</button><div id="tourBar"><div id="tourFill"></div></div></div>'),
    el(`<div class="card" id="presets"><h2>CAMERA PRESETS</h2>${PRESETS.map(p=>`<button data-preset="${p}" class="${p==='Isometric Cutaway'?'active':''}">${p}</button>`).join('')}</div>`),
    el('<div class="card" id="hint">Drag to Orbit · Scroll to Zoom · Tap any room to explore</div>'),
    el(`<div class="card" id="toolbar">
      <button data-light="DAY">☀ DAY</button><button data-light="GOLDEN" class="active">GOLDEN (ACTIVE)</button><button data-light="NIGHT">☾ NIGHT</button>
      <button id="curtains">DOORS: CLOSED</button>
      <button id="cutaway" title="Wall cutaway height">WALL 1.2m</button>
      <select id="style" aria-label="Concept"><option value="c2" title="Concept 2: Modern Italian Opulence">CONCEPT 2: ITALIAN</option><option value="c1" title="Concept 1: Warm Travertine Minimal">CONCEPT 1: TRAVERTINE</option><option value="c3" title="Concept 3: Midnight Nero Luxe">CONCEPT 3: NERO</option></select>
      <button data-mode="WALK">WALK (WASD)</button><button data-mode="ORBIT" class="active">ORBIT</button>
      <button id="photoreal" title="Compare Blender Cycles render">PHOTOREAL (R)</button>
      <button id="plan2dBtn">2D PLAN</button><button id="finishesBtn">FINISHES</button>
      <button id="lampsBtn" class="active" aria-pressed="true" title="Lamps (L)">LAMPS</button>
      <button id="sunPrev" title="Sun earlier ([)">☀−</button><button id="sunNext" title="Sun later (])">☀+</button></div>`),
    el('<div class="card" id="toast" style="display:none"></div>'),
    el('<div id="srLive" aria-live="polite"></div>'),
    el('<button class="card" id="hudChip">Press H or tap to show HUD</button>'));
  const $=(id:string)=>document.getElementById(id)!;
  const api:HudApi={
    announce(msg){const n=$('srLive');if(n)n.textContent=msg;},
    setActivePreset(label){document.querySelectorAll<HTMLElement>('[data-preset]')
      .forEach(x=>x.classList.toggle('active',x.dataset.preset===label));},
    setTour(status,index,count,label,progress,loop){
      $('tourStatus').textContent=status==='IDLE'
        ?'TOUR MODE: FOYER → LIVING → PUJA'
        :`STOP ${index+1}/${count} · ${label.toUpperCase()}`;
      $('startTour').textContent=status==='IDLE'?'START TOUR':'STOP TOUR';
      $('tourPlay').textContent=status==='PLAYING'?'||':'▶';
      $('tourLoop').classList.toggle('loopOn',loop);
      ($('tourFill') as HTMLElement).style.width=(progress*100).toFixed(1)+'%';},
    setMode(m){document.querySelectorAll<HTMLElement>('[data-mode]')
      .forEach(x=>x.classList.toggle('active',x.dataset.mode===m));},
    setMood(m){document.querySelectorAll<HTMLElement>('[data-light]').forEach(x=>{
      const k=x.dataset.light!;x.classList.toggle('active',k===m);
      x.textContent=(k==='DAY'?'☀ DAY':k==='NIGHT'?'☾ NIGHT':'GOLDEN')+(k===m?' (ACTIVE)':'');x.setAttribute('aria-pressed',String(k===m));});api.announce(m+' lighting enabled');},
    toast(msg){const t=$('toast');t.textContent=msg;t.style.display='block';
      setTimeout(()=>t.style.display='none',3200);},
    setDoors(open){const b=$('curtains');b.textContent=open?'DOORS: OPEN':'DOORS: CLOSED';
      b.classList.toggle('active',open);b.setAttribute('aria-pressed',String(open));api.announce(open?'Doors opened':'Doors closed');},
    setCutaway(h){$('cutaway').textContent=`WALL ${h.toFixed(h<1?2:1)}m`;},
    setConcept(c,title){($('style') as HTMLSelectElement).value=c;
      const t=document.querySelector('#title .concept');if(t)t.textContent=title;}};
  document.querySelectorAll<HTMLElement>('[data-preset]').forEach(b=>
    b.onclick=()=>cb.onPreset?.(b.dataset.preset!));
  document.querySelectorAll<HTMLElement>('[data-light]').forEach(b=>
    b.onclick=()=>{api.setMood(b.dataset.light!);cb.onLighting?.(b.dataset.light!);});
  document.querySelectorAll<HTMLElement>('[data-mode]').forEach(b=>
    b.onclick=()=>cb.onMode?.(b.dataset.mode!));
  $('startTour').onclick=()=>cb.onTour?.();
  $('tourPrev').onclick=()=>cb.onTourPrev?.();
  $('tourNext').onclick=()=>cb.onTourNext?.();
  $('tourPlay').onclick=()=>cb.onTourPlay?.();
  $('tourLoop').onclick=()=>cb.onTourLoop?.();
  $('curtains').onclick=()=>{
    dispatchEvent(new CustomEvent('showroom:doorsToggle')); // DoorController owns state
    cb.onCurtains?.();};
  $('cutaway').onclick=()=>cb.onCutaway?.();
  $('photoreal').onclick=()=>cb.onPhotoreal?.();
  $('plan2dBtn').onclick=()=>cb.onPlan?.();
  $('finishesBtn').onclick=()=>cb.onFinishes?.();
  $('lampsBtn').onclick=()=>cb.onLamps?.();
  $('sunPrev').onclick=()=>cb.onSun?.(-1);
  $('sunNext').onclick=()=>cb.onSun?.(1);
  $('hudChip').onclick=()=>document.body.classList.remove('hud-hidden');
  document.querySelectorAll('button').forEach(b=>{
    if(!b.getAttribute('aria-label'))b.setAttribute('aria-label',b.textContent?.trim()||'button');});
  ($('style') as HTMLSelectElement).onchange=e=>
    cb.onStyle?.((e.target as HTMLSelectElement).value);
  return api;
}
