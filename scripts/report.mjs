// Writes out/report-data.json: debug audit, walk test and network table for the built site.
import {chromium} from 'playwright-core';import {preview} from 'vite';import fs from 'node:fs';
const s=await preview({preview:{port:0,host:'127.0.0.1'},logLevel:'silent'}),b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']});
const base=s.resolvedUrls.local[0],p=await b.newPage({viewport:{width:1280,height:720}}),network=[],messages=[];
p.on('console',m=>/error|warning/.test(m.type())&&messages.push(m.type()+': '+m.text()));p.on('pageerror',e=>messages.push('pageerror: '+e));
p.on('requestfailed',r=>messages.push('failed: '+r.url()));
p.on('response',async r=>{const row={url:r.url().replace(base,'/'),status:r.status(),kB:0};network.push(row);try{row.kB=+((await r.body()).length/1024).toFixed(1);}catch{}});
await p.goto(base+'?welcome=0');await p.waitForFunction(()=>window.__SHOWROOM_DEBUG__?.getFinalAudit().loadedPacks>=7&&!document.querySelector('#loading:not(.done)'));await p.waitForTimeout(5000);
const data=await p.evaluate(async()=>{const d=window.__SHOWROOM_DEBUG__;return{audit:d.getFinalAudit(),tour:d.getTourState(),photoreal:d.getPhotorealState(),walk:await d.runWalkTest()};});
fs.writeFileSync('out/report-data.json',JSON.stringify({...data,network,messages},null,1));
console.log(JSON.stringify(data.audit),'\n',JSON.stringify(data.walk).slice(0,1500),'\n',JSON.stringify(data.photoreal).slice(0,300));for(const n of network)console.log(n.status,n.kB,n.url);console.log('messages',messages);await b.close();process.exit(0);
