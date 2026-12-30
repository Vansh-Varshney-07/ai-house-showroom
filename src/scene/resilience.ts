import {requestShadows} from './shadows';
/** WebGL probe, context-loss recovery, adaptive DPR, hidden-tab pause. */
export class Resilience{
  avgFps=60; dpr=1; private frames=0; private acc=0; private baseDpr=1;
  constructor(private renderer:{domElement:HTMLCanvasElement},private setRatio:(n:number)=>void,
              private onToast:(m:string)=>void){
    const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<768;
    this.baseDpr=Math.min(devicePixelRatio||1,mobile?1.5:2);
    this.dpr=this.baseDpr;setRatio(this.dpr);
    const c=renderer.domElement;
    c.addEventListener('webglcontextlost',e=>{e.preventDefault();
      onToast('Restoring the 3D view…');});
    c.addEventListener('webglcontextrestored',()=>{requestShadows(4);onToast('3D view restored');});
  }
  static webglOk():boolean{
    try{const c=document.createElement('canvas');
      return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch{return false;}
  }
  static showFallback(){
    const d=document.createElement('div');
    d.style.cssText='position:fixed;inset:0;z-index:99;background:#131d29;color:#eef3f8;'+
      'display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;'+
      'font:14px Inter,system-ui,sans-serif;text-align:center;padding:24px';
    d.innerHTML='<h1 style="font-size:16px;letter-spacing:.08em">ARCHITECTURAL 3D SHOWROOM</h1>'+
      '<p>WebGL is unavailable on this device/browser.<br>Enable hardware acceleration, then retry.</p>'+
      '<img src="/renders/top-down.jpg" alt="Floor plan preview" style="max-width:min(640px,90vw);border-radius:12px">'+
      '<button onclick="location.reload()" style="padding:8px 18px;border-radius:8px;border:1px solid #d9b878;background:#d9b878;font-weight:700;cursor:pointer">Retry</button>';
    document.body.appendChild(d);
  }
  tick(dt:number){
    if(dt<=0||dt>0.25)return;
    this.frames++;this.acc+=dt;
    if(this.acc>=2){
      this.avgFps=Math.round(this.frames/this.acc);this.frames=0;this.acc=0;
      if(this.avgFps<28&&this.dpr>1){
        this.dpr=Math.max(1,+(this.dpr-0.25).toFixed(2));
        this.setRatio(this.dpr);}
      else if(this.avgFps>55&&this.dpr<this.baseDpr){
        this.dpr=Math.min(this.baseDpr,+(this.dpr+0.25).toFixed(2));
        this.setRatio(this.dpr);}
    }
  }
}
