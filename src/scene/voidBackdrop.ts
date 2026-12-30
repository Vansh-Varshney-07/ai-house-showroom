import * as THREE from 'three';
/** Slate-blue void behind the dollhouse. The composer tone-maps the whole frame, so the gradient is stored
 *  pre-inverted through ACES: what reaches the screen is exactly the design colour, at any exposure. */
const IN=new THREE.Matrix3().set(.59719,.35458,.04823,.076,.90834,.01566,.0284,.13383,.83777).invert();
const OUT=new THREE.Matrix3().set(1.60475,-.53108,-.07367,-.10208,1.10813,-.00605,-.00327,-.07276,1.07602).invert();
const fit=(y:number)=>{y=Math.min(Math.max(y,0),.97);const a=1-.983729*y,b=.0245786-.432951*y,c=-(.000090537+.238081*y);return(-b+Math.sqrt(b*b-4*a*c))/(2*a);};
const N=48;
export class VoidBackdrop{
  texture=new THREE.DataTexture(new Uint16Array(N*N*4),N,N,THREE.RGBAFormat,THREE.HalfFloatType);
  private last='';
  constructor(){this.texture.magFilter=this.texture.minFilter=THREE.LinearFilter;}
  set(inner:number,outer:number,exposure:number){
    const key=inner+'|'+outer+'|'+exposure.toFixed(4);if(key===this.last)return;this.last=key;
    const a=new THREE.Color().setHex(inner,THREE.LinearSRGBColorSpace),b=new THREE.Color().setHex(outer,THREE.LinearSRGBColorSpace);
    const ramp:number[][]=[],v=new THREE.Vector3(),c=new THREE.Color();
    for(let i=0;i<=64;i++){c.copy(a).lerp(b,i/64).convertSRGBToLinear();v.set(c.r,c.g,c.b).applyMatrix3(OUT);
      v.set(fit(v.x),fit(v.y),fit(v.z)).applyMatrix3(IN).multiplyScalar(.6/exposure);ramp.push([v.x,v.y,v.z]);}
    const d=this.texture.image.data as unknown as Uint16Array,h=THREE.DataUtils.toHalfFloat;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const u=(x+.5)/N-.5,w=(y+.5)/N-.56,r=Math.min(1,Math.hypot(u*1.35,w*1.5)/.78),f=r*r*(3-2*r)*64,i0=Math.floor(f),i1=Math.min(64,i0+1),t=f-i0,o=(y*N+x)*4;
      for(let k=0;k<3;k++)d[o+k]=h(ramp[i0][k]*(1-t)+ramp[i1][k]*t);d[o+3]=h(1);}
    this.texture.needsUpdate=true;}
}
