import type {TourStop} from '../camera/wholeTourConfig';
/** Caption bar for the running tour. Rebuilt only when something visible changes. */
export class TourOverlay{
  private el=document.createElement('div');private key='';
  constructor(private cb:{jump:(i:number)=>void;mode:(m:'full'|'quick')=>void;speed:(s:number)=>void;autoMood:(on:boolean)=>void}){
    this.el.id='tourOverlay';this.el.className='card';this.el.hidden=true;document.body.append(this.el);
    this.el.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('button');if(!b)return;const d=b.dataset;
      if(d.dot)cb.jump(+d.dot);if(d.m)cb.mode(d.m as 'full'|'quick');if(d.s)cb.speed(+d.s);if(d.am)cb.autoMood(b.getAttribute('aria-pressed')!=='true');});}
  render(stops:TourStop[],index:number,mode:'full'|'quick',speed:number,autoMood:boolean,active:boolean){
    const key=[active,index,mode,speed,autoMood].join();if(key===this.key)return;this.key=key;
    this.el.hidden=!active;document.body.classList.toggle('touring',active);if(!active)return;
    const s=stops[index],opt=(attr:string,on:boolean,t:string)=>`<button ${attr} class="${on?'active':''}" aria-pressed="${on}">${t}</button>`;
    this.el.innerHTML=`<div class="cap">${s.caption}<small>${s.dims}</small></div>
      <div class="dots">${stops.map((k,i)=>`<button data-dot="${i}" class="${i===index?'active':''}" aria-label="Stop ${i+1}: ${k.caption}"></button>`).join('')}</div>
      <div class="opts">${opt('data-m="full"',mode==='full','FULL (14)')}${opt('data-m="quick"',mode==='quick','QUICK (6)')}${[.75,1,1.5].map(v=>opt(`data-s="${v}"`,speed===v,v+'×')).join('')}${opt('data-am="1"',autoMood,'AUTO MOOD')}</div>`;}
}
