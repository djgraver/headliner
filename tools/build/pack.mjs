// Bundles assets/ into packs/people.bin and packs/sounds.bin, which is what the game loads. Run it after changing anything in assets/.
// A bundle is: 4-byte index length, JSON index {path:[offset,length]}, then the files back to back.
import fs from 'fs';import {root} from '../page.mjs';
const list=d=>fs.readdirSync(`${root}/assets/${d}`).sort().map(f=>`${d}/${f}`);
for(const [name,dirs] of [['people',['people','tex']],['sounds',['audio']]]){
 const index={},files=[];let at=0;for(const f of dirs.flatMap(list)){const b=fs.readFileSync(`${root}/assets/${f}`);index[f]=[at,b.length];at+=b.length;files.push(b)}
 const j=Buffer.from(JSON.stringify(index)),n=Buffer.alloc(4);n.writeUInt32LE(j.length);fs.writeFileSync(`${root}/packs/${name}.bin`,Buffer.concat([n,j,...files]));console.log(name,files.length,'files',at,'bytes')}
