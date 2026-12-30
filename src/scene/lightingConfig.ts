export const lightingConfig={latitudeDeg:28.6,whitePointK:5400,
 lampExposureEv:-0.6,minEmissiveOffsetM:0.06,shadowCasters:'sun-only'};
export function sunPositionForHour(hour:number,lat=lightingConfig.latitudeDeg){
  const t=(hour-6)/16; // 06:00..22:00
  const az=Math.PI*(0.15+0.7*Math.max(0,Math.min(1,t)));
  const el=Math.sin(Math.PI*Math.max(0,Math.min(1,(hour-6)/12)))*0.9+0.08;
  const tilt=(lat-23.5)*Math.PI/180;
  return{x:Math.cos(az)*26,y:Math.max(2,Math.sin(el)*24),z:(Math.sin(az)*14+6)+tilt*4,
    intensity:hour<6.5||hour>19?0.25:1.1+Math.sin(el)*1.5,
    warm:hour<8||hour>17};}
