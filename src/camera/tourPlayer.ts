import {presetById} from './cameraPresets';
import type {CameraRig} from './cameraRig';
export type TourStatus='IDLE'|'PLAYING'|'PAUSED';
const STOPS=['foyer','puja','living-dining','deck-pool','master-suite','kitchen','isometric'];
const DWELL=3.2;
/** Guided tour state machine: 7 stops, dwell+progress, loop toggle. */
export class TourPlayer{
  status:TourStatus='IDLE'; index=0; loop=true; dwellProgress=0;
  onState:(()=>void)|null=null;
  private wait=0; // seconds until next advance (flight+dwell)
  constructor(private rig:CameraRig){}
  get stopLabel(){return presetById(STOPS[this.index])?.label??'';}
  get stopCount(){return STOPS.length;}
  private emit(){this.onState?.();}
  start(){this.index=0;this.status='PLAYING';this.go();this.emit();}
  stop(){this.status='IDLE';this.dwellProgress=0;this.wait=0;this.emit();}
  togglePlay(){
    if(this.status==='IDLE')return this.start();
    this.status=this.status==='PLAYING'?'PAUSED':'PLAYING';this.emit();}
  pause(){if(this.status==='PLAYING'){this.status='PAUSED';this.emit();}}
  next(){this.index=(this.index+1)%STOPS.length;
    if(this.status==='IDLE')this.status='PAUSED';this.go();this.emit();}
  prev(){this.index=(this.index-1+STOPS.length)%STOPS.length;
    if(this.status==='IDLE')this.status='PAUSED';this.go();this.emit();}
  toggleLoop(){this.loop=!this.loop;this.emit();}
  private go(){
    const p=presetById(STOPS[this.index])!;
    const flight=this.rig.goTo(p);
    this.wait=flight+DWELL;this.dwellProgress=0;}
  update(dt:number){
    if(this.status!=='PLAYING')return;
    this.wait-=dt;
    const dwellLeft=Math.min(DWELL,Math.max(0,this.wait));
    this.dwellProgress=1-dwellLeft/DWELL;
    if(this.wait<=0){
      if(this.index>=STOPS.length-1&&!this.loop){this.stop();return;}
      this.index=(this.index+1)%STOPS.length;this.go();}
    this.emit();}
}
