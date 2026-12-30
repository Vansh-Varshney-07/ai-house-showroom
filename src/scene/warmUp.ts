import * as THREE from 'three';
import type {PostFX} from './postFX';
/** Builds every shader the next frame needs while the page stays responsive. Without this the first
 * frame links them one by one on the main thread, which freezes a cold browser for several seconds.
 * renderer.compileAsync alone misses clipped materials (the plane count is part of the shader) and the
 * post passes, so both are fed to it here. Resolves early after maxMs; a late shader then just links in use. */
export async function warmUp(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera,postFX:PostFX,maxMs=8000):Promise<void>{
  const byPlanes=new Map<number,THREE.Object3D[]>(),add=(n:number,o:THREE.Object3D)=>byPlanes.set(n,[...(byPlanes.get(n)??[]),o]);
  scene.traverse(o=>{const m=(o as THREE.Mesh).material;if(!m)return;
    new Set((Array.isArray(m)?m:[m]).map(x=>x.clippingPlanes?.length??0)).forEach(n=>{add(0,o);if(n)add(n,o);});}); // 0 planes as well: walk mode shows full walls
  const quad=new THREE.PlaneGeometry(2,2),post=new Set<THREE.Material>();
  for(const pass of postFX.composer.passes)for(const v of Object.values(pass).flat())if((v as THREE.Material)?.isMaterial)post.add(v as THREE.Material);
  post.forEach(m=>{add(0,new THREE.Mesh(quad,m));if((m as THREE.MeshNormalMaterial).isMeshNormalMaterial)add(0,new THREE.InstancedMesh(quad,m,1));});
  const target=postFX.composer.readBuffer,empty=new THREE.Scene(),tiny=new THREE.WebGLRenderTarget(1,1),saved=renderer.clippingPlanes,jobs:Promise<unknown>[]=[];
  for(const[n,objects]of[...byPlanes].sort((x,y)=>x[0]-y[0])){
    // an empty render is the only way to tell three.js how many planes the coming materials use
    renderer.clippingPlanes=Array.from({length:n},()=>new THREE.Plane(new THREE.Vector3(0,1,0),1e4));
    renderer.setRenderTarget(tiny);renderer.render(empty,camera);renderer.setRenderTarget(target);
    const subset={traverse:(f:(o:THREE.Object3D)=>void)=>objects.forEach(f),traverseVisible:()=>{}} as unknown as THREE.Object3D;
    jobs.push(renderer.compileAsync(subset,camera,scene));}
  renderer.clippingPlanes=saved;renderer.setRenderTarget(tiny);renderer.render(empty,camera);renderer.setRenderTarget(null);
  await Promise.race([Promise.all(jobs).catch(()=>{}),new Promise(ok=>setTimeout(ok,maxMs))]);
  tiny.dispose();quad.dispose();
}
