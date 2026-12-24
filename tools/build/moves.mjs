// Adds extra moves (work/moves, converted from FBX to GLB first) to assets/people without touching the characters.
// A walk is cut to exactly one pair of steps, so it can be played in time with how far someone has gone. Run pack.mjs afterwards.
import fs from 'fs';import {root,work} from '../page.mjs';import {load,short,samp} from './glb.mjs';
const A=work+'/moves/',O=root+'/assets/people/',man=JSON.parse(fs.readFileSync(O+'people.json')),core=man.core;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
for(const f of fs.readdirSync(A).filter(f=>f.endsWith('.glb'))){const id=f.slice(0,-4),g=load(A+f),ch={};
 for(const c of g.animations[0].channels){const n=short(g.nodes[c.target.node].name);if(core.includes(n)){const s=g.animations[0].samplers[c.sampler];(ch[n]??={})[c.target.path]=[g.acc(s.input),g.acc(s.output)]}}
 let dur=0;for(const n in ch)for(const p in ch[n])dur=Math.max(dur,ch[n][p][0].at(-1));
 const walk=/walk/.test(id),fps=walk?30:15,nd=n=>g.nodes.find(x=>short(x.name)==n);
 const pose=t=>({p:Array.from(samp(ch.Root?.translation,t,3,nd('Root').translation)),q:core.map(n=>samp(ch[n]?.rotation,t,4,nd(n)?.rotation||[0,0,0,1]))});
 let F=[],info={fps,dur:+dur.toFixed(2)};
 if(walk){const all=[];for(let t=0;t<=dur+1e-6;t+=1/fps)all.push(pose(t));
  const legs=['LThigh','LCalf','RThigh','RCalf','LUpperArm','RUpperArm'].map(n=>core.indexOf(n)),cost=(i,j)=>{let e=0;for(const d of[0,1])for(const k of legs)e+=1-Math.abs(dot(all[i+d].q[k],all[j+d].q[k]));return e};
  let best=[9];for(let L=Math.round(.8*fps);L<=1.5*fps;L++)for(let s=0;s+L+1<all.length;s++){const e=cost(s,s+L);if(e<best[0])best=[e,s,L]}
  const[e,s,L]=best,a=all[s],b=all[s+L],step=[b.p[0]-a.p[0],b.p[2]-a.p[2]];
  // take out the forward travel, and spread what is left of the seam over the whole cycle
  for(let i=0;i<L;i++){const u=i/L,P=all[s+i],p=[P.p[0]-a.p[0]-step[0]*u,P.p[1]-(b.p[1]-a.p[1])*u,P.p[2]-a.p[2]-step[1]*u];
   const q=P.q.map((v,k)=>{const x=a.q[k],y=b.q[k],sg=Math.sign(dot(x,y))||1;const r=v.map((w,m)=>w+(x[m]-sg*y[m])*u*(Math.sign(dot(v,x))||1));const l=Math.hypot(...r);return r.map(w=>w/l)});F.push({p,q})}
  const mx=F.reduce((x,f)=>x+f.p[0],0)/L,mz=F.reduce((x,f)=>x+f.p[2],0)/L;for(const f of F){f.p[0]-=mx;f.p[2]-=mz}
  info={...info,cycle:1,stride:+Math.hypot(...step).toFixed(3)};console.log(id,'seam',e.toFixed(4),'frames',L,'stride',info.stride,'m, heading',step.map(x=>x.toFixed(2)).join())}
 else{const n=Math.floor(Math.min(dur,12)*fps);for(let i=0;i<n;i++)F.push(pose(i/fps))}
 const out=new Int16Array(F.length*(core.length*4+3));let o=0;for(const f of F){for(const x of f.p)out[o++]=Math.round(x*10000);for(const r of f.q)for(const x of r)out[o++]=Math.round(x*32767)}
 fs.writeFileSync(O+'clip_'+id+'.bin',Buffer.from(out.buffer));man.clips[id]={nf:F.length,...info};console.log(id,dur.toFixed(1)+' s',F.length,out.byteLength)}
fs.writeFileSync(O+'people.json',JSON.stringify(man));
