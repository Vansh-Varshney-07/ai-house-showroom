// The loading screen must always lift: normal, one model missing, slow connection, no workers.
import {chromium} from 'playwright-core';import {preview} from 'vite';
const s=await preview({preview:{port:0,host:'127.0.0.1'},logLevel:'silent'}),b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']});let bad=0;
const run=async(name,setup,packs)=>{const c=await b.newContext({viewport:{width:1280,height:720}}),p=await c.newPage();await setup(p);const t=Date.now();let up=null,n=0,moves=false;
  try{await p.goto(s.resolvedUrls.local[0]+'?welcome=0',{waitUntil:'commit'});await p.waitForFunction(()=>!document.querySelector('#loading:not(.done)')&&window.__SHOWROOM_DEBUG__,null,{timeout:25000});up=Date.now()-t;
    await p.waitForFunction(k=>window.__SHOWROOM_DEBUG__.getFinalAudit().loadedPacks>=k,packs,{timeout:25000});await p.waitForTimeout(1500);
    const f=()=>p.evaluate(()=>window.__SHOWROOM_DEBUG__.renderer.info.render.frame),a=await f();await p.waitForTimeout(600);moves=await f()>a;n=await p.evaluate(()=>window.__SHOWROOM_DEBUG__.getFinalAudit().loadedPacks);}catch(e){console.log(String(e).slice(0,160));}
  const ok=up!==null&&moves&&n>=packs;if(!ok)bad++;console.log(ok?'PASS':'FAIL',' loading ',name,`: visible after ${up} ms, ${n} packs, frames running ${moves}`);await c.close();};
await run('normal',async()=>{},7);
await run('one model missing',p=>p.route('**/kitchen-pantry.glb',r=>r.abort()),6);
await run('slow connection',p=>p.route('**/*.glb',async r=>{await new Promise(k=>setTimeout(k,7000));await r.continue().catch(()=>{});}),7);
await run('no worker support',p=>p.addInitScript(()=>{window.Worker=new Proxy(window.Worker,{construct(t,a){if(String(a[0]).includes('texturePaint'))throw new Error('blocked');return new t(...a);}});}),7);
await b.close();process.exit(bad?1:0);
