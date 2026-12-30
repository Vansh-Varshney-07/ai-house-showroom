import * as THREE from 'three';
/** Optional WebXR walk-through. The button appears only where the browser reports an immersive headset. */
export async function vrSupported(){try{return!!(await (navigator as any).xr?.isSessionSupported('immersive-vr'));}catch{return false;}}
export class VrMode{
  active=false;private dolly=new THREE.Group();private parent:THREE.Object3D|null=null;
  constructor(private renderer:THREE.WebGLRenderer,private scene:THREE.Scene,private cam:THREE.PerspectiveCamera){scene.add(this.dolly);}
  async start(x:number,z:number,onEnd:()=>void){
    const session=await (navigator as any).xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});
    this.renderer.xr.enabled=true;await this.renderer.xr.setSession(session);this.active=true;
    this.parent=this.cam.parent;this.dolly.position.set(x,0,z);this.dolly.add(this.cam);
    session.addEventListener('end',()=>{this.active=false;this.renderer.xr.enabled=false;this.dolly.remove(this.cam);this.parent?.add(this.cam);onEnd();});}
  /** the post-processing chain is screen-space only, so the headset draws the scene directly */
  render(){this.renderer.shadowMap.needsUpdate=true;this.renderer.render(this.scene,this.cam);}
}
