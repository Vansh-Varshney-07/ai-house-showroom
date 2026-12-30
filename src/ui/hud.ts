import {ICON} from './icons';
import {PRESETS} from '../camera/cameraPresets';
export interface HudCallbacks{
  onPreset:(label:string)=>void;onTour:()=>void;onTourPrev:()=>void;onTourNext:()=>void;onTourPlay:()=>void;onTourLoop:()=>void;
  onLighting:(m:string)=>void;onDoors:()=>void;onCurtains:()=>void;onStyle:(s:string)=>void;onMode:(m:string)=>void;onPhotoreal:()=>void;
  onCutaway:()=>void;onPlan:()=>void;onFinishes:()=>void;onLamps:()=>void;onSunHour:(h:number)=>void;onSnapshot:()=>void;onVr:()=>void}
export type HudApi=ReturnType<typeof createHud>;
const CONCEPTS:Record<string,[string,string]>={c2:['CONCEPT 2: MODERN ITALIAN OPULENCE','CONCEPT 2: ITALIAN'],c1:['CONCEPT 1: WARM TRAVERTINE MINIMAL','CONCEPT 1: TRAVERTINE'],c3:['CONCEPT 3: MIDNIGHT NERO LUXE','CONCEPT 3: NERO']};
const el=(html:string)=>{const d=document.createElement('div');d.innerHTML=html.trim();return d.firstElementChild as HTMLElement;};
const hourLabel=(h:number)=>`${String(Math.floor(h)).padStart(2,'0')}:${h%1?'30':'00'}`;
export function createHud(cb:HudCallbacks){
  const presets=PRESETS.filter(p=>p.hud).map(p=>p.label);
  document.body.append(
    el('<header class="card" id="title"><h1>ARCHITECTURAL 3D SHOWROOM</h1><p>3,250 SQ.FT. 3 BHK APARTMENT</p><p class="concept">Concept 2: Modern Italian Opulence</p></header>'),
    el(`<section class="card" id="tour" aria-label="Guided tour"><div class="status" id="tourStatus"></div><div class="row"><button id="tourPrev" class="bare" aria-label="Previous stop">${ICON.prev}</button><button id="tourPlay" class="bare" aria-label="Play or pause tour">${ICON.play}</button><button id="tourNext" class="bare" aria-label="Next stop">${ICON.next}</button><button id="tourLoop" class="bare on" aria-label="Loop tour" aria-pressed="true">${ICON.loop}</button><button id="startTour">START TOUR</button></div><div id="tourBar"><div id="tourFill"></div></div></section>`),
    el(`<nav class="card" id="presets" aria-label="Camera presets"><h2>CAMERA PRESETS</h2>${presets.map(p=>`<button data-preset="${p.replace('&','&amp;')}" aria-pressed="false">${p.replace('&','&amp;')}</button>`).join('')}</nav>`),
    el('<div class="card" id="hint">Drag to Orbit &nbsp;–&nbsp; Scroll to Zoom &nbsp;–&nbsp; Tap any room to explore</div>'),
    el(`<div class="card" id="toolbar" role="toolbar" aria-label="View controls">
      <button data-light="DAY"></button><button data-light="GOLDEN"></button><button data-light="NIGHT"></button><i class="sep"></i>
      <button id="doorsBtn" title="Open or close every door (O / C)"></button><button id="cutaway" title="Wall height: cutaway, full, plan"></button><i class="sep"></i>
      <select id="style" aria-label="Interior concept">${Object.keys(CONCEPTS).map(k=>`<option value="${k}"></option>`).join('')}</select><i class="sep"></i>
      <button data-mode="WALK" title="Walk mode (V)">${ICON.walk}<span>WALK<em> MODE</em> (WASD)</span></button><button data-mode="ORBIT">${ICON.orbit}<span>ORBIT<em> MODE</em></span></button>
      <button id="photoreal" title="Compare with the Blender Cycles render (R)">${ICON.photo}<span>PHOTOREAL (R)</span></button>
      <button id="moreBtn" aria-expanded="false" aria-controls="more" title="Curtains, lamps, sun, plan, finishes">${ICON.more}<span>MORE</span></button></div>`),
    el(`<div class="card" id="more" hidden><button id="curtainsBtn" aria-pressed="false">${ICON.curtain}<span>CURTAINS: OPEN</span></button><button id="lampsBtn" aria-pressed="true" class="active">${ICON.lamp}<span>LAMPS: ON</span></button>
      <button id="plan2dBtn">${ICON.plan}<span>2D PLAN</span></button><button id="finishesBtn">${ICON.swatch}<span>FINISHES</span></button>
      <button id="snapBtn">${ICON.shot}<span>SAVE IMAGE</span></button><button id="vrBtn" hidden>${ICON.vr}<span>ENTER VR</span></button>
      <label class="sun"><span>SUN <b id="sunLabel">BY MOOD</b></span><input id="sunRange" type="range" min="6" max="22" step="0.5" value="17" aria-label="Time of day"/></label></div>`),
    el('<div class="card" id="toast" role="status" hidden></div>'),el('<div id="srLive" aria-live="polite"></div>'),
    el('<button class="card" id="hudChip">Show controls (H)</button>'));
  const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T;
  let toastTimer=0;const live=$('srLive'),more=$('more');
  const press=(b:HTMLElement,on:boolean)=>{b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));};
  const label=(b:HTMLElement,t:string)=>{b.querySelector('span')!.textContent=t;};
  const setMore=(open:boolean)=>{more.hidden=!open;press($('moreBtn'),open);$('moreBtn').removeAttribute('aria-pressed');$('moreBtn').setAttribute('aria-expanded',String(open));};
  const api={
    announce(m:string){live.textContent=m;},
    toast(m:string){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>t.hidden=true,2600);},
    setActivePreset(l:string|null){document.querySelectorAll<HTMLElement>('[data-preset]').forEach(x=>press(x,x.dataset.preset===l));},
    setTour(status:string,index:number,count:number,stop:string,progress:number,loop:boolean){
      const idle=status==='IDLE',text=idle?'TOUR MODE: FOYER – PUJA – LIVING':`STOP ${index+1}/${count}: ${stop.toUpperCase()}`;
      if($('tourStatus').textContent!==text){$('tourStatus').textContent=text;$('startTour').textContent=idle?'START TOUR':'STOP TOUR';}
      const p=$('tourPlay'),s=status==='PLAYING'?'pause':'play';if(p.dataset.s!==s){p.dataset.s=s;p.innerHTML=ICON[s];}
      $('tourLoop').classList.toggle('on',loop);$('tourLoop').setAttribute('aria-pressed',String(loop));$('tourFill').style.width=(progress*100).toFixed(1)+'%';},
    setMode(m:string){document.querySelectorAll<HTMLElement>('[data-mode]').forEach(x=>press(x,x.dataset.mode===m));
      $('hint').innerHTML=m==='WALK'?(matchMedia('(pointer:coarse)').matches?'Tap the floor to walk &nbsp;–&nbsp; Drag to look':'WASD or click the floor &nbsp;–&nbsp; Drag to look &nbsp;–&nbsp; Tab for next room &nbsp;–&nbsp; Esc to exit'):'Drag to Orbit &nbsp;–&nbsp; Scroll to Zoom &nbsp;–&nbsp; Tap any room to explore';
      $('hint').classList.remove('gone');},
    fadeHint(){$('hint').classList.add('gone');},
    setMood(m:string){document.querySelectorAll<HTMLElement>('[data-light]').forEach(x=>{const k=x.dataset.light!;press(x,k===m);
      x.innerHTML=(k==='DAY'?ICON.sun:k==='NIGHT'?ICON.moon:ICON.golden)+`<span>${k}${k===m?' (ACTIVE)':''}</span>`;});$('sunLabel').textContent='BY MOOD';},
    setDoors(open:boolean){const b=$('doorsBtn');b.innerHTML=ICON.door+`<span>DOORS: ${open?'OPEN':'CLOSED'}</span>`;press(b,open);},
    setCurtains(closed:boolean){label($('curtainsBtn'),`CURTAINS: ${closed?'DRAWN':'OPEN'}`);press($('curtainsBtn'),closed);},
    setLamps(on:boolean){label($('lampsBtn'),`LAMPS: ${on?'ON':'OFF'}`);press($('lampsBtn'),on);},
    setSunHour(h:number){$('sunLabel').textContent=hourLabel(h);$<HTMLInputElement>('sunRange').value=String(h);},
    setCutaway(h:number){$('cutaway').innerHTML=ICON.wall+`<span>${h<.5?'PLAN':'WALL'} ${h<1?h.toFixed(2):h.toFixed(1)}m</span>`;},
    setConcept(c:string,title:string){$<HTMLSelectElement>('style').value=c;document.querySelector('#title .concept')!.textContent=title;},
    setVr(on:boolean){$('vrBtn').hidden=!on;},closeMore(){setMore(false);}};
  const on=(id:string,f:()=>void)=>$(id).addEventListener('click',f);
  document.querySelectorAll<HTMLElement>('[data-preset]').forEach(b=>b.onclick=()=>cb.onPreset(b.dataset.preset!));
  document.querySelectorAll<HTMLElement>('[data-light]').forEach(b=>b.onclick=()=>cb.onLighting(b.dataset.light!));
  document.querySelectorAll<HTMLElement>('[data-mode]').forEach(b=>b.onclick=()=>cb.onMode(b.dataset.mode!));
  on('startTour',cb.onTour);on('tourPrev',cb.onTourPrev);on('tourNext',cb.onTourNext);on('tourPlay',cb.onTourPlay);on('tourLoop',cb.onTourLoop);
  on('doorsBtn',cb.onDoors);on('curtainsBtn',cb.onCurtains);on('cutaway',cb.onCutaway);on('photoreal',()=>{setMore(false);cb.onPhotoreal();});
  on('plan2dBtn',()=>{setMore(false);cb.onPlan();});on('finishesBtn',()=>{setMore(false);cb.onFinishes();});on('lampsBtn',cb.onLamps);on('snapBtn',cb.onSnapshot);on('vrBtn',cb.onVr);
  on('moreBtn',()=>setMore(more.hidden));on('hudChip',()=>document.body.classList.remove('hud-hidden'));
  $<HTMLInputElement>('sunRange').oninput=e=>cb.onSunHour(+(e.target as HTMLInputElement).value);
  $<HTMLSelectElement>('style').onchange=e=>cb.onStyle((e.target as HTMLSelectElement).value);
  const fit=()=>{const long=innerWidth>=1560;document.querySelectorAll<HTMLOptionElement>('#style option').forEach(o=>o.textContent=CONCEPTS[o.value][long?0:1]);document.body.classList.toggle('wide',innerWidth>=1500);};
  addEventListener('resize',fit);fit();
  api.setMood('GOLDEN');api.setDoors(false);api.setCutaway(1.2);api.setMode('ORBIT');api.setTour('IDLE',0,0,'',0,true);api.setActivePreset('Isometric Cutaway');
  return api;}
