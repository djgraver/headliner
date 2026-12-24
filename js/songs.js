// The set list: three songs written for this game, plus your own files, kept in this browser and, if you like, saved as files of your own.
export const SONGS=[{id:'last-orders',title:'Last Orders',key:'A blues',bpm:116,feel:'Shuffle'},{id:'long-way-home',title:'Long Way Home',key:'E minor',bpm:138,feel:'Driving rock'},{id:'lighthouse',title:'Lighthouse',key:'D major',bpm:76,feel:'Slow burner'}];
import {shrink,plain,zip,unzip} from './keep.js';
let db;const open=()=>db??=new Promise((r,j)=>{const q=indexedDB.open('stage-songs',1);q.onupgradeneeded=()=>{q.result.createObjectStore('meta',{keyPath:'id'});q.result.createObjectStore('stems')};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(st,m,f)=>{const d=await open();return new Promise((r,j)=>{const t=d.transaction(st,m);const q=f(t);t.oncomplete=()=>r(q?.result);t.onerror=t.onabort=()=>j(t.error)})};
const mem=new Map();
export async function mine(){let a=[];try{a=await tx(['meta'],'readonly',t=>t.objectStore('meta').getAll())}catch{}for(const m of mem.values())if(!a.some(x=>x.id==m.meta.id))a.push(m.meta);return a.sort((x,y)=>x.at-y.at)}
// ask the browser not to clear the songs when it is short of room
export const hold=()=>navigator.storage?.persist?.().catch(()=>{});
export async function save(meta,stems){try{await tx(['meta','stems'],'readwrite',t=>{t.objectStore('meta').put(meta);t.objectStore('stems').put(stems,meta.id)});mem.delete(meta.id);return true}catch{mem.set(meta.id,{meta,stems});return false}}
export async function update(meta){if(mem.has(meta.id)){mem.get(meta.id).meta=meta;return}try{await tx(['meta'],'readwrite',t=>t.objectStore('meta').put(meta))}catch{}}
export async function remove(id){mem.delete(id);try{await tx(['meta','stems'],'readwrite',t=>{t.objectStore('meta').delete(id);t.objectStore('stems').delete(id)})}catch{}}
const parts=async id=>{const q=mem.get(id)?.stems||await tx(['stems'],'readonly',t=>t.objectStore('stems').get(id));if(!q)throw new Error('That song is no longer saved in this browser. Add it again.');return q};
// ---------- a processed song as one file, to load again without processing ----------
const KIND='headliner-song',PART=['drums','bass','vocals','guitar','keys','mix','other'];
export async function toFile(s,on){let q=await parts(s.id);if(!s.packed){const t=await shrink(q,on);if(t)q=t;else{q=Object.fromEntries(Object.entries(q).map(([k,a])=>[k,plain(a)]))}}const{id,at,mine,packed,...m}=s;
 return{name:(s.title.replace(/[^\p{L}\p{N} ,'&()-]+/gu,'').trim().slice(0,60)||'Song')+' (Headliner).zip',data:zip([['song.json',new TextEncoder().encode(JSON.stringify({kind:KIND,version:1,...m}))],...Object.entries(q).map(([k,b])=>[k+(b[0]==82?'.wav':'.ogg'),b])])}}
export const isSaved=f=>/\.zip$/i.test(f.name||'')||/zip/.test(f.type||'');
// The file may have come from anyone, so only known fields of the right kind are taken from it.
export async function fromFile(f,ctx){const F=await unzip(await f.arrayBuffer()).catch(()=>null),bad=()=>{throw new Error('That zip isn\u2019t a song saved from Headliner.')};if(!F?.['song.json'])bad();let j;try{j=JSON.parse(new TextDecoder().decode(F['song.json']))}catch{bad()}if(j.kind!=KIND||!Array.isArray(j.beats)||j.beats.length<8)bad();
 const n=(v,d=0)=>Number.isFinite(+v)?+v:d,w=(v,l)=>String(v??'').slice(0,l),st={};for(const k of PART){const b=F[k+'.ogg']||F[k+'.wav'];if(b)st[k]=b}if(!Object.keys(st).length)bad();
 const len=(await ctx.decodeAudioData(Object.values(st)[0].slice().buffer).catch(()=>{throw new Error('The sound in that file could not be read.')})).duration;
 const m={id:'my-'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),mine:1,packed:1,at:Date.now(),title:w(j.title,70)||'Song',split:!!j.split,keys:!!j.keys,key:w(j.key,20),bpm:Math.round(n(j.bpm,120)),dur:Math.min(n(j.dur,len),len+1),start:n(j.start),end:n(j.end,len),beats:j.beats.map(v=>n(v,-1)).filter((v,i,a)=>v>=0&&(!i||v>a[i-1])),
  secs:(Array.isArray(j.secs)?j.secs:[]).map(s=>({t:n(s.t),name:w(s.name,16).replace(/[^a-z ]/gi,''),e:Math.max(0,Math.min(1,n(s.e,.5)))})),hits:(Array.isArray(j.hits)?j.hits:[]).filter(Array.isArray).map(h=>[n(h[0]),w(h[1],2),n(h[2],.7)])};
 if(m.beats.length<8)bad();if(!m.secs.length)m.secs=[{t:m.start,name:'verse',e:.6}];const same=(await mine()).find(s=>s.title==m.title&&Math.abs(s.dur-m.dur)<.1&&s.split==m.split);if(same)m.id=same.id;const kept=await save(m,st);return{meta:m,kept}}
export async function load(s,ctx){
 if(!s.mine){const J=await(await fetch(`songs/${s.id}.json`)).json(),st={};await Promise.all(['drums','bass','keys','vocals','guitar'].map(async k=>{const r=await fetch(`songs/${s.id}_${k}.mp3`);if(!r.ok)throw new Error('That song could not be loaded.');st[k]=await ctx.decodeAudioData(await r.arrayBuffer())}));return{meta:{...J,builtin:1},stems:st}}
 const q=await parts(s.id);const st={};
 if(s.packed){await Promise.all(Object.keys(q).map(async k=>{st[k]=await ctx.decodeAudioData(q[k].slice().buffer)}))}
 else for(const k in q){const a=q[k],n=a.length/2,b=ctx.createBuffer(2,n,44100);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=a[i*2+c]/32768}st[k]=b}
 // songs split before the guitar had a part of its own: guitar, keys and strings are one part there, and only ever a guide
 if(st.other){st.guitar=st.other;delete st.other}
 return{meta:structuredClone(s),stems:st}}
// How often people bounce: on every beat, or every second beat when the song is too fast for that (or was counted at double speed).
export function bounceDiv(song,choice='auto'){if(choice!='auto')return +choice;const b=song.beats,d=b.slice(1).map((x,i)=>x-b[i]).sort((x,y)=>x-y),bpm=60/(d[d.length>>1]||.5);return bpm>=126?2:1}
// the parts of a saved song added back together
function whole(P,ctx){if(P.length==1)return P[0];const b=ctx.createBuffer(2,P[0].length,P[0].sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(const p of P){const q=p.getChannelData(c);for(let i=0;i<d.length;i++)d[i]+=q[i]}}return b}
// src is a file, or a song already saved here (one with its guitar still in, or one that lost its keys along with the guitar)
export function importSong(src,split,ctx,on){return new Promise(async(ok,no)=>{let W;try{on({k:'open'});const old=src.mine?src:null,b=old?whole(Object.values((await load(old,ctx)).stems),ctx):await ctx.decodeAudioData(await src.arrayBuffer()).catch(()=>{throw new Error('That file could not be read as audio. Try an MP3, WAV, M4A or FLAC.')});
  if(b.duration>900)throw new Error('That file is over 15 minutes. Try a single song.');if(b.duration<15)throw new Error('That file is under 15 seconds. Pick a full song.');
  const o=new OfflineAudioContext(2,Math.ceil(b.duration*44100),44100),s=o.createBufferSource();s.buffer=b;s.connect(o.destination);s.start();const r=await o.startRendering();const L=r.getChannelData(0).slice(),Rr=r.getChannelData(1).slice();
  W=new Worker('split/worker.js',{type:'module'});on.stop=()=>{W.terminate();no(new Error('stopped'))};W.onerror=e=>no(new Error(e.message||'The guitar remover could not start in this browser.'));
  W.onmessage=async e=>{const m=e.data;if(m.k=='fail'){W.terminate();no(new Error(m.m))}else if(m.k=='done'){W.terminate();const meta={id:old?.id||'my-'+Date.now().toString(36),mine:1,split,keys:split,title:old?.title||(src.name||'Song').replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').slice(0,70),at:old?.at||Date.now(),key:'',...m.meta};on({k:'pack',p:0});let st=m.stems;try{const t=await shrink(st,p=>on({k:'pack',p}));if(t){st=t;meta.packed=1}}catch(x){console.warn(x)}const kept=await save(meta,st);ok({meta,kept})}else on(m)};
  W.postMessage({L,R:Rr,split},[L.buffer,Rr.buffer])}catch(x){W?.terminate();no(x)}})}
