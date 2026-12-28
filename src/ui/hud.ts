export interface HudCallbacks{onPreset?:(name:string)=>void;onTour?:()=>void;onLighting?:(m:string)=>void;onCurtains?:()=>void;onStyle?:(s:string)=>void;onMode?:(m:string)=>void;onPhotoreal?:()=>void}
const PRESETS=['Top-Down 2D Plan','Isometric Cutaway','Foyer Entrance','Puja Room','Grand Living & Dining','Deck & Pool','Master Suite','Junior Suite','Kitchen & Pantry','Bed 3 & Gaming','Baths & Closets'];
export function createHud(cb:HudCallbacks={}){
  const el=(html:string)=>{const d=document.createElement('div');d.innerHTML=html;return d.firstElementChild as HTMLElement;};
  document.body.append(
    el('<div class="card" id="title"><h1>ARCHITECTURAL 3D SHOWROOM</h1><p>3,250 SQ.FT. 3 BHK APARTMENT</p><p class="concept">Concept 2: Modern Italian Opulence</p></div>'),
    el('<div class="card" id="tour"><div class="status">TOUR MODE: FOYER → PUJA → LIVING</div><button aria-label="Previous">|◀</button> <button aria-label="Pause">||</button> <button aria-label="Play">▶</button> <button aria-label="Reset">↻</button><button id="startTour">START TOUR</button></div>'),
    el(`<div class="card" id="presets"><h2>CAMERA PRESETS</h2>${PRESETS.map(p=>`<button data-preset="${p}" class="${p==='Isometric Cutaway'?'active':''}">${p}</button>`).join('')}</div>`),
    el('<div class="card" id="hint">Drag to Orbit · Scroll to Zoom · Tap any room to explore</div>'),
    el(`<div class="card" id="toolbar">
      <button data-light="DAY">☀ DAY</button><button data-light="GOLDEN" class="active">GOLDEN (ACTIVE)</button><button data-light="NIGHT">☾ NIGHT</button>
      <button id="curtains">▭ OPEN / ▭ CLOSE</button>
      <select id="style"><option>CONCEPT 2: MODERN ITALIAN OPULENCE</option><option>MINIMAL LIGHT</option><option>DARK MOODY</option></select>
      <button data-mode="WALK">WALK MODE (WASD)</button><button data-mode="ORBIT" class="active">ORBIT MODE</button>
      <button id="photoreal">PHOTOREAL (R) — BLENDER CYCLES VIEW</button></div>`));
  const wire=(sel:string,fn:(b:HTMLElement)=>void)=>document.querySelectorAll<HTMLElement>(sel).forEach(b=>b.onclick=()=>{
    b.parentElement?.querySelectorAll('button').forEach(x=>{if(x.dataset.preset||x.dataset.light||x.dataset.mode)x.classList.remove('active');});
    if(b.dataset.preset||b.dataset.light||b.dataset.mode)b.classList.add('active'); fn(b);});
  wire('[data-preset]',b=>cb.onPreset?.(b.dataset.preset!));
  wire('[data-light]',b=>{document.querySelectorAll<HTMLElement>('[data-light]').forEach(x=>{
    const m=x.dataset.light!;x.textContent=(m==='DAY'?'☀ DAY':m==='NIGHT'?'☾ NIGHT':'GOLDEN')+(x===b?' (ACTIVE)':'');});
  cb.onLighting?.(b.dataset.light!);});
  wire('[data-mode]',b=>cb.onMode?.(b.dataset.mode!));
  (document.getElementById('startTour') as HTMLElement).onclick=()=>cb.onTour?.();
  (document.getElementById('curtains') as HTMLElement).onclick=()=>cb.onCurtains?.();
  (document.getElementById('photoreal') as HTMLElement).onclick=()=>cb.onPhotoreal?.();
  (document.getElementById('style') as HTMLSelectElement).onchange=e=>cb.onStyle?.((e.target as HTMLSelectElement).value);
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r')cb.onPhotoreal?.();});
}
