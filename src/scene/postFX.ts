import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {MOODS,type MoodSpec} from './lightingRig';
import {takeShadowFrame} from './shadows';
import {RANDOMNESS_ENABLED} from '../materials/randomness';
/** Randomness proof: whisper of film grain + vignette (photo, not CG-clean).
 * Runs after OutputPass in sRGB space; HUD is DOM so readability is untouched.
 * Off in ortho top-down, low tier, and with ?randomness=0. */
const GrainVignetteShader={
  uniforms:{tDiffuse:{value:null},uTime:{value:0},uGrain:{value:0.016},uVignette:{value:0.17}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime,uGrain,uVignette;
    varying vec2 vUv;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
    void main(){vec4 c=texture2D(tDiffuse,vUv);
      float g=hash(vUv*vec2(1920.0,1080.0)+fract(uTime)*371.0)-0.5;
      c.rgb+=g*uGrain;
      float d=distance(vUv,vec2(0.5,0.46));
      c.rgb*=1.0-uVignette*smoothstep(0.42,0.92,d);
      gl_FragColor=c;}` };
/** Part 3 composer: Render -> GTAO -> Bloom(emitters only) -> Output(ACES+sRGB).
 * Auto fallback: mobile width / low FPS disables GTAO+bloom. */
export class PostFX{
  composer:EffectComposer; gtao:GTAOPass; bloom:UnrealBloomPass;
  grainPass:ShaderPass;
  private renderPass:RenderPass; private ortho=false; private elapsed=0;
  gtaoEnabled=true; private fpsAcc=0;private fpsN=0;private lowTime=0;
  constructor(private renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera){
    const w=innerWidth,h=innerHeight;
    this.composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(w*renderer.getPixelRatio(),h*renderer.getPixelRatio(),{type:THREE.HalfFloatType,samples:w<768?0:4}));
    this.renderPass=new RenderPass(scene,camera);this.composer.addPass(this.renderPass);
    this.gtao=new GTAOPass(scene,camera,Math.floor(w*.75),Math.floor(h*.75));
    this.gtao.output=GTAOPass.OUTPUT.Default;this.gtao.blendIntensity=MOODS.GOLDEN.gtao*0.75;
    this.gtao.updateGtaoMaterial({radius:.42,distanceExponent:1.5,thickness:1.4,scale:1,samples:12});
    this.gtao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:4,rings:2,samples:8});
    this.composer.addPass(this.gtao);
    this.bloom=new UnrealBloomPass(new THREE.Vector2(w/2,h/2),MOODS.GOLDEN.bloom,MOODS.GOLDEN.bloomRadius,MOODS.GOLDEN.bloomThreshold);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grainPass=new ShaderPass(GrainVignetteShader);
    this.grainPass.enabled=RANDOMNESS_ENABLED;
    this.composer.addPass(this.grainPass);
    if(w<768||new URLSearchParams(location.search).get('low')==='1')this.setLowTier(); // headless QA
    addEventListener('resize',()=>this.resize());}
  /** Part 4: swap active camera (persp<->ortho); GTAO bypassed in ortho (depth artifacts). */
  setActiveCamera(cam:THREE.Camera,ortho=false){
    this.ortho=ortho;this.renderPass.camera=cam;(this.gtao as any).camera=cam;
    this.gtao.enabled=this.gtaoEnabled&&!ortho;
    this.grainPass.enabled=RANDOMNESS_ENABLED&&!ortho&&this.gtaoEnabled;}
  setLowTier(){this.gtaoEnabled=false;this.gtao.enabled=false;this.bloom.enabled=false;
    this.grainPass.enabled=false;
    this.setPixelRatio(Math.min(this.ratio,1.5));}
  /** one place owns resolution: canvas and every pass stay in step */
  setPixelRatio(r:number){this.ratio=this.gtaoEnabled?r:Math.min(r,1.5);this.renderer.setPixelRatio(this.ratio);this.composer.setPixelRatio(this.ratio);}
  private ratio=Math.min(devicePixelRatio,2);
  /** follows the lighting crossfade frame by frame */
  blend(s:MoodSpec){this.gtao.blendIntensity=s.gtao;
    if(this.gtaoEnabled){this.bloom.strength=s.bloom;this.bloom.threshold=s.bloomThreshold;this.bloom.radius=s.bloomRadius;this.bloom.enabled=s.bloom>.005;}}
  resize(){this.composer.setSize(innerWidth,innerHeight);}
  render(dt:number){
    if(this.gtaoEnabled&&dt>0){this.fpsAcc+=dt;this.fpsN++;
      if(this.fpsAcc>=1){const fps=this.fpsN/this.fpsAcc;this.fpsAcc=0;this.fpsN=0;
        this.lowTime=fps<24?this.lowTime+1:0;if(this.lowTime>=4&&!navigator.webdriver)this.setLowTier();}}
    this.elapsed+=dt;
    (this.grainPass.uniforms.uTime as {value:number}).value=this.elapsed;
    if(takeShadowFrame())this.renderer.shadowMap.needsUpdate=true;
    this.composer.render();}
}
