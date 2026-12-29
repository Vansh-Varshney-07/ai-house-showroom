/** <1024px: PRESETS pill toggling the preset panel as a bottom sheet. */
export function installMobileDrawer(){
  const btn=document.createElement('button');
  btn.id='presetsToggle';btn.textContent='PRESETS ▴';
  btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label','Camera presets');
  btn.style.cssText='position:fixed;right:14px;bottom:132px;z-index:26;display:none;'+
    'min-height:44px;padding:10px 16px;border-radius:999px;background:rgba(20,32,46,.85);'+
    'backdrop-filter:blur(12px);border:1px solid rgba(217,184,120,.6);color:#e8e0d2;font-weight:700';
  document.body.appendChild(btn);
  const sync=()=>{btn.style.display=innerWidth<1024?'block':'none';
    if(innerWidth>=1024)document.body.classList.remove('presets-open');};
  btn.onclick=()=>{
    const open=document.body.classList.toggle('presets-open');
    btn.setAttribute('aria-expanded',String(open));
    btn.textContent=open?'PRESETS ▾':'PRESETS ▴';};
  document.getElementById('presets')?.addEventListener('click',e=>{
    if((e.target as HTMLElement).closest('[data-preset]')&&innerWidth<1024){
      document.body.classList.remove('presets-open');
      btn.setAttribute('aria-expanded','false');btn.textContent='PRESETS ▴';}});
  addEventListener('resize',sync);sync();
}
