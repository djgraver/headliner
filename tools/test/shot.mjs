// Takes pictures from chosen spots. usage: node shot.mjs 'index.html?test' out.jpg 1280 720 "G.at('pub','last-orders',60,'drums')" ...
// views: singer, drums, bass, or none for the crowd
import fs from 'fs';import {open,out} from '../page.mjs';
const site=await open();
const [,,url,pic,w=1280,h=720,...ev]=process.argv;const p=await site.browser.newPage({viewport:{width:+w,height:+h}});
p.on('console',m=>console.log('>',m.text().slice(0,600)));p.on('pageerror',e=>console.log('ERR',e.message.slice(0,800),(e.stack||'').split('\n').slice(1,4).join('|')));
await p.goto(site.url+url);
await p.waitForFunction('window.READY',{timeout:110000}).catch(e=>console.log('timeout'));
if(!ev.length)ev.push('1');let i=0;for(const e of ev){const v=await p.evaluate(e).catch(e=>'EVAL '+e.message);if(v!==1&&v!==undefined&&typeof v!='object')console.log(i,String(v).slice(0,1500));
 const o=ev.length>1?pic.replace('.jpg',`_${i}.jpg`):pic;const d=await p.evaluate("window.SNAP?window.SNAP():null");if(d&&!process.env.PAGE)fs.writeFileSync(out+'/'+o,Buffer.from(d.split(',')[1],'base64'));else await p.screenshot({path:out+'/'+o,type:'jpeg',quality:88});i++}
await site.close();
