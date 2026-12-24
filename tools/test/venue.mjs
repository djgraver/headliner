// Plays a song in one venue and reports errors, draw calls and triangles. usage: node venue.mjs pub|bar|hall|arena|dome
import {open,out} from '../page.mjs';
const site=await open();
const v=process.argv[2],p=await site.browser.newPage({viewport:{width:480,height:270}});const seen={};const log=x=>{if(!seen[x]){seen[x]=1;console.log(v,x)}};
p.on('console',m=>/ReadPixels/.test(m.text())||log(m.type()+' '+m.text().slice(0,600)));p.on('pageerror',e=>log('ERR '+e.message+' '+(e.stack||'').split('\n').slice(1,4).join('|').slice(0,500)));
await p.addInitScript(()=>{const P=WebGL2RenderingContext.prototype;window.N={calls:0,tri:0,frames:0};const w=(k,f)=>{const o=P[k];P[k]=function(...a){N.calls++;N.tri+=f(a);return o.apply(this,a)}};w('drawElements',a=>a[1]/3);w('drawArrays',a=>a[1]/3);w('drawElementsInstanced',a=>a[1]/3*a[4]);w('drawArraysInstanced',a=>a[2]/3*a[3]);const l=P.linkProgram;window.LP=0;P.linkProgram=function(...a){LP++;return l.apply(this,a)};const r=requestAnimationFrame;window.requestAnimationFrame=f=>r(t=>{N.frames++;f(t)})});
await p.goto(`${site.url}index.html?debug&v=${v}`);await p.waitForFunction('window.READY',{timeout:60000});
await p.evaluate(()=>document.getElementById('go').click());await p.waitForFunction(()=>window.D.mode=='show',{timeout:40000}).catch(()=>console.log(v,'never started'));
await p.waitForTimeout(3000);
for(const f of (process.env.AT||".3,.75").split(",").map(Number)){await p.evaluate(f=>{const b=document.getElementById('bar'),r=b.getBoundingClientRect();b.onpointerdown({clientX:r.left+r.width*f})},f);await p.waitForTimeout(5000);await p.evaluate(()=>{N.calls=N.tri=N.frames=0});await p.waitForTimeout(4000);console.log(v,f,await p.evaluate(()=>`t ${D.t.toFixed(1)} E ${D.E.toFixed(2)} frames ${N.frames} calls/f ${Math.round(N.calls/N.frames)} tris/f ${Math.round(N.tri/N.frames)} programs ${LP}`))}
await p.screenshot({path:`${out}/p_${v}.png`,timeout:60000}).catch(()=>{});await site.close();
