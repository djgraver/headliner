// Serves the game from this folder and opens it in a headless browser. Drawing is done in software, so it is slow but needs no graphics card.
import http from 'http';import fs from 'fs';import {fileURLToPath} from 'url';import {chromium} from 'playwright';
export const root=process.env.ROOT||fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,'');
export const work=(process.env.HEADLINER_WORK||root+'/work').replace(/\/$/,'');export const out=work+'/pictures';fs.mkdirSync(out,{recursive:true});
const types={js:'text/javascript',mjs:'text/javascript',html:'text/html',json:'application/json',jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',wasm:'application/wasm'};
// change(path, bytes) may return altered bytes, to plant a fault for a test
export async function open({change,args=[],extra={}}={}){
 const server=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u in extra){a.writeHead(200,{'content-type':'text/html'});return a.end(extra[u])}
  fs.readFile(root+u,(e,b)=>{if(e){a.writeHead(404);return a.end()}b=change?.(u,b)??b;a.writeHead(200,{'content-type':types[u.split('.').pop()]||'application/octet-stream'});a.end(b)})}).listen(0);
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:args.length?args:['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 return{browser,url:`http://localhost:${server.address().port}/`,async close(){await browser.close();server.close()}}}
