// The set list: three songs written for this game, plus your own files (kept in this browser only).
export const SONGS=[{id:'last-orders',title:'Last Orders',key:'A blues',bpm:116,feel:'Shuffle'},{id:'long-way-home',title:'Long Way Home',key:'E minor',bpm:138,feel:'Driving rock'},{id:'lighthouse',title:'Lighthouse',key:'D major',bpm:76,feel:'Slow burner'}];
let db;const open=()=>db??=new Promise((r,j)=>{const q=indexedDB.open('stage-songs',1);q.onupgradeneeded=()=>{q.result.createObjectStore('meta',{keyPath:'id'});q.result.createObjectStore('stems')};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(st,m,f)=>{const d=await open();return new Promise((r,j)=>{const t=d.transaction(st,m);const q=f(t);t.oncomplete=()=>r(q?.result);t.onerror=t.onabort=()=>j(t.error)})};
const mem=new Map();
export async function mine(){let a=[];try{a=await tx(['meta'],'readonly',t=>t.objectStore('meta').getAll())}catch{}for(const m of mem.values())if(!a.some(x=>x.id==m.meta.id))a.push(m.meta);return a.sort((x,y)=>y.at-x.at)}
export async function save(meta,stems){try{await tx(['meta','stems'],'readwrite',t=>{t.objectStore('meta').put(meta);t.objectStore('stems').put(stems,meta.id)});mem.delete(meta.id);return true}catch{mem.clear();mem.set(meta.id,{meta,stems});return false}}
export async function update(meta){if(mem.has(meta.id)){mem.get(meta.id).meta=meta;return}try{await tx(['meta'],'readwrite',t=>t.objectStore('meta').put(meta))}catch{}}
export async function remove(id){mem.delete(id);try{await tx(['meta','stems'],'readwrite',t=>{t.objectStore('meta').delete(id);t.objectStore('stems').delete(id)})}catch{}}
export async function load(s,ctx){
 if(!s.mine){const J=await(await fetch(`songs/${s.id}.json`)).json(),st={};await Promise.all(['drums','bass','keys','vocals','guitar'].map(async k=>{const r=await fetch(`songs/${s.id}_${k}.mp3`);if(!r.ok)throw new Error('That song could not be loaded.');st[k]=await ctx.decodeAudioData(await r.arrayBuffer())}));return{meta:{...J,builtin:1},stems:st}}
 const q=mem.get(s.id)?.stems||await tx(['stems'],'readonly',t=>t.objectStore('stems').get(s.id));if(!q)throw new Error('That song is no longer saved in this browser. Add it again.');const st={};
 for(const k in q){const a=q[k],n=a.length/2,b=ctx.createBuffer(2,n,44100);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=a[i*2+c]/32768}st[k]=b}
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
  W.onmessage=async e=>{const m=e.data;if(m.k=='fail'){W.terminate();no(new Error(m.m))}else if(m.k=='done'){W.terminate();const meta={id:old?.id||'my-'+Date.now().toString(36),mine:1,split,keys:split,title:old?.title||src.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').slice(0,70),at:old?.at||Date.now(),key:'',...m.meta};const kept=await save(meta,m.stems);ok({meta,kept})}else on(m)};
  W.postMessage({L,R:Rr,split},[L.buffer,Rr.buffer])}catch(x){W?.terminate();no(x)}})}
