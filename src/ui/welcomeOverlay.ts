import {showroomConfig} from '../showroomConfig';
export class WelcomeOverlay{
  constructor(cb:{tour:()=>void;walk:()=>void;dollhouse:()=>void},renderer?:any){
    if(sessionStorage.getItem('showroom-welcome')==='1')return;
    const el=document.createElement('div');el.id='welcome';el.className='card';
    el.innerHTML=`<h1>ARCHITECTURAL 3D SHOWROOM</h1><p>3,250 SQ.FT. 3 BHK</p>
     <p class="concept">Concept 2: Modern Italian Opulence</p>
     <div class="welcomeBtns"><button id="wTour">START TOUR</button>
     <button id="wWalk">WALK FREELY</button><button id="wDoll">DOLLHOUSE VIEW</button>
     ${showroomConfig.contactUrl?`<a href="${showroomConfig.contactUrl}">${showroomConfig.contactLabel}</a>`:''}
     <button id="wVr" style="display:none">Enter VR</button></div>
     <small>${showroomConfig.disclaimer}</small>`;
    document.body.append(el);
    const done=(fn:()=>void)=>()=>{sessionStorage.setItem('showroom-welcome','1');el.remove();fn();};
    el.querySelector('#wTour')!.addEventListener('click',done(cb.tour));
    el.querySelector('#wWalk')!.addEventListener('click',done(cb.walk));
    el.querySelector('#wDoll')!.addEventListener('click',done(cb.dollhouse));
    const xr=(navigator as any).xr;
    if(xr?.isSessionSupported)xr.isSessionSupported('immersive-vr').then((ok:boolean)=>{
      if(!ok)return;const b=el.querySelector('#wVr') as HTMLElement;b.style.display='';
      b.addEventListener('click',async()=>{try{
        const session=await xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});
        if(renderer){renderer.xr.enabled=true;await renderer.xr.setSession(session);}
      }catch{/* VR unavailable */}});}).catch(()=>{});
  }
}
