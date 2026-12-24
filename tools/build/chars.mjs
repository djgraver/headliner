// Slims the Rocketbox characters and moves (work/glb and work/anim, converted from FBX to GLB first) into assets/people.
import fs from 'fs';import {MeshoptSimplifier as S} from 'meshoptimizer';import {root,work} from '../page.mjs';
await S.ready;
const G=work+'/glb/',A=work+'/anim/',O=root+'/assets/people/';
const T={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},C={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
function load(f){const b=fs.readFileSync(f),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),bo=20+n+8;
 g.acc=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],k=T[a.type],c=C[a.componentType],bs=c.BYTES_PER_ELEMENT,st=v.byteStride||k*bs,o=new c(a.count*k),off=bo+(v.byteOffset||0)+(a.byteOffset||0);
  const dv=new DataView(b.buffer,b.byteOffset);const get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
  for(let j=0;j<a.count;j++)for(let q=0;q<k;q++)o[j*k+q]=dv[get](off+j*st+q*bs,true);return o};return g}
const short=n=>n.replace('Bip01 ','').replace('Bip01','Root').replace(/ /g,'');
const isCore=n=>/^(Root|Pelvis|Spine\d?|Neck|Head|MJaw|[LR](Clavicle|UpperArm|Forearm|Hand|Finger\d+|Thigh|Calf|Foot|Toe0))$/.test(n);
const band=['Female_Party_02','Male_Adult_09','Male_Adult_04','Male_Adult_20'];
const man={chars:{},clips:{}};
for(const f of fs.readdirSync(G)){const id=f.slice(0,-4),g=load(G+f),sk=g.skins[0],isBand=band.includes(id);
 const parent={};g.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parent[c]=i));
 const jn=sk.joints.map(j=>short(g.nodes[j].name)),ibm=g.acc(sk.inverseBindMatrices);
 // kept bones in hierarchy order
 let keep=[];(function w(i){const n=short(g.nodes[i].name);if(i==1||sk.joints.includes(i)&&(isBand||isCore(n)))keep.push(i);(g.nodes[i].children||[]).forEach(w)})(1);
 const map=sk.joints.map(j=>{while(!keep.includes(j))j=parent[j];return keep.indexOf(j)});
 const bones=keep.map(i=>{const n=g.nodes[i];return{n:short(n.name),p:keep.indexOf(parent[i]),t:n.translation.map(x=>+x.toFixed(5)),r:n.rotation.map(x=>+x.toFixed(6))}});
 const ib=keep.map(i=>i==1?[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]:Array.from(ibm.subarray(sk.joints.indexOf(i)*16,sk.joints.indexOf(i)*16+16)).map(x=>+x.toFixed(6)));
 const pos=[],nor=[],uv=[],ji=[],we=[],idx=[],groups=[];let vb=0;
 const pr=g.meshes[0].primitives;
 for(const p of pr){const P=g.acc(p.attributes.POSITION),N=g.acc(p.attributes.NORMAL),U=g.acc(p.attributes.TEXCOORD_0),J=g.acc(p.attributes.JOINTS_0),W=g.acc(p.attributes.WEIGHTS_0),I=g.acc(p.indices);
  const mn=g.materials[p.material].name;groups.push({m:/body/.test(mn)?'body':/head/.test(mn)?'head':/opac/.test(mn)?'opacity':mn,s:idx.length,c:I.length,vb,vc:P.length/3});
  for(const x of P)pos.push(x);for(const x of N)nor.push(Math.round(Math.max(-1,Math.min(1,x))*127));for(const x of U)uv.push(x);
  for(const j of J)ji.push(map[j]);
  for(let i=0;i<W.length;i+=4){let s=W[i]+W[i+1]+W[i+2]+W[i+3]||1,q=[0,1,2,3].map(k=>Math.round(W[i+k]/s*255));q[q.indexOf(Math.max(...q))]+=255-q.reduce((a,b)=>a+b);we.push(...q)}
  for(const i of I)idx.push(i+vb);vb+=P.length/3}
 // LOD1
 const pf=new Float32Array(pos),l1=[],g1=[];
 if(!isBand)for(const k of groups){const sub=new Uint32Array(idx.slice(k.s,k.s+k.c));const target=Math.floor(k.c*(k.m=='body'?.22:k.m=='head'?.3:.5)/3)*3,at=new Float32Array(vb*5);for(let i=0;i<vb;i++){at[i*5]=uv[i*2];at[i*5+1]=uv[i*2+1];at[i*5+2]=nor[i*3]/127;at[i*5+3]=nor[i*3+1]/127;at[i*5+4]=nor[i*3+2]/127}
  let[r]=S.simplifyWithAttributes(sub,pf,3,at,5,k.m=='head'?[3,3,.3,.3,.3]:[1,1,.2,.2,.2],null,target,.08,[]);g1.push({m:k.m,s:l1.length,c:r.length});for(const i of r)l1.push(i)}
 const mm=[0,1,2].map(a=>{let lo=1e9,hi=-1e9;for(let i=a;i<pos.length;i+=3){lo=Math.min(lo,pos[i]);hi=Math.max(hi,pos[i])}return[lo,hi]});
 const al=b=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]),B=x=>al(Buffer.from(x.buffer));
 const parts={pos:B(pf),nor:B(new Int8Array(nor)),uv:B(new Float32Array(uv)),ji:B(new Uint8Array(ji)),we:B(new Uint8Array(we)),i0:B(new Uint16Array(idx)),i1:B(new Uint16Array(l1))};
 const off={};let o=0;for(const k in parts){off[k]=o;o+=parts[k].length}
 fs.writeFileSync(O+id+'.bin',Buffer.concat(Object.values(parts)));
 man.chars[id]={nv:vb,off,n0:idx.length,n1:l1.length,g0:groups.map(({m,s,c})=>({m,s,c})),g1,bones,ib,box:mm,bytes:o};
 console.log(id,vb,'tris',idx.length/3,l1.length/3,'bones',bones.length,groups.map(x=>x.m).join(),mm.map(x=>x.map(y=>y.toFixed(2))).join(' '),o)}
// clips
for(const f of fs.readdirSync(A)){const id=f.slice(0,-4),g=load(A+f),an=g.animations[0];const core=man.chars.Male_Adult_01.bones.map(b=>b.n);
 const ch={};for(const c of an.channels){const n=short(g.nodes[c.target.node].name);if(core.includes(n)){const s=an.samplers[c.sampler];(ch[n]??={})[c.target.path]=[g.acc(s.input),g.acc(s.output)]}}
 let dur=0;for(const n in ch)for(const p in ch[n])dur=Math.max(dur,ch[n][p][0].at(-1));
 const fps=15,use=Math.min(dur,12),nf=Math.floor(use*fps);const out=new Int16Array(nf*(core.length*4+3));let o=0;
 const nd=n=>g.nodes.find(x=>short(x.name)==n);
 const samp=(c,t,k,d)=>{if(!c)return d;const[I,V]=c;let i=0;while(i<I.length-1&&I[i+1]<t)i++;const j=Math.min(i+1,I.length-1),u=I[j]>I[i]?Math.max(0,Math.min(1,(t-I[i])/(I[j]-I[i]))):0;const a=V.slice(i*k,i*k+k),b=V.slice(j*k,j*k+k);let s=1;if(k==4&&a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0)s=-1;const r=Array.from(a,(x,q)=>x*(1-u)+s*b[q]*u);if(k==4){const l=Math.hypot(...r);return r.map(x=>x/l)}return r};
 for(let q=0;q<nf;q++){const t=q/fps;const p=samp(ch.Root?.translation,t,3,nd('Root').translation);for(const x of p)out[o++]=Math.round(x*10000);
  for(const n of core){const r=samp(ch[n]?.rotation,t,4,nd(n)?.rotation||[0,0,0,1]);for(const x of r)out[o++]=Math.round(x*32767)}}
 fs.writeFileSync(O+'clip_'+id+'.bin',Buffer.from(out.buffer));man.clips[id]={nf,fps,dur:+dur.toFixed(2)};console.log(id,dur.toFixed(1),nf,out.byteLength,Object.keys(ch).length)}
man.core=man.chars.Male_Adult_01.bones.map(b=>b.n);
fs.writeFileSync(O+'people.json',JSON.stringify(man));
