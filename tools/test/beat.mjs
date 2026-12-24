// Beat finder at other speeds: is the bounce steady, in time, and at a rate people can move to? Needs ffmpeg.
// usage: node beat.mjs last-orders|long-way-home|lighthouse 0.8 1 1.2
import {analyse} from '../../split/analyse.js';import {bounceDiv} from '../../js/songs.js';import {execFileSync as x} from 'child_process';import fs from 'fs';import {root} from '../page.mjs';
const [,,s,...sp]=process.argv;const J=JSON.parse(fs.readFileSync(`${root}/songs/${s}.json`));
for(const q of sp.map(Number)){const rd=k=>{const b=x('ffmpeg',['-v','error',...k.flatMap(n=>['-i',`${root}/songs/${s}_${n}.mp3`]),'-filter_complex',`amix=${k.length}:normalize=0,atempo=${q}`,'-ac','1','-ar','44100','-f','f32le','-'],{maxBuffer:1e9});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
 const d=rd(['drums']),m=rd(['drums','bass','keys','vocals']),r=analyse([d,d],null,null,[m,m]),div=bounceDiv(r),bs=r.beats.filter((_,i)=>i%div==0),T=J.beats.map(b=>b/q);
 const e=bs.filter(b=>b>4&&b<J.end/q-4).map(b=>Math.min(...T.map(t=>Math.abs(t-b)))).sort((a,b)=>a-b),gap=bs.slice(5,-5).map((b,i,a)=>i?b-a[i-1]:0).slice(1),mean=gap.reduce((a,b)=>a+b)/gap.length;
 console.log(s,'true',Math.round(J.bpm*q),'found',r.bpm,'bounce every',div,'=',Math.round(60/mean),'per min | off by ms: median',Math.round(e[e.length>>1]*1000),'95%',Math.round(e[Math.floor(e.length*.95)]*1000),'| gap wobble ms',Math.round(1000*Math.max(...gap.map(g=>Math.abs(g-mean)))))}
