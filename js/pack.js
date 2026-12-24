// Pictures, people and sounds travel in a few big bundles, so the game opens with a handful of requests.
// A bundle is: 4-byte index length, JSON index {path:[offset,length]}, then the files back to back.
const files=new Map(),urls=new Map(),T={jpg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg'};
export async function loadPack(name,on){const r=await fetch(`packs/${name}.bin`);if(!r.ok)throw new Error('Part of the game could not be loaded. Check your connection and reload.');const P=[];let n=0;const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;P.push(value);n+=value.length;on?.(n)}
 const b=new Uint8Array(n);let o=0;for(const p of P){b.set(p,o);o+=p.length}const l=new DataView(b.buffer).getUint32(0,true),ix=JSON.parse(new TextDecoder().decode(b.subarray(4,4+l)));for(const k in ix)files.set(k,b.slice(4+l+ix[k][0],4+l+ix[k][0]+ix[k][1]))}
export const bytes=k=>{const f=files.get(k);if(!f)throw new Error('Missing '+k);return f.buffer.slice(0)};
export const url=k=>{if(!urls.has(k))urls.set(k,URL.createObjectURL(new Blob([files.get(k)],{type:T[k.split('.').pop()]})));return urls.get(k)};
