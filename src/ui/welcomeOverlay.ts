import {showroomConfig} from '../showroomConfig';
export type Entry='tour'|'walk'|'dollhouse';
const KEY='showroom-welcome';
const store={get:()=>{try{return sessionStorage.getItem(KEY);}catch{return null;}},set:()=>{try{sessionStorage.setItem(KEY,'1');}catch{/* private mode */}}};
export const welcomeSeen=()=>store.get()==='1';
/** Entry card: pick how to enter the apartment. Remembered for the browser session. */
export function showWelcome(onEnter:(e:Entry)=>void){
  const el=document.createElement('div');el.id='welcome';el.className='card';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','wTitle');
  el.innerHTML=`<h1 id="wTitle">ARCHITECTURAL 3D SHOWROOM</h1><p>3,250 sq.ft. 3 BHK apartment</p><p class="concept">Concept 2: Modern Italian Opulence</p>
   <div class="welcomeBtns"><button id="wTour" data-e="tour">START TOUR</button><button data-e="walk" id="wWalk">WALK FREELY</button><button data-e="dollhouse" id="wDoll">DOLLHOUSE VIEW</button></div>
   ${showroomConfig.contactUrl?`<p><a href="${showroomConfig.contactUrl}">${showroomConfig.contactLabel}</a></p>`:''}<small>${showroomConfig.disclaimer}</small>`;
  document.body.append(el);document.body.classList.add('intro');
  el.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-e]');if(!b)return;
    store.set();document.body.classList.remove('intro');el.remove();onEnter(b.dataset.e as Entry);});
  el.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=[...el.querySelectorAll<HTMLElement>('button,a')],i=f.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();e.stopPropagation();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();});
  requestAnimationFrame(()=>el.querySelector<HTMLElement>('#wTour')!.focus({preventScroll:true}));}
