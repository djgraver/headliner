// Draws the far crowd from the crowd characters and saves it as crowd/far.webp. Run it when the characters change. Needs ffmpeg.
import fs from 'fs';import {execFileSync} from 'child_process';import {open,root,out} from '../page.mjs';
const site=await open();const p=await site.browser.newPage({viewport:{width:320,height:200}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`${site.url}index.html?test&v=pub`);await p.waitForFunction('window.READY',{timeout:90000});
fs.writeFileSync(out+'/far.png',Buffer.from((await p.evaluate('G.bake()')).split(',')[1],'base64'));await site.close();
execFileSync('ffmpeg',['-v','error','-y','-i',out+'/far.png','-c:v','libwebp','-quality','86',root+'/crowd/far.webp']);
