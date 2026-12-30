import * as THREE from 'three';
import {getCell,getCellWorldBounds,dimsLabel} from '../camera/worldCoords';
/** Room picking: brass outline and name on hover, click to fly. On touch the first tap only highlights;
 *  a second tap on the same room, or its Enter button, flies. */
const EDGE=.05;
export class RoomPicker{
  hoveredCell:string|null=null;enabled=true;onPick:((cellId:string)=>void)|null=null;
  private ray=new THREE.Raycaster();private plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  private outline=new THREE.Group();private bars:THREE.Mesh[]=[];private pad:THREE.Mesh;private tip=document.createElement('div');
  private down={x:0,y:0,t:0};private flash=0;private armed:string|null=null;
  constructor(scene:THREE.Scene,private cells:string[],private getCamera:()=>THREE.Camera,private canvas:HTMLCanvasElement){
    const brass=new THREE.MeshBasicMaterial({color:0xe2bd74,transparent:true,opacity:.95,depthTest:false});
    for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(1,.012,1),brass);b.renderOrder=20;this.bars.push(b);this.outline.add(b);}
    this.outline.position.y=.03;this.outline.visible=false;
    this.pad=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xe2bd74,transparent:true,opacity:.14,depthWrite:false}));
    this.pad.rotation.x=-Math.PI/2;this.pad.position.y=.018;this.pad.visible=false;scene.add(this.outline,this.pad);
    this.tip.id='roomTip';this.tip.className='card';this.tip.hidden=true;document.body.append(this.tip);
    this.tip.addEventListener('click',()=>{const id=this.armed;if(id)this.go(id);});
    canvas.addEventListener('pointermove',e=>{if(this.enabled&&e.pointerType!=='touch'&&!e.buttons)this.hover(e);else if(e.buttons)this.clear();});
    canvas.addEventListener('pointerdown',e=>{this.down={x:e.clientX,y:e.clientY,t:performance.now()};});
    canvas.addEventListener('pointerup',e=>{
      if(!this.enabled||e.button!==0||Math.hypot(e.clientX-this.down.x,e.clientY-this.down.y)>6||performance.now()-this.down.t>350)return;
      const id=this.pick(e);if(!id)return this.clear();
      if(e.pointerType==='touch'&&this.armed!==id)return this.arm(id);
      this.go(id);});
    canvas.addEventListener('pointerleave',()=>{if(!this.armed)this.clear();});}
  private go(id:string){this.flash=.7;this.show(id);this.tip.hidden=true;this.armed=null;this.onPick?.(id);setTimeout(()=>this.clear(),700);}
  private arm(id:string){this.armed=this.hoveredCell=id;this.show(id);const c=getCell(id)!;
    this.tip.classList.add('touch');this.tip.innerHTML=`<div><b>${c.name.toUpperCase().replace('&','&amp;')}</b><span>${dimsLabel(c)}</span></div><button>ENTER</button>`;this.tip.hidden=false;}
  /** floor plane test: cheap, and works whether or not furniture is in the way */
  pick(e:{clientX:number;clientY:number}):string|null{
    this.ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1),this.getCamera());
    const p=this.ray.ray.intersectPlane(this.plane,new THREE.Vector3());if(!p)return null;const bx=p.x+10,by=6.9-p.z;
    return this.cells.find(id=>{const c=getCell(id)!;return bx>=c.x0&&bx<=c.x1&&by>=c.y0&&by<=c.y1;})??null;}
  private show(id:string){const b=getCellWorldBounds(id);if(!b)return;const{width:w,depth:d,center:c}=b;
    this.outline.position.set(c.x,.03,c.z);this.pad.position.set(c.x,.018,c.z);this.pad.scale.set(w,d,1);
    this.bars.forEach((m,i)=>{const h=i<2;m.scale.set(h?w:EDGE,1,h?EDGE:d);m.position.set(h?0:(i===2?-w/2:w/2),0,h?(i?-d/2:d/2):0);});
    this.outline.visible=this.pad.visible=true;}
  clear(){this.hoveredCell=this.armed=null;this.outline.visible=this.pad.visible=false;this.tip.hidden=true;this.tip.classList.remove('touch');this.canvas.style.cursor='';}
  private hover(e:PointerEvent){
    const id=this.pick(e);if(!id)return this.clear();
    if(id!==this.hoveredCell){this.hoveredCell=id;this.show(id);const c=getCell(id)!;this.tip.classList.remove('touch');
      this.tip.innerHTML=`<b>${c.name.toUpperCase().replace('&','&amp;')}</b><span>${dimsLabel(c)}</span><small>Click to enter</small>`;}
    this.tip.hidden=false;this.canvas.style.cursor='pointer';
    this.tip.style.left=Math.min(e.clientX+16,innerWidth-this.tip.offsetWidth-12)+'px';this.tip.style.top=Math.min(e.clientY+18,innerHeight-this.tip.offsetHeight-12)+'px';}
  update(dt:number){if(this.flash<=0)return;this.flash-=dt;(this.pad.material as THREE.MeshBasicMaterial).opacity=.14+.25*Math.max(0,this.flash/.7);}
}
