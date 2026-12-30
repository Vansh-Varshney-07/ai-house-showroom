/** The shadow map is only redrawn when something that casts or lights actually changed. */
let frames=4;
export const requestShadows=(n=2)=>{frames=Math.max(frames,n);};
export const takeShadowFrame=()=>frames>0?(frames--,true):false;
