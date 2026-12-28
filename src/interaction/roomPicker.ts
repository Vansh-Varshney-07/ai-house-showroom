import * as THREE from 'three';
import {getCell,getCellWorldBounds,dimsLabel} from '../camera/worldCoords';
/** Tap-any-room raycasting: hover brass outline + tooltip, click-vs-drag guard. */
export class RoomPicker{
  hoveredCell:string|null=null; enabled=true;
  onPick:((cellId:string)=>void)|null=null;
  private ray=new THREE.Raycaster(); private floors:THREE.Mesh[]=[];
  private outline:THREE.LineLoop; private pad:THREE.Mesh;
  private tooltip:HTMLElement; private downX=0;private downY=0;private downT=0;
  private flash=0;
  constructor(private scene:THREE.Scene,root:THREE.Object3D,
              private getCamera:()=>THREE.Camera,private canvas:HTMLCanvasElement){
    root.traverse(o=>{if(o instanceof THREE.Mesh&&o.name.startsWith('Floor_'))
      this.floors.push(o);});
    const geo=new THREE.BufferGeometry().setFromPoints(
      [new THREE.Vector3(-.5,0,-.5),new THREE.Vector3(.5,0,-.5),
       new THREE.Vector3(.5,0,.5),new THREE.Vector3(-.5,0,.5)]);
    this.outline=new THREE.LineLoop(geo,new THREE.LineBasicMaterial(
      {color:0xd4b16e,transparent:true,opacity:0.95}));
    this.outline.position.y=0.03;this.outline.visible=false;scene.add(this.outline);
    this.pad=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial({color:0xd4b16e,transparent:true,opacity:0.14,
        depthWrite:false}));
    this.pad.rotation.x=-Math.PI/2;this.pad.position.y=0.018;
    this.pad.visible=false;scene.add(this.pad);
    this.tooltip=document.createElement('div');this.tooltip.id='roomTip';
    this.tooltip.className='card';this.tooltip.style.display='none';
    document.body.append(this.tooltip);
    canvas.addEventListener('pointermove',e=>this.hover(e));
    canvas.addEventListener('pointerdown',e=>{
      this.downX=e.clientX;this.downY=e.clientY;this.downT=performance.now();});
    canvas.addEventListener('pointerup',e=>{
      if(!this.enabled)return;
      const moved=Math.hypot(e.clientX-this.downX,e.clientY-this.downY);
      if(moved>6||performance.now()-this.downT>350)return;
      const id=this.pick(e);if(id){this.flash=0.7;this.show(id);this.onPick?.(id);}});
    canvas.addEventListener('pointerleave',()=>this.clear());}
  private pick(e:PointerEvent):string|null{
    const ndc=new THREE.Vector2((e.clientX/innerWidth)*2-1,-(e.clientY/innerHeight)*2+1);
    this.ray.setFromCamera(ndc,this.getCamera());
    const hit=this.ray.intersectObjects(this.floors,false)[0];
    return hit?hit.object.name.replace('Floor_',''):null;}
  private show(id:string){
    const b=getCellWorldBounds(id);if(!b)return;
    for(const o of[this.outline,this.pad]){
      o.position.x=b.center.x;o.position.z=b.center.z;
      o.scale.set(b.width,1,b.depth);o.visible=true;}
    this.pad.scale.set(b.width, b.depth,1);}
  private clear(){this.hoveredCell=null;this.outline.visible=false;
    this.pad.visible=false;this.tooltip.style.display='none';
    this.canvas.style.cursor='';}
  private hover(e:PointerEvent){
    if(!this.enabled||e.pointerType==='touch'){return;}
    const id=this.pick(e);
    if(!id){if(!this.flash)this.clear();return;}
    this.hoveredCell=id;this.show(id);this.canvas.style.cursor='pointer';
    const c=getCell(id)!;
    this.tooltip.innerHTML=`<b>${c.name.toUpperCase()}</b><span>${dimsLabel(c)}</span>`;
    this.tooltip.style.display='block';
    const x=Math.min(e.clientX+14,innerWidth-190),y=Math.min(e.clientY+16,innerHeight-70);
    this.tooltip.style.left=x+'px';this.tooltip.style.top=y+'px';}
  update(dt:number){
    if(this.flash>0){this.flash-=dt;
      (this.pad.material as THREE.MeshBasicMaterial).opacity=
        0.14+0.25*Math.max(0,this.flash/0.7);
      if(this.flash<=0)(this.pad.material as THREE.MeshBasicMaterial).opacity=0.14;}}
}
