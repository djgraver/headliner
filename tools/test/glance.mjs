// Plays a song, turns the head all the way round and watches for a lost picture. usage: node glance.mjs pub|bar|hall|arena|dome
// It plants the bad pixels that a strict graphics chip makes from a negative pow(). SRC=1 leaves them out; DARK=1 blacks out the picture instead.
import fs from 'fs';import {open,out} from '../page.mjs';
const v=process.argv[2];const site=await open({change(u,b){const s=b.toString();
 if(u.endsWith('venues.js')&&!process.env.SRC)return Buffer.from(s.replace(/(smoothstep\(\.3,2\.5,d\),1\.\);)/,'$1if(a<0.)gl_FragColor=vec4(uintBitsToFloat(0x7fc00000u));'));
 if(u.endsWith('main.js')&&process.env.DARK)return Buffer.from(s.replace('gl_FragColor=c;}','gl_FragColor=c*0.;}'))}});
const p=await site.browser.newPage({viewport:{width:480,height:270}});p.on('pageerror',e=>console.log(v,'ERR',e.message));p.on('console',m=>(m.type()=='error'||/glow/.test(m.text()))&&console.log(v,m.text().slice(0,300)));
// software drawing is slow, so keep the full-quality path on as a real chip would
await p.addInitScript(()=>localStorage.setItem('stage.opt',JSON.stringify({detail:'high'})));
await p.goto(`${site.url}index.html?debug&v=${v}`);await p.waitForFunction('window.READY',{timeout:60000});await p.evaluate(()=>document.getElementById('go').click());await p.waitForFunction(()=>D.mode=='show',{timeout:40000});await p.waitForTimeout(2500);
const seen=[];for(let k=0;k<+(process.env.K||6);k++){const im=await p.screenshot({type:'png',timeout:60000});fs.writeFileSync(`${out}/turn_${v}_${k}.png`,im);seen.push(await p.evaluate(async d=>{const im=new Image;im.src='data:image/png;base64,'+d;await im.decode();const c=document.createElement('canvas');c.width=48;c.height=27;const x=c.getContext('2d');x.drawImage(im,0,0,48,20,0,0,48,20);const q=x.getImageData(0,0,48,20).data;let n=0,m=0;for(let i=0;i<q.length;i+=4){const z=q[i]+q[i+1]+q[i+2];m+=z/3;if(z<12||z>600)n++}return Math.round(n/9.6)+'%/'+Math.round(m/960)},im.toString('base64')));
 await p.mouse.move(100,120);await p.mouse.down();await p.mouse.move(300,122,{steps:3});await p.mouse.up();await p.waitForTimeout(1500)}
console.log(v,'lost%/brightness while turning:',seen.join('  '));await site.close();
