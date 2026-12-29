import * as THREE from 'three';
/** Reel-inspired "randomness / imperfection" pass (2026-12-29, living-room proof).
 *
 * Idea (from the @codernormie reel + gary-hometown-3d): a perfectly smooth,
 * uniform build reads as CG; realism comes from small deterministic variation —
 * per-slab marble tone/roughness, subtle wall/fabric tonal noise — while
 * keeping the luxury look (no dirt/grunge).
 *
 * Scope: living room only for this proof. Marble is scoped by material
 * (Drawing/DrawingWest floor materials only); wall/fabric materials are
 * house-wide singletons, so their shader variation is masked to the living
 * region in world space. Extend room-by-room by widening the mask / applying
 * to more floor materials after approval.
 *
 * Rollback / A-B switch: append ?randomness=0 to the URL to disable the whole
 * pass (materials + grain/vignette) in the same build. Default: on.
 * Everything is seeded/hash-based in shader: stable across reloads, no new
 * geometry, no new textures. */
export const RANDOMNESS_ENABLED=
  new URLSearchParams(location.search).get('randomness')!=='0';

/** Living region in Three world coords (apartment offset -10,0,6.9):
 * Drawing bx 6.7..14.4, by 4.1..10.35 -> x -3.3..4.4, z -3.45..2.8
 * DrawingWest bx 3.6..6.7, by 4.1..6.9 -> x -6.4..-3.3, z 0..2.8 */
const LIVING_MASK_GLSL=`
  float livingMask(vec3 wp){
    float main_ = smoothstep(-3.55,-3.05,wp.x)*smoothstep(4.65,4.15,wp.x)
                * smoothstep(-3.70,-3.20,wp.z)*smoothstep(3.05,2.55,wp.z);
    float west  = smoothstep(-6.65,-6.15,wp.x)*smoothstep(-3.05,-3.55,wp.x)
                * smoothstep(-0.25,0.25,wp.z)*smoothstep(3.05,2.55,wp.z);
    return clamp(max(main_,west),0.0,1.0);
  }`;
const NOISE_GLSL=`
  float randHash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
  float randNoise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(randHash(i),randHash(i+vec2(1,0)),f.x),
               mix(randHash(i+vec2(0,1)),randHash(i+vec2(1,1)),f.x),f.y);
  }`;
const VERT_HEAD='varying vec3 vRandWorldPos;\n';
const VERT_BODY=`
  #include <project_vertex>
  vRandWorldPos=(modelMatrix*vec4(transformed,1.0)).xyz;`;

function inject(mat:THREE.Material,key:string,
  fragHead:string,afterMap:string,afterRoughness:string){
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=VERT_HEAD+shader.vertexShader.replace(
      '#include <project_vertex>',VERT_BODY);
    shader.fragmentShader=('varying vec3 vRandWorldPos;\n'+NOISE_GLSL+fragHead+'\n')
      +shader.fragmentShader
        .replace('#include <map_fragment>','#include <map_fragment>\n'+afterMap)
        .replace('#include <roughnessmap_fragment>',
                 '#include <roughnessmap_fragment>\n'+afterRoughness);
  };
  mat.customProgramCacheKey=()=>key;
  mat.needsUpdate=true;
}

/** Living marble floor: per-slab (1.2m) tone + warm/cool shift + roughness
 * variation, plus a gentle large-scale tonal drift. Floor UVs are
 * world-metric (u=bx/2.4), 2x2 slabs per repeat, so floor(vMapUv*2) is the
 * slab id and stays put in world space. */
export function applyMarbleRandomness(mat:THREE.MeshPhysicalMaterial){
  if(!RANDOMNESS_ENABLED)return mat;
  inject(mat,'randomness-marble-living','',`
    {
      vec2 slab=floor(vMapUv*2.0);
      float h1=randHash(slab+7.31);
      float h2=randHash(slab+19.73);
      float drift=randNoise(vRandWorldPos.xz*0.33+4.7);
      // per-slab tone 0.925..1.02, slight warm<->cool shift, large-scale drift
      // (softened after first proof shot: 0.90..1.03 read slightly checkerboard)
      diffuseColor.rgb*= (0.925+h1*0.095)*(0.978+drift*0.045);
      diffuseColor.rgb*= mix(vec3(0.985,0.995,1.02),vec3(1.02,1.0,0.975),h2);
    }`,`
    {
      vec2 slab=floor(vMapUv*2.0);
      float h=randHash(slab+41.17);
      float micro=randNoise(vRandWorldPos.xz*2.6);
      // reflections differ slab to slab instead of one uniform sheen
      roughnessFactor=clamp(roughnessFactor*(0.72+h*0.85)+(micro-0.5)*0.07,0.09,0.52);
    }`);
  // pale/washed fix: less env mirror + clearcoat, slightly deeper base tone.
  // (Concept switcher still recolours .color afterwards; shader multiplies.)
  mat.envMapIntensity=0.46;
  mat.clearcoat=0.22;
  mat.clearcoatRoughness=0.20;
  return mat;
}

/** House-wide singleton (walls / boucle fabric): variation masked to the
 * living region only. Very subtle — breaks perfect flatness, never dirty. */
export function applyMaskedRandomness(mat:THREE.Material,key:string,
  toneAmp:number,roughAmp:number,scale:number){
  if(!RANDOMNESS_ENABLED)return mat;
  inject(mat,'randomness-'+key,LIVING_MASK_GLSL,`
    {
      float m=livingMask(vRandWorldPos);
      if(m>0.001){
        float n=randNoise(vRandWorldPos.xz*${scale.toFixed(2)}+vRandWorldPos.y*0.7)
               *0.65+randNoise(vRandWorldPos.zy*${(scale*3.1).toFixed(2)})*0.35;
        diffuseColor.rgb*=1.0+(n-0.5)*${toneAmp.toFixed(3)}*m;
      }
    }`,`
    {
      float m=livingMask(vRandWorldPos);
      if(m>0.001){
        float n=randNoise(vRandWorldPos.xz*${(scale*1.7).toFixed(2)}+9.1);
        roughnessFactor=clamp(roughnessFactor+(n-0.5)*${roughAmp.toFixed(3)}*m,0.05,1.0);
      }
    }`);
  return mat;
}
