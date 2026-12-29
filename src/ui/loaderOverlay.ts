/** Part 7: non-blocking hero GLB loading pill (bottom-centre, frosted slate). */
let el:HTMLElement|null=null,fill:HTMLElement|null=null,label:HTMLElement|null=null;
export function showLoaderOverlay(text='LOADING HERO INTERIORS'){
  if(el)return;
  el=document.createElement('div');el.id='hero-loader';
  el.style.cssText='position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:40;'+
    'background:rgba(20,32,46,.78);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.14);'+
    'border-radius:999px;padding:8px 16px;color:#e8e0d2;font:600 11px/1.4 Inter,system-ui,sans-serif;'+
    'letter-spacing:.12em;pointer-events:none;transition:opacity .35s;text-align:center;min-width:240px';
  el.innerHTML=`<span id="hero-loader-label">${text} · 0%</span>`+
    '<div style="height:2px;background:rgba(255,255,255,.15);border-radius:2px;margin-top:6px">'+
    '<div id="hero-loader-fill" style="height:100%;width:0%;background:#d9b878;border-radius:2px;transition:width .2s"></div></div>';
  document.body.appendChild(el);
  fill=el.querySelector('#hero-loader-fill');label=el.querySelector('#hero-loader-label');}
export function setLoaderProgress(pct:number,text='LOADING HERO INTERIORS'){
  if(!el)showLoaderOverlay(text);
  const p=Math.max(0,Math.min(100,Math.round(pct)));
  if(fill)fill.style.width=p+'%';
  if(label)label.textContent=`${text} · ${p}%`;}
export function hideLoaderOverlay(){
  if(!el)return;const e=el;el=null;fill=null;label=null;
  e.style.opacity='0';setTimeout(()=>e.remove(),380);}
