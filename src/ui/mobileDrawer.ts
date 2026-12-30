/** Below 1024 px the preset list becomes a bottom sheet opened by a pill. */
export function installMobileDrawer(){
  const b=document.createElement('button');b.id='presetsToggle';b.className='card';b.setAttribute('aria-controls','presets');document.body.append(b);
  const set=(open:boolean)=>{document.body.classList.toggle('presets-open',open);b.setAttribute('aria-expanded',String(open));b.textContent=open?'CLOSE':'CAMERA PRESETS';};
  b.onclick=()=>set(!document.body.classList.contains('presets-open'));set(false);
  document.getElementById('presets')!.addEventListener('click',e=>{if((e.target as HTMLElement).closest('[data-preset]'))set(false);});
  document.getElementById('moreBtn')!.addEventListener('click',()=>set(false));
  addEventListener('resize',()=>{if(innerWidth>=1024)set(false);});}
