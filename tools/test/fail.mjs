// Breaks a venue, the crowd and the graphics on purpose, and shows what the player is told.
import {open} from '../page.mjs';
const site=await open({change(u,b){const s=b.toString();if(u.endsWith('venues.js'))return Buffer.from(s.replace("if(v.id=='hall'){\n","if(v.id=='hall'){throw new Error('test fault');\n"));if(u.endsWith('people.js'))return Buffer.from(s.replace('const SF=`uniform','const SF=`broken uniform'))}});const p=await site.browser.newPage({viewport:{width:480,height:300}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`${site.url}index.html?debug`);await p.waitForFunction('window.READY',{timeout:60000});
const st=()=>p.evaluate(()=>[document.querySelector('[data-v][aria-pressed=true]').dataset.v,'veil off '+document.getElementById('veil').classList.contains('off'),document.getElementById('card').hidden?'no card':document.getElementById('card').innerText].join(' | '));
for(const v of ['hall','bar','arena']){await p.evaluate(v=>{document.getElementById('card').hidden=true;document.querySelector(`[data-v=${v}]`).click()},v);await p.waitForTimeout(9000);console.log(v,'->',await st())}
await p.evaluate(()=>document.getElementById('c').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());await p.waitForTimeout(800);console.log('lost ->',await st());
await site.close();
