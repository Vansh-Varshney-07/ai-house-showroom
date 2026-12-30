import {presetById} from './cameraPresets';
import type {CameraRig} from './cameraRig';
import {FULL_TOUR,QUICK_TOUR,type TourStop} from './wholeTourConfig';
export type TourStatus='IDLE'|'PLAYING'|'PAUSED';
/** 14-stop cinematic tour (Full) / 6-stop Highlights, speed + door/mood cues. */
export class TourPlayer{
  status:TourStatus='IDLE'; index=0; loop=true; dwellProgress=0;
  mode:'full'|'quick'='full'; speed=1; autoMood=false;
  onState:(()=>void)|null=null;
  onCue:((stop:TourStop)=>void)|null=null;
  onStop:(()=>void)|null=null;
  private wait=0; private dwell=3.4; private driftT=0;
  readonly reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(private rig:CameraRig){}
  get stops(){return this.mode==='full'?FULL_TOUR:QUICK_TOUR;}
  get currentStop(){return this.stops[this.index];}
  get stopLabel(){return this.currentStop?.caption??'';}
  get stopCount(){return this.stops.length;}
  private emit(){this.onState?.();}
  start(){this.index=0;this.status='PLAYING';this.go();this.emit();}
  stop(){const was=this.status!=='IDLE';this.status='IDLE';
    this.dwellProgress=0;this.wait=0;if(was)this.onStop?.();this.emit();}
  togglePlay(){
    if(this.status==='IDLE')return this.start();
    this.status=this.status==='PLAYING'?'PAUSED':'PLAYING';this.emit();}
  pause(){if(this.status==='PLAYING'){this.status='PAUSED';this.emit();}}
  next(){this.jump((this.index+1)%this.stopCount);}
  prev(){this.jump((this.index-1+this.stopCount)%this.stopCount);}
  jump(i:number){this.index=Math.max(0,Math.min(this.stopCount-1,i));
    if(this.status==='IDLE')this.status='PAUSED';this.go();this.emit();}
  toggleLoop(){this.loop=!this.loop;this.emit();}
  setMode(m:'full'|'quick'){this.mode=m;this.index=0;
    if(this.status!=='IDLE')this.go();this.emit();}
  setSpeed(s:number){this.speed=s;this.emit();}
  setAutoMood(on:boolean){this.autoMood=on;this.emit();}
  private go(){
    const stop=this.currentStop,p=presetById(stop.presetId)!;
    this.onCue?.(stop);
    const flight=this.rig.goTo(p,this.reducedMotion,this.reducedMotion||p.mode==='ORTHO'?undefined:2.1/this.speed);
    this.dwell=stop.dwell/this.speed;
    this.wait=flight+this.dwell;this.dwellProgress=0;this.driftT=0;}
  update(dt:number){
    if(this.status!=='PLAYING')return;
    this.wait-=dt;
    const dwellLeft=Math.min(this.dwell,Math.max(0,this.wait));
    this.dwellProgress=1-dwellLeft/this.dwell;
    // Ken Burns dwell drift once flight done
    if(!this.reducedMotion&&this.wait<this.dwell&&!this.rig.flying){
      this.driftT+=dt;this.rig.drift(this.driftT);}
    if(this.wait<=0){
      if(this.index>=this.stopCount-1&&!this.loop){this.stop();return;}
      this.index=(this.index+1)%this.stopCount;this.go();}
    this.emit();}
  state(){return{active:this.status!=='IDLE',playing:this.status==='PLAYING',
    mode:this.mode,stopIndex:this.index,totalStops:this.stopCount,
    stopId:this.currentStop?.id,speed:this.speed,autoMood:this.autoMood,loop:this.loop,
    doorChoreographyActive:this.status!=='IDLE'};}
}
