import * as THREE from 'three';
/** Walk-mode sky: gradient, sun glow, drifting haze, tree line and a distant city silhouette with lit windows at night. */
export function createSky(){
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{top:{value:new THREE.Color()},low:{value:new THREE.Color()},sunCol:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},city:{value:0}},
    vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 top,low,sunCol,sunDir;uniform float city;varying vec3 vP;
      float h1(float n){return fract(sin(n*127.1)*43758.5453);}
      float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
      float layer(float a,float cells,float hi,float seed){float c=floor(a*cells);float k=h1(c+seed);return k<.35?0.:hi*(.35+.65*h1(c+seed+9.));}
      void main(){vec3 d=normalize(vP);float a=atan(d.x,-d.z)/6.2831853+.5,y=d.y;
        vec3 c=mix(low,top,smoothstep(-.02,.55,y));
        float s=max(dot(d,normalize(sunDir)),0.);c+=sunCol*(pow(s,350.)*1.6+pow(s,12.)*.18)*(1.-city*.9);
        c=mix(c,low*1.04,.25*smoothstep(.35,.0,y)*n1(a*30.+y*22.));
        float far=layer(a,150.,.085,3.),near=layer(a,96.,.055,41.);
        vec3 fc=mix(low,top,.55)*mix(.82,.45,city),nc=mix(low,top,.75)*mix(.62,.32,city);
        if(y<far){c=mix(low,fc,.75);vec2 w=vec2(a*2200.,y*620.);vec2 g=fract(w);if(city>.1&&g.x>.35&&g.y>.4&&h1(dot(floor(w),vec2(1.,57.)))>.72)c+=vec3(1.,.74,.42)*city*.8;}
        if(y<near){c=nc;vec2 w=vec2(a*1500.,y*430.);vec2 g=fract(w);if(city>.1&&g.x>.35&&g.y>.4&&h1(dot(floor(w),vec2(1.,57.))+5.)>.66)c+=vec3(1.,.78,.5)*city;}
        float tree=.012+.012*n1(a*260.)+.008*n1(a*900.);if(y<tree)c=mix(vec3(.11,.16,.09),low*.4,.35)*mix(1.,.25,city);
        if(y<-.01)c=mix(c,low*.45*mix(1.,.3,city),smoothstep(-.01,-.25,y));
        gl_FragColor=vec4(c,1.);}`});
  const m=new THREE.Mesh(new THREE.SphereGeometry(90,48,32),mat);m.name='SkyDome';m.renderOrder=-10;return m;}
