import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {MOODS,type Mood} from './lightingRig';
/** Part 3 composer: Render -> GTAO -> Bloom(emitters only) -> Output(ACES+sRGB).
 * Auto fallback: mobile width / low FPS disables GTAO+bloom. */
export class PostFX{
  composer:EffectComposer; gtao:GTAOPass; bloom:UnrealBloomPass;
  private renderPass:RenderPass; private ortho=false;
  gtaoEnabled=true; private fpsAcc=0;private fpsN=0;private lowTime=0;
  constructor(private renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera){
    const w=innerWidth,h=innerHeight;
    this.composer=new EffectComposer(renderer);
    this.renderPass=new RenderPass(scene,camera);this.composer.addPass(this.renderPass);
    this.gtao=new GTAOPass(scene,camera,Math.floor(w*.75),Math.floor(h*.75));
    this.gtao.output=GTAOPass.OUTPUT.Default;this.gtao.blendIntensity=MOODS.GOLDEN.gtao*0.75;
    this.gtao.updateGtaoMaterial({radius:.42,distanceExponent:1.4,thickness:1.2,scale:1,samples:12});
    this.gtao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:4,rings:2,samples:8});
    this.composer.addPass(this.gtao);
    this.bloom=new UnrealBloomPass(new THREE.Vector2(w/2,h/2),MOODS.GOLDEN.bloom,MOODS.GOLDEN.bloomRadius,MOODS.GOLDEN.bloomThreshold);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    if(w<768)this.setLowTier();
    addEventListener('resize',()=>this.resize());}
  /** Part 4: swap active camera (persp<->ortho); GTAO bypassed in ortho (depth artifacts). */
  setActiveCamera(cam:THREE.Camera,ortho=false){
    this.ortho=ortho;this.renderPass.camera=cam;(this.gtao as any).camera=cam;
    this.gtao.enabled=this.gtaoEnabled&&!ortho;}
  setLowTier(){this.gtaoEnabled=false;this.gtao.enabled=false;this.bloom.enabled=false;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.resize();}
  setMood(mood:Mood){const s=MOODS[mood];this.gtao.blendIntensity=s.gtao*0.75;
    if(this.gtaoEnabled){this.bloom.strength=s.bloom;this.bloom.threshold=s.bloomThreshold;
      this.bloom.radius=s.bloomRadius;this.bloom.enabled=s.bloom>0;}}
  resize(){this.composer.setSize(innerWidth,innerHeight);
    this.composer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<768?1.5:2));}
  render(dt:number){
    if(this.gtaoEnabled&&dt>0){this.fpsAcc+=dt;this.fpsN++;
      if(this.fpsAcc>=1){const fps=this.fpsN/this.fpsAcc;this.fpsAcc=0;this.fpsN=0;
        this.lowTime=fps<30?this.lowTime+1:0;if(this.lowTime>=2)this.setLowTier();}}
    this.composer.render();}
}
