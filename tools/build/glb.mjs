// Reads GLB files made from the Rocketbox FBX files.
import fs from 'fs';
const T={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},C={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
export function load(f){const b=fs.readFileSync(f),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),bo=20+n+8;
 g.acc=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],k=T[a.type],c=C[a.componentType],bs=c.BYTES_PER_ELEMENT,st=v.byteStride||k*bs,o=new c(a.count*k),off=bo+(v.byteOffset||0)+(a.byteOffset||0);
  const dv=new DataView(b.buffer,b.byteOffset);const get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
  for(let j=0;j<a.count;j++)for(let q=0;q<k;q++)o[j*k+q]=dv[get](off+j*st+q*bs,true);return o};return g}
export const short=n=>n.replace('Bip01 ','').replace('Bip01','Root').replace(/ /g,'');
// value of an animation channel at a time; k is 3 for places and 4 for turns
export const samp=(c,t,k,d)=>{if(!c)return d;const[I,V]=c;let i=0;while(i<I.length-1&&I[i+1]<t)i++;const j=Math.min(i+1,I.length-1),u=I[j]>I[i]?Math.max(0,Math.min(1,(t-I[i])/(I[j]-I[i]))):0;const a=V.slice(i*k,i*k+k),b=V.slice(j*k,j*k+k);let s=1;if(k==4&&a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0)s=-1;const r=Array.from(a,(x,q)=>x*(1-u)+s*b[q]*u);if(k==4){const l=Math.hypot(...r);return r.map(x=>x/l)}return r};
