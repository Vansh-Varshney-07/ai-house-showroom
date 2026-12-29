// Headless self-test: walk test, screenshots, console/network errors.
// Usage: node scripts/selftest.mjs [baseUrl]  (needs puppeteer in ../node_modules)
import puppeteer from '../../node_modules/puppeteer/lib/puppeteer/puppeteer.js';
import fs from 'node:fs';
const base=process.argv[2]||'http://localhost:4173';
const out=process.env.HOME+'/workspace/your_files';
const browser=await puppeteer.launch({headless:true,args:[
 '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage();
const errors=[],failed=[];
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('pageerror',e=>errors.push(String(e)));
page.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url());});
await page.setViewport({width:1280,height:720});
await page.goto(base+'/?welcome=0&low=1',{waitUntil:'networkidle2',timeout:120000});
await page.waitForFunction(()=>window.__SHOWROOM_DEBUG__?.getFinalAudit().loadedPacks>=7,
 {timeout:180000,polling:1000}).catch(()=>{});
const walk=await page.evaluate(()=>window.__SHOWROOM_DEBUG__.runWalkTest());
const audit=await page.evaluate(()=>window.__SHOWROOM_DEBUG__.getFinalAudit());
const level2=await page.evaluate(()=>window.__SHOWROOM_DEBUG__.getLevel2State());
console.log(JSON.stringify({walk,audit,level2,consoleErrors:errors,failed}));
const shot=async(name)=>page.screenshot({path:`${out}/ai-house-level2-${name}.png`});
await shot('iso');
await page.evaluate(()=>{document.getElementById('plan2dBtn').click();});
await new Promise(r=>setTimeout(r,600));await shot('plan2d');
await page.evaluate(()=>{document.getElementById('planClose').click();
 document.getElementById('finishesBtn').click();});
await new Promise(r=>setTimeout(r,600));await shot('finishes');
await page.evaluate(()=>{document.getElementById('finClose').click();
 window.__SHOWROOM_DEBUG__.goPreset('deck-pool',true);});
await new Promise(r=>setTimeout(r,1500));await shot('deck');
await page.setViewport({width:390,height:844});
await page.goto(base+'/?low=1',{waitUntil:'networkidle2',timeout:120000});
await new Promise(r=>setTimeout(r,4000));await shot('mobile-welcome');

await browser.close();
