// Parallel screenshot runner on the built bundle (dist/), using installed Chrome + real GPU.
// Usage: node scripts/shots.mjs <outDir> [name,name,...]   (no names = all)
import {chromium} from 'playwright-core';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const out=process.argv[2]||'out/shots',only=process.argv[3]?.split(',');
fs.mkdirSync(out,{recursive:true});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary',
 '.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const root=path.resolve(process.env.DIST||'dist');
const server=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));
 if(f.endsWith(path.sep)||f===root)f=path.join(root,'index.html');
 if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end();}
 r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;
const {SHOTS}=await import('./shot-list.mjs');
const list=SHOTS.filter(s=>!only||only.includes(s.name));
const browser=await chromium.launch({channel:'chrome',headless:true,
 args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const problems=[];
// Plain camera views share an already-loaded page; anything that changes state gets a fresh one.
const plain=s=>!s.run&&!s.query&&!s.hash&&!s.vp&&!s.touch;
const cams=list.filter(plain),rest=list.filter(s=>!plain(s));
const jobs=[...rest.map(s=>[s])];const nCam=Math.min(2,cams.length);
for(let i=0;i<nCam;i++)jobs.unshift(cams.filter((_,k)=>k%nCam===i));
const ready=async page=>{await page.waitForFunction(()=>window.__SHOWROOM_DEBUG__?.getFinalAudit().loadedPacks>=7&&!document.querySelector('#loading:not(.done)'),null,{timeout:60000,polling:200});await page.waitForTimeout(700);};
async function worker(){for(let job;(job=jobs.shift());){
 const s=job[0];let cur=s;
 const ctx=await browser.newContext({viewport:s.vp??{width:1280,height:720},hasTouch:!!s.touch,deviceScaleFactor:s.dpr??1});
 const page=await ctx.newPage();
 page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver Message/.test(m.text()))problems.push(`${cur.name}: ${m.type()}: ${m.text()}`);});
 page.on('pageerror',e=>problems.push(`${cur.name}: pageerror: ${e}`));
 page.on('response',r=>{if(r.status()>=400)problems.push(`${cur.name}: ${r.status()} ${r.url()}`);});
 try{
  await page.goto(base+'/'+(s.query??'?welcome=0').trim()+(s.hash??''),{waitUntil:'load'});
  if(!s.early)await ready(page);
  for(const s of job){cur=s;
   if(s.preset)await page.evaluate(id=>window.__SHOWROOM_DEBUG__.goPreset(id,true),s.preset);
   if(s.run)await s.run(page);
   await page.waitForTimeout(s.wait??900);
   await page.screenshot({path:path.join(out,s.name+'.png')});
   if(s.report){const v=await page.evaluate(s.report);console.log(s.name,JSON.stringify(v));}}
 }catch(e){problems.push(`${cur.name}: FAILED ${e.message.split('\n')[0]}`);}
 await ctx.close();}}
const t=Date.now();
await Promise.all(Array.from({length:6},worker));
await browser.close();server.close();
console.log(`done in ${((Date.now()-t)/1000).toFixed(1)}s`);
console.log(problems.length?'PROBLEMS\n'+[...new Set(problems)].join('\n'):'no console errors, warnings or failed requests');
