import type {TourStop} from '../camera/wholeTourConfig';
/** Tour caption bar: stop caption, dots, Full/Quick, speed, Auto Mood. */
export class TourOverlay{
  private el:HTMLElement;
  constructor(private cb:{jump:(i:number)=>void;mode:(m:'full'|'quick')=>void;
    speed:(s:number)=>void;autoMood:(on:boolean)=>void}){
    this.el=document.createElement('div');this.el.className='card';this.el.id='tourOverlay';
    this.el.style.cssText='left:50%;bottom:128px;transform:translateX(-50%);padding:8px 12px;'+
      'display:none;flex-direction:column;gap:6px;align-items:center;max-width:94vw;z-index:25';
    document.body.appendChild(this.el);
  }
  render(stops:TourStop[],index:number,mode:'full'|'quick',speed:number,
         autoMood:boolean,active:boolean){
    this.el.style.display=active?'flex':'none';
    if(!active)return;
    const s=stops[index];
    this.el.innerHTML=
      `<div style="font-size:11px;letter-spacing:.09em">STOP ${String(index+1).padStart(2,'0')}/${stops.length} · `+
      `${s.caption.toUpperCase()} · ${s.dims}</div>`+
      `<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:center">`+
      stops.map((_,i)=>`<button data-dot="${i}" aria-label="Tour stop ${i+1}" `+
        `style="width:${i===index?'22px':'10px'};height:10px;border-radius:99px;padding:0;`+
        `background:${i===index?'#d9b878':'rgba(255,255,255,.25)'};border:none"></button>`).join('')+
      `<button data-m="full" class="${mode==='full'?'active':''}">FULL (${stops.length===14?14:14})</button>`+
      `<button data-m="quick" class="${mode==='quick'?'active':''}">QUICK (6)</button>`+
      [0.75,1,1.5].map(v=>`<button data-s="${v}" class="${speed===v?'active':''}">${v}×</button>`).join('')+
      `<button data-am="1" class="${autoMood?'active':''}" aria-pressed="${autoMood}">AUTO MOOD</button></div>`;
    this.el.querySelectorAll<HTMLElement>('[data-dot]').forEach(b=>
      b.onclick=()=>this.cb.jump(+b.dataset.dot!));
    this.el.querySelectorAll<HTMLElement>('[data-m]').forEach(b=>
      b.onclick=()=>this.cb.mode(b.dataset.m as 'full'|'quick'));
    this.el.querySelectorAll<HTMLElement>('[data-s]').forEach(b=>
      b.onclick=()=>this.cb.speed(+b.dataset.s!));
    const am=this.el.querySelector<HTMLElement>('[data-am]');
    if(am)am.onclick=()=>this.cb.autoMood(!autoMood);
  }
}
