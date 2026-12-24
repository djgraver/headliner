// Adds a song with guitar through the page: skips the remover, then runs it, then checks what is stored and that it plays.
// Needs ffmpeg and split/six_*.bin.
import fs from 'fs';import {open,root,out} from '../page.mjs';
import {execFileSync as x} from 'child_process';x('ffmpeg',['-v','error','-y',...['drums','bass','keys','guitar','vocals'].flatMap(k=>['-ss','60','-t','18','-i',`${root}/songs/long-way-home_${k}.mp3`]),'-filter_complex','amix=5:normalize=0,volume=.6',out+'/My_Test_Song.mp3']);

const site=await open();const p=await site.browser.newPage({viewport:{width:480,height:640}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,300)));
await p.addInitScript(()=>{if(!localStorage.getItem('stage.mix'))localStorage.setItem('stage.mix',JSON.stringify({guitar:.8}))});
await p.goto(`${site.url}index.html?debug`);await p.waitForFunction('window.READY',{timeout:60000});
const card=()=>p.evaluate(()=>document.getElementById('card').hidden?'(none)':document.getElementById('card').innerText.replace(/\n+/g,' | '));const until=async(re,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(re.test(await card()))return true;await p.waitForTimeout(500)}return false};
// 1: skip button
await p.setInputFiles('#file',out+'/My_Test_Song.mp3');await until(/Keep this page open/,20000);console.log('on adding:',await card());await p.screenshot({path:out+'/add0.png'});
await p.evaluate(()=>document.querySelector('[data-a=as]').click());console.log('skipped ok',await until(/Ready to play/,60000),await card());await p.evaluate(()=>document.querySelector('[data-a=ok]').click());await p.waitForTimeout(300);console.log('row:',await p.evaluate(()=>document.querySelector('[data-g]').closest('.wrap').innerText.replace(/\n/g,' | ')));await p.screenshot({path:out+'/add1.png'});
// 2: take the guitar out of the saved one
const t=Date.now();await p.evaluate(()=>document.querySelector('[data-g]').click());console.log('split done',await until(/Ready to play|didn.t work/,400000),Math.round((Date.now()-t)/1000)+'s',await card());await p.evaluate(()=>document.querySelector('[data-a=ok]').click());
console.log('stored:',await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('stage-songs');q.onsuccess=()=>{const d=q.result.transaction(['meta','stems']);d.objectStore('meta').getAll().onsuccess=e=>{const m=e.target.result;d.objectStore('stems').get(m[0].id).onsuccess=f=>r(JSON.stringify({songs:m.length,split:m[0].split,bpm:m[0].bpm,stems:Object.keys(f.target.result),guide:D.snd.lv.guitar}))}}})));
// the parts as the page made them, for checking against the true ones
const parts=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('stage-songs');q.onsuccess=()=>{q.result.transaction(['stems']).objectStore('stems').getAll().onsuccess=e=>{const o=e.target.result[0],u={};for(const k in o){let b='';const a=new Uint8Array(o[k].buffer);for(let i=0;i<a.length;i+=32768)b+=String.fromCharCode(...a.subarray(i,i+32768));u[k]=btoa(b)}r(u)}}}));
for(const k in parts){const f=`${out}/part_${k}`;fs.writeFileSync(f,Buffer.from(parts[k],'base64'));let best='';// how much of each true part is in it, as a correlation
 const pcm=a=>{const b=x('ffmpeg',['-v','error',...a,'-ac','1','-ar','8000','-f','f32le','-'],{maxBuffer:1e8});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))},m=pcm(['-i',f]);for(const t of['drums','bass','keys','guitar','vocals']){const y=pcm(['-ss','60','-t','18','-i',`${root}/songs/long-way-home_${t}.mp3`]);let a=0,b=0,c=0;for(let i=0;i<Math.min(m.length,y.length);i++){a+=m[i]*y[i];b+=m[i]**2;c+=y[i]**2}best+=` ${t} ${(a/Math.sqrt(b*c)).toFixed(2)}`}console.log('part',k,fs.statSync(f).size,'bytes, matches',best)}
await p.evaluate(()=>document.getElementById('go').click());await p.waitForFunction(()=>D.mode=='show',{timeout:40000});await p.waitForTimeout(9000);console.log('playing at',await p.evaluate(()=>D.t.toFixed(1)+' bounce every '+D.div+' beats, stems '+Object.keys(D.snd.stems)+' guitar level '+D.snd.g.guitar.gain.value.toFixed(2)));
await p.evaluate(()=>document.getElementById('mx').click());await p.waitForTimeout(400);console.log('mix:',await p.evaluate(()=>document.getElementById('panel').innerText.replace(/\n+/g,' | ').slice(0,260)));await p.screenshot({path:out+'/add4.png'});
await site.close();
