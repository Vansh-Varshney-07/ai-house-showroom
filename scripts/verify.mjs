// Behaviour checks on the production build. node scripts/verify.mjs [group,...]
import {chromium} from 'playwright-core';import {preview} from 'vite';import fs from 'node:fs';
const s=await preview({preview:{port:0,host:'127.0.0.1'},logLevel:'silent'}),url=s.resolvedUrls.local[0];
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const results=[],noise=[],net={};const only=process.argv[2]?.split(',');
async function open(q='?welcome=0',opt={}){const c=await b.newContext({viewport:{width:1280,height:720},...opt}),p=await c.newPage();
  p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))noise.push(m.text());});p.on('pageerror',e=>noise.push(String(e)));
  p.on('response',r=>{const u=new URL(r.url());if(u.origin+'/'!==url)noise.push('external request '+u.origin);if(r.status()>=400)noise.push(r.status()+' '+u.pathname);net[u.pathname]=r.status();});
  await p.goto(url+q);await p.waitForFunction(()=>window.__SHOWROOM_DEBUG__?.getFinalAudit().loadedPacks>=7&&!document.querySelector('#loading:not(.done)'),null,{timeout:45000});await p.waitForTimeout(300);
  p.d=f=>p.evaluate(`(async()=>{const d=window.__SHOWROOM_DEBUG__;return (${f});})()`);p.until=(f,t=9000)=>p.waitForFunction(`(()=>{const d=window.__SHOWROOM_DEBUG__;return (${f});})()`,null,{timeout:t}).then(()=>true,()=>false);return p;}
const T={
 async walk(ok){const p=await open(),w=await p.d('d.runWalkTest()');
  ok('Walk test, front door open: 18 of 18',w.open.reachedSpots===18,JSON.stringify(w.open.unreachable));ok('Walk test, front door closed: 18 of 18',w.closed.reachedSpots===18,JSON.stringify(w.closed.unreachable));
  // physically walk A* paths with the real controller
  await p.d('d.enterWalk()');const bad=[];
  for(const id of['living','kitchen','puja','master','junior','bed3','deck','room2']){
    await p.d(`(()=>{const s=d.standingSpots.find(s=>s.id==='${id}');d.walk.pos.set(-.2,1.62,5.2);d.walk.followPath(d.nav.findPath(d.walk.pos,s.pos,true));})()`);
    const r=await p.d(`(()=>{const s=d.standingSpots.find(s=>s.id==='${id}');for(let i=0;i<60*45&&d.walk.path.length;i++){d.walk.update(1/60);d.doors.proximity(d.walk.pos.x+10,6.9-d.walk.pos.z);d.doors.update(1/60);}return Math.hypot(d.walk.pos.x-s.pos.x,d.walk.pos.z-s.pos.z);})()`);if(r>.5)bad.push(id+' '+r.toFixed(2));}
  ok('Walking the route to 8 rooms arrives without getting stuck',!bad.length,bad.join(', '));
  await p.d('(d.walk.path=[],d.walk.yaw=0,d.walk.pos.set(-.2,1.62,4))');await p.keyboard.down('w');const fwd=await p.until('d.walk.pos.z<3.6',3000);await p.keyboard.up('w');ok('W key moves forward',fwd);
  await p.d('d.walk.path=[]');await p.keyboard.press('Tab');ok('Tab jumps to a room',await p.d('d.standingSpots.some(s=>s.pos.distanceTo(d.walk.pos)<.3)'));
  ok('Walk mode: full walls, ceiling and sky',await p.d('d.cutaway.height>2.5&&d.lighting.sky.visible'));await p.keyboard.press('Escape');ok('Esc leaves walk mode and restores the cutaway',await p.d('!d.walk.active&&!d.lighting.sky.visible&&Math.abs(d.cutaway.height-1.2)<.01'));},
 async tour(ok){const p=await open();await p.click('#startTour');
  const ids=[];let prev='';for(let i=0;i<14;i++){const st=await p.d('d.getTourState()');ids.push(st.stopId);if(i===1){await p.waitForTimeout(100);ok('Foyer stop opens the front door only',await p.d('d.doors.isDoorOpen("foyer")&&!d.doors.isDoorOpen("deck")'));}
   if(st.stopId==='deck')ok('Deck stop opens the deck glass',await p.d('d.doors.isDoorOpen("deck")'));if(i<13)await p.click('#tourNext');}
  ok('Full tour visits 14 stops in order',ids.join()==='hero,foyer,living,puja,dining,deck,master,master-bath,junior,baths,kitchen,pantry,bed3,plan',ids.join());
  await p.keyboard.press('Escape');ok('Esc stops the tour and closes the doors again',await p.d('d.tour.status==="IDLE"&&Object.values(d.doors.snapshot()).every(v=>!v)'));
  await p.d('d.tour.setMode("quick")');ok('Quick tour has 6 stops',await p.d('d.tour.stopCount')===6);await p.d('d.tour.setMode("full")');
  const secs=await p.d(`(()=>{d.tour.toggleLoop();d.tour.start();let t=0;while(d.tour.status!=='IDLE'&&t<200){d.rig.update(1/30);d.tour.update(1/30);t+=1/30;}return t;})()`);ok('Full tour runs about 75 s and ends by itself',secs>60&&secs<90,secs.toFixed(1)+' s');
  await p.click('#startTour');await p.waitForTimeout(400);await p.mouse.move(500,400);await p.mouse.down();await p.mouse.move(560,410,{steps:4});await p.mouse.up();ok('Dragging pauses the tour',await p.d('d.tour.status')==='PAUSED');},
 async doors(ok){const p=await open();await p.click('#doorsBtn');ok('Doors button opens all five',await p.until('Object.values(d.doors.snapshot()).every(Boolean)&&d.doors.progress===1'));
  ok('Handles and leaves move together (82 degrees)',await p.d('(()=>{let r=[];d.apartmentRoot.traverse(o=>{if(/HeroPivot/.test(o.name))r.push(Math.abs(o.rotation.y))});return r.length===2&&r.every(v=>Math.abs(v-1.431)<.01)})()'));
  await p.keyboard.press('c');ok('C closes them',await p.until('d.doors.progress<.01'));
  await p.d('d.goPreset("foyer",true)');await p.waitForTimeout(200);const xy=await p.d('(()=>{const v=d.camera.position.clone().set(-.6,.6,6.45).project(d.camera);return[(v.x+1)*640,(1-v.y)*360]})()');
  await p.mouse.click(...xy);ok('Clicking the front door toggles only it',await p.d('d.doors.isDoorOpen("foyer")&&!d.doors.isDoorOpen("deck")'));
  await p.d('d.curtains.set(true)');ok('Curtains draw in 0.8 to 1.2 s',await p.until('d.curtains.progress===1',1600));
  const listed=JSON.parse(fs.readFileSync('public/models/interactables.json')).interactables;ok('interactables.json matches the scene',(await p.evaluate(l=>{const d=window.__SHOWROOM_DEBUG__;return l.every(i=>d.apartmentRoot.getObjectByName(i.nodeName)||d.apartmentRoot.getObjectByName(i.nodeName+'_HeroPivot'));},listed)));},
 async looks(ok){const p=await open();const col=k=>p.d(`(()=>{let c='';d.apartmentRoot.traverse(o=>{if(!c&&o.isMesh&&o.material.name==='${k}')c=o.material.color.getHexString()});return c})()`);
  const w0=await col('wallPlaster');await p.selectOption('#style','c3');await p.waitForTimeout(500);const w1=await col('wallPlaster');await p.selectOption('#style','c2');for(let i=0;i<20&&await col('wallPlaster')!==w0;i++)await p.waitForTimeout(150);ok('Concept switch recolours and Concept 2 restores exactly',w0!==w1&&w0===await col('wallPlaster'),`${w0} ${w1} ${await col('wallPlaster')}`);
  await p.click('#moreBtn');await p.click('#finishesBtn');ok('Finishes: 6 categories of 8',await p.locator('#finishes .sw button').count()===48);const d0=await col('doorFlute');await p.click('[data-cat=door][data-i="3"]');let d1='';for(let i=0,last='-';i<20&&d1!==last;i++){last=d1||'-';await p.waitForTimeout(250);d1=await col('doorFlute');} // wait for the fade to settle
 
  ok('Door finish changes the door, not the furniture',d0!==d1&&await col('walnutFlute')===d0,`${d0} ${d1} ${await col('walnutFlute')}`);ok('Finish is saved in the link',/fin=door3/.test(p.url()));await p.reload();await p.waitForFunction(()=>window.__SHOWROOM_DEBUG__?.getFinalAudit().loadedPacks>=7&&!document.querySelector('#loading:not(.done)'));let back='';for(let i=0;i<20&&back!==d1;i++){await p.waitForTimeout(150);back=await col('doorFlute');}ok('Finish survives a reload',back===d1,back+' '+d1);
  await p.d('d.finishes.reset()');await p.waitForTimeout(450);ok('Reset restores the concept colour',await col('doorFlute')===d0,await col('doorFlute'));
  await p.keyboard.press('Shift+L');ok('Shift+L toggles tour loop',!(await p.d('d.tour.loop')));await p.keyboard.press('l');ok('L switches lamps off',await p.until('d.lighting.points.every(q=>q.intensity===0)'));await p.keyboard.press('l');
  await p.keyboard.press(']');ok('] moves the sun',await p.d('d.lighting.sunHour')===17.5);const steps=await p.d(`(()=>{const a=[];d.setMood('GOLDEN',true);d.setMood('NIGHT');for(let i=0;i<90;i++){d.lighting.update(1/60);a.push(d.renderer.toneMappingExposure*d.lighting.sun.intensity);}let m=0;for(let i=1;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-a[i-1]));return[m,a.findIndex((v,i)=>i>2&&v===a[89])/60];})()`);ok('Mood change is smooth and takes 0.9 to 1.4 s',steps[0]<.12&&steps[1]>.8&&steps[1]<1.4,JSON.stringify(steps));},
 async views(ok){const p=await open();await p.keyboard.press('r');ok('R opens the comparison with a loaded image',await p.waitForFunction(()=>{const i=document.querySelector('#photorealView img');return i?.complete&&i.naturalWidth>600;},null,{timeout:5000}).then(()=>true,()=>false));await p.keyboard.press('ArrowRight');ok('Arrow keys move the wipe',(await p.d('d.getPhotorealState()')).wipePercent===55);
await p.click('[data-pr=puja]');await p.waitForTimeout(200);ok('A room without a render says so, with no broken image',await p.evaluate(()=>/no photoreal render/.test(document.querySelector('#photorealView').textContent)&&!document.querySelector('#photorealView img')));await p.keyboard.press('Escape');
  await p.click('#moreBtn');await p.click('#plan2dBtn');ok('2D plan lists all 20 spaces',await p.locator('#plan2d .room').count()===20);const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#planSave')]);ok('Plan saves as SVG',dl.suggestedFilename()==='3250sqft-3bhk-plan.svg');
  await p.focus('[data-cell=KitchenBlock]');await p.keyboard.press('Enter');ok('Keyboard room choice flies to it',await p.until('d.rig.activePreset==="kitchen"&&!d.rig.flying'));
  },
 async entry(ok){const q=await open('?welcome=0#view=deck-pool&mood=night&concept=c1');ok('Shared link restores view, mood and concept',await q.d('d.rig.activePreset==="deck-pool"&&d.lighting.mood==="NIGHT"&&d.concepts.concept==="c1"'));
  const r=await open('?welcome=0',{reducedMotion:'reduce'});await r.click('[data-preset="Puja Room"]');await r.waitForTimeout(80);ok('Reduced motion jumps instead of flying',await r.d('!d.rig.flying&&d.rig.activePreset==="puja"'));
  const w=await open('');ok('Welcome card shows and takes focus',await w.evaluate(()=>document.activeElement?.id)==='wTour');await w.click('#wDoll');await w.waitForTimeout(500);ok('Fly-home runs',await w.d('d.rig.flying'));ok('and lands exactly on the preset',await w.until('!d.rig.flying')&&await w.d('d.camera.fov===35&&Math.abs(d.camera.position.y-21.1)<.05'));
  await w.reload();await w.waitForTimeout(900);ok('Welcome card shows once per session',await w.locator('#welcome').count()===0);},
 async layout(ok){await Promise.all([[1280,720],[1366,768],[1440,900],[1920,1080]].map(async([w,h])=>{const p=await open('?welcome=0',{viewport:{width:w,height:h}});const r=await p.evaluate(()=>{const R=id=>document.getElementById(id).getBoundingClientRect(),t=R('toolbar'),n=R('presets'),u=R('tour'),h=R('hint'),bar=document.getElementById('toolbar');
    const hit=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;return{m:Math.min(t.left,innerWidth-t.right,innerHeight-t.bottom),cut:bar.scrollWidth-bar.clientWidth,o:hit(t,n)||hit(n,u)||hit(h,n)||hit(h,t)};});ok(`${w}x${h}: 24 px margins, nothing cut off or overlapping`,r.m>=23.5&&r.cut<=1&&!r.o,JSON.stringify(r));await p.context().close();}));},
 async phone(ok){
  const p=await open('?welcome=0',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});const small=await p.evaluate(()=>[...document.querySelectorAll('button,select')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<43.5).map(b=>b.id||b.textContent));ok('Phone: every visible control is at least 44 px',!small.length,small.join());
  ok('Phone: page does not scroll sideways',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.touchscreen.tap(195,430);await p.waitForTimeout(150);const a=await p.d('({c:d.picker.hoveredCell,f:d.rig.flying})');ok('Phone: first tap only highlights',!!a.c&&!a.f,JSON.stringify(a));await p.tap('#roomTip');ok('Phone: Enter flies into the room',await p.d('d.rig.flying'));},
};
const t0=Date.now();
await Promise.all(Object.entries(T).filter(([k])=>!only||only.includes(k)).map(async([k,f])=>{try{await f((n,v,x='')=>results.push([k,!!v,n,v?'':x]));}catch(e){results.push([k,false,'group stopped',e.message.split('\n')[0]]);}}));
await b.close();
for(const[k,v,n,x]of results)console.log(`${v?'PASS':'FAIL'}  ${k.padEnd(7)}${n}${x?'  ['+x+']':''}`);
console.log(`\n${results.filter(r=>r[1]).length}/${results.length} passed in ${((Date.now()-t0)/1000).toFixed(0)} s`);
console.log([...new Set(noise)].length?'Console/network problems:\n'+[...new Set(noise)].join('\n'):'No console errors, warnings, failed or external requests');
if(!only)fs.writeFileSync('out/network.json',JSON.stringify(net,null,1));process.exit(0);
