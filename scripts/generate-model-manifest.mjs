import {existsSync,statSync,readFileSync,writeFileSync} from 'fs';import {createHash} from 'crypto';import {join} from 'path';
const dir='public/models';
const packs=[
 ['core-living-foyer-puja',0,[6.06,.81,0],1.2,['Drawing','DrawingWest','EntranceFoyer']],
 ['deck-pool',1,[7.55,10.42,0],.36,['DeckPool']],['kitchen-pantry',1,[.05,.5,0],.64,['KitchenBlock']],
 ['bed1-upper',1,[14.61,4.57,0],.78,['Bedroom1','BathWardrobeEast']],
 ['bed2-lower',2,[16.45,2.3,0],.72,['Bedroom2']],
 ['rooms-123',2,[12.05,3.2,0],.58,['Dressing','WardrobeSouth','WashroomSouth']],
 ['bed3-gaming',2,[.05,6.95,0],.78,['Bed3Block']]];
let report=[];try{report=JSON.parse(readFileSync(join(dir,'export_report.json')))}catch{}
const entries=packs.map(([id,tier,origin,scale,cells])=>{
 const file=id+'.glb',path=join(dir,file),ready=existsSync(path),r=report.find(x=>x.id===id);
 return{id,url:'/models/'+file,tier,sizeBytes:ready?statSync(path).size:0,triangles:r?.triangles??0,
  blenderOrigin:origin,threePosition:[origin[0]-10,origin[2],6.9-origin[1]],scale,rotationY:0,
  replacesProxyGroup:id,replacesCells:cells,status:ready?'ready':'pending',
  sha256:ready?createHash('sha256').update(readFileSync(path)).digest('hex'):null};});
const total=entries.reduce((s,e)=>s+e.sizeBytes,0);
if(total>18e6)console.warn('WARN total GLB >18MB',total);
entries.forEach(e=>{if(e.sizeBytes>4e6)console.warn('WARN pack >4MB',e.id,e.sizeBytes)});
writeFileSync(join(dir,'manifest.json'),JSON.stringify({version:1,totalBytes:total,packs:entries},null,2));
console.log(entries.map(e=>`${e.id} ${e.status} ${(e.sizeBytes/1e6).toFixed(2)}MB ${e.triangles} tris`).join('\n'),'\ntotal',(total/1e6).toFixed(2),'MB');
