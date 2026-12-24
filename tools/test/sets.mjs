// Adds two files at once, saves them, wipes the browser, adds the saved files back, then plays them as a set with the break between. Needs ffmpeg.
import fs from 'fs';import {open,root,out} from '../page.mjs';import {execFileSync as x} from 'child_process';
const make=(id,ss,t)=>{const f=`${out}/${t}.mp3`;x('ffmpeg',['-v','error','-y',...['drums','bass','keys','vocals'].flatMap(k=>['-ss',String(ss),'-t','20','-i',`${root}/songs/${id}_${k}.mp3`]),'-filter_complex','amix=4:normalize=0,volume=.6',f]);return f};
const A=make('long-way-home',60,'First_Song'),B=make('last-orders',40,'Second Song');
const site=await open();const p=await site.browser.newPage({viewport:{width:960,height:600},acceptDownloads:true});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,300)));
await p.addInitScript(()=>{if(!localStorage.getItem('stage.opt'))localStorage.setItem('stage.opt',JSON.stringify({detail:'low'}))});
const start=async()=>{await p.goto(`${site.url}index.html?debug`);await p.waitForFunction('window.READY',{timeout:60000})};await start();
const card=()=>p.evaluate(()=>document.getElementById('card').hidden?'(none)':document.getElementById('card').innerText.replace(/\n+/g,' | ')),until=async(re,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(re.test(await card()))return true;await p.waitForTimeout(200)}return false},press=a=>p.evaluate(a=>document.querySelector(`[data-a=${a}]`).click(),a);
const rows=()=>p.evaluate(()=>[document.getElementById('sh').innerText,...[...document.querySelectorAll('#sl .wrap')].map(e=>(e.firstChild.getAttribute('aria-pressed')=='true'?'* ':'  ')+e.innerText.replace(/\n+/g,' | ')),document.getElementById('go').innerText].join('\n   '));
// 1: two at once, neither with a guitar
await p.setInputFiles('#file',[A,B]);for(const i of[1,2]){await until(new RegExp(`Song ${i} of 2`),60000);console.log(i,await card());await press('as')}
console.log('both in',await until(/2 songs ready/,90000),await card());await p.screenshot({path:out+'/set0.png'});
// 2: save them as files
const got=[];p.on('download',d=>got.push(d));await press('keep');console.log('saved',await until(/^Saved/,60000),await card());const files=[];for(const d of got){const f=`${out}/${d.suggestedFilename()}`;await d.saveAs(f);files.push(f);console.log('  ',d.suggestedFilename(),fs.statSync(f).size)}await press('ok');console.log(await rows());await p.screenshot({path:out+'/set1.png'});
const beats=()=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('stage-songs');q.onsuccess=()=>{q.result.transaction(['meta']).objectStore('meta').getAll().onsuccess=e=>r(e.target.result.map(m=>[m.title,m.bpm,m.beats.length,m.secs.length,m.hits.length,m.packed,m.dur.toFixed(2)].join(' ')).sort().join('; '))}}));const was=await beats();
// 3: a browser that has forgotten everything
await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('stage-songs');q.onsuccess=()=>{const t=q.result.transaction(['meta','stems'],'readwrite');t.objectStore('meta').clear();t.objectStore('stems').clear();t.oncomplete=r}}));await start();console.log('forgotten:',await rows());
fs.writeFileSync(out+'/other.zip',Buffer.from('504b0506000000000000000000000000000000000000','hex'));const t=Date.now();await p.setInputFiles('#file',[...files,out+'/other.zip']);console.log('back in',await until(/ready/i,60000),Date.now()-t+' ms',await card());await press('ok');console.log(await rows());console.log('same data',was==await beats(),was);
// 4: play the set
await p.evaluate(()=>document.getElementById('go').click());await p.waitForFunction(()=>D.mode=='show',{timeout:40000});await p.waitForFunction(()=>D.t>2,{timeout:20000});console.log('playing',await p.evaluate(()=>[D.at,D.song.title,document.getElementById('nx').hidden?'no next button':'next button']+''));
await p.evaluate(()=>{const b=document.getElementById('bar').getBoundingClientRect(),x=b.left+b.width*(D.song.end-2)/D.song.dur;document.getElementById('bar').dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:b.top+3}))});
await p.waitForFunction(()=>D.brk!=null,{timeout:20000});const t0=Date.now();for(let i=0;i<4;i++){await p.waitForTimeout(1700);console.log('  break',await p.evaluate(()=>D.brk+' '+(document.getElementById('up').innerText||'').replace(/\n+/g,' | ')));await p.screenshot({path:`${out}/brk${i}.png`})}
await p.waitForFunction(()=>D.brk==null&&D.at==1,{timeout:30000});console.log('next song after',((Date.now()-t0)/1000).toFixed(1)+'s',await p.evaluate(()=>D.song.title));await p.waitForFunction(()=>D.t>1,{timeout:20000});
await p.evaluate(()=>{const b=document.getElementById('bar').getBoundingClientRect(),x=b.left+b.width*(D.song.end-2)/D.song.dur;document.getElementById('bar').dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:b.top+3}))});console.log('end',await until(/./,1)&&await until(/again|menu|set/i,40000),await card());await p.screenshot({path:out+'/set2.png'});
await site.close();
