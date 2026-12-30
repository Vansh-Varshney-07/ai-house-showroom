import * as THREE from 'three';
import {OPENINGS} from '../data/layout';
import {getMaterial} from '../materials/materialLibrary';
import {requestShadows} from './shadows';
/** Sheer + blackout curtains on every glazed opening. Each leaf is a pleated ribbon anchored at the outer
 *  jamb; drawing the curtain stretches the pleats, opening it gathers them into a stack beside the glass. */
const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const HEIGHT=1; // scaled with the wall cutaway like every other full-height element
function pleats(width:number,folds:number,depth:number){
  const n=folds*8,geo=new THREE.PlaneGeometry(width,HEIGHT,n,1),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i)/width+.5;p.setX(i,u*width);p.setY(i,p.getY(i)+HEIGHT/2);
    p.setZ(i,Math.sin(u*folds*Math.PI*2)*depth*(p.getY(i)<.1?1.25:1));}
  geo.computeVertexNormals();return geo;}
export class CurtainSystem{
  closed=false;group=new THREE.Group();onChange:((closed:boolean)=>void)|null=null;
  private t=0;private from=0;private target=0;private anim=1;
  private leaves:{o:THREE.Object3D;open:number;delay:number}[]=[];
  constructor(root:THREE.Object3D){
    this.group.name='Curtains';root.add(this.group);
    const sheer=getMaterial('sheerFabric'),black=getMaterial('blackoutFabric');
    for(const[axis,coord,a,b,kind]of OPENINGS){if(kind!=='glass')continue;
      // hang on the room side: south of the north glazing, west of the junior balcony glass
      const half=(b-a)/2;
      for(const[mat,gap,open,delay]of[[sheer,.12,.3,0],[black,.2,.13,.12]] as const)for(const side of[0,1]){
        const m=new THREE.Mesh(pleats(half+.02,Math.round(half*7),.028),mat);
        m.name=mat===sheer?'Curtain_Sheer':'Curtain_Blackout';m.castShadow=mat===black;m.receiveShadow=true;
        const g=new THREE.Group();g.add(m);
        const at=side?b+.04:a-.04;
        if(axis==='y'){g.position.set(at,.02,-(coord-gap));g.rotation.y=side?Math.PI:0;}
        else{g.position.set(coord-gap,.02,-at);g.rotation.y=side?-Math.PI/2:Math.PI/2;}
        this.group.add(g);this.leaves.push({o:g,open,delay});}
      const rod=new THREE.Mesh(new THREE.BoxGeometry(axis==='y'?b-a+.2:.05,.035,axis==='y'?.05:b-a+.2),getMaterial('bronzeDark'));
      rod.name='CurtainRod';rod.position.set(axis==='y'?(a+b)/2:coord-.16,1.01,axis==='y'?-(coord-.16):-(a+b)/2);this.group.add(rod);}
    this.apply(0);}
  set(closed:boolean,instant=false){
    this.closed=closed;this.from=this.t;this.target=closed?1:0;this.anim=instant?1:0;
    if(instant){this.t=this.target;this.apply(this.t);}this.onChange?.(closed);}
  toggle(){this.set(!this.closed);}
  get progress(){return this.t;}
  update(dt:number){if(this.anim>=1)return;
    this.anim=Math.min(1,this.anim+dt/1.05);this.t=this.from+(this.target-this.from)*this.anim;this.apply(this.t);}
  private apply(t:number){
    for(const l of this.leaves){const k=ease(THREE.MathUtils.clamp((t-l.delay)/(1-l.delay),0,1));
      l.o.scale.x=l.open+(1-l.open)*k;l.o.scale.z=1.9-.9*k;}
    requestShadows();}
}
