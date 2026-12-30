// Runs one expression in the built showroom: node scripts/probe.mjs "<js using d>" [query]
import {chromium} from 'playwright-core';
import {preview} from 'vite';
const s=await preview({preview:{port:0,host:'127.0.0.1'},logLevel:'silent'}),b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(s.resolvedUrls.local[0]+(process.argv[3]??'?welcome=0'));
await p.waitForFunction(()=>window.__SHOWROOM_DEBUG__?.getFinalAudit().loadedPacks>=7&&!document.querySelector('#loading:not(.done)'),null,{timeout:60000});
const v=await p.evaluate(`(async()=>{const d=window.__SHOWROOM_DEBUG__;return (${process.argv[2]});})()`);
console.log(typeof v==='string'?v:JSON.stringify(v,null,1));await b.close();await s.httpServer.close();process.exit(0);
