// Local HTTPS dev server for phone / Meta Quest WebXR testing.
// Usage: npm run build && node scripts/serve-https.mjs [port]
// Generates a self-signed cert via openssl if cert.pem/key.pem are absent;
// accept the browser warning once on the device. Serves dist/ on LAN.
import https from 'node:https';import fs from 'node:fs';import path from 'node:path';
import os from 'node:os';import {execSync} from 'node:child_process';
const port=+(process.argv[2]||8443),root=path.resolve('dist');
if(!fs.existsSync('cert.pem')||!fs.existsSync('key.pem'))
  execSync('openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 30 -nodes -subj "/CN=ai-house-showroom"',{stdio:'inherit'});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
 '.glb':'model/gltf-binary','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
https.createServer({key:fs.readFileSync('key.pem'),cert:fs.readFileSync('cert.pem')},(req,res)=>{
  let f=path.join(root,decodeURIComponent(req.url.split('?')[0]));
  if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403);return res.end();} // never serve anything outside dist/
  if(f===root||f===root+path.sep)f=path.join(root,'index.html');
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
}).listen(port,'0.0.0.0',()=>{
  const ip=Object.values(os.networkInterfaces()).flat()
    .find(i=>i&&i.family==='IPv4'&&!i.internal)?.address||'localhost';
  console.log(`Showroom HTTPS: https://${ip}:${port}  (Quest/phone on same Wi-Fi)`);});
