// Runs on your own device: splits a song into drums, bass, vocals, guitar and "keys" (piano, strings and everything else),
// then listens to the drums to find the beat, the hits and the shape of the song. Nothing is uploaded.
import * as ort from './ort.js';import {separateTracks} from './apply.js';import {analyse} from './analyse.js';
const say=(m,t)=>postMessage(m,t||[]);
async function model(){const parts=[];let got=0;const total=58276732;for(let i=0;i<3;i++){const r=await fetch(new URL(`six_${i}.bin`,import.meta.url));if(!r.ok)throw new Error('The guitar remover could not be loaded.');const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;say({k:'load',p:Math.min(1,got/total)})}}
 const b=new Uint8Array(got);let o=0;for(const p of parts){b.set(p,o);o+=p.length}return b}
onmessage=async e=>{const{L,R,split}=e.data;try{let st;
 if(split){const bytes=await model();ort.env.wasm.wasmPaths={mjs:new URL('ortwasm.js',import.meta.url).href,wasm:new URL('ortwasm.wasm',import.meta.url).href};let gpu=false;try{gpu=!!(navigator.gpu&&await navigator.gpu.requestAdapter())}catch{}
  say({k:'engine',gpu});const mk=p=>ort.InferenceSession.create(bytes,{executionProviders:p});let s;try{s=await mk(gpu?['webgpu','wasm']:['wasm'])}catch(x){if(!gpu)throw x;gpu=false;say({k:'engine',gpu});s=await mk(['wasm'])}
  const once=async(mix,mag)=>{const r=await s.run({mix:new ort.Tensor('float32',mix.data,mix.shape),mag:new ort.Tensor('float32',mag.data,mag.shape)});if(!(Math.abs(r.x.data.reduce((a,v,i)=>i%997?a:a+v,0))<1e12))throw new Error('The graphics chip gave a wrong answer.');return{outX:{data:r.x.data,shape:r.x.dims},outXt:{data:r.xt.data,shape:r.xt.dims}}};
  // if the graphics chip can't run it after all, carry on without it
  const M={sources:['drums','bass','vocals','guitar','keys'],samplerate:44100,segment:7.8,validLength:()=>343980,async forward(mix,mag){try{return await once(mix,mag)}catch(x){if(!gpu)throw x;gpu=false;say({k:'engine',gpu});try{await s.release()}catch{}s=await mk(['wasm']);return once(mix,mag)}}};
  // the network expects a level-matched mix
  let v=0;for(let i=0;i<L.length;i++){const m=(L[i]+R[i])/2;v+=m*m}const sd=Math.sqrt(v/L.length)||1;for(let i=0;i<L.length;i++){L[i]/=sd;R[i]/=sd}
  const t0=performance.now();const o=await separateTracks(M,{channelData:[L,R],sampleRate:44100},(a,n)=>say({k:'split',p:a/n,left:a?(performance.now()-t0)/a*(n-a)/1000:null}),.2);
  st={};for(const k in o){st[k]=o[k].channelData;for(const c of st[k])for(let i=0;i<c.length;i++)c[i]*=sd}await s.release?.()}
 else st={mix:[L,R]};
 say({k:'listen'});const meta=analyse(st.drums||st.mix,st.bass,st.vocals,st.mix||[L,R],!!split);
 const out={},tr=[];for(const k in st){const[a,b]=st[k],q=new Int16Array(a.length*2);for(let i=0;i<a.length;i++){q[i*2]=Math.max(-1,Math.min(1,a[i]))*32767;q[i*2+1]=Math.max(-1,Math.min(1,b[i]))*32767}out[k]=q;tr.push(q.buffer);delete st[k]}
 say({k:'done',stems:out,meta},tr)}catch(x){say({k:'fail',m:String(x&&x.message||x)})}};
