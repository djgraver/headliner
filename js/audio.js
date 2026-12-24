import {bytes,loadPack} from './pack.js';
let sounds;
// Song playback, room sound and the crowd's voice.
const R=(a,b)=>a+Math.random()*(b-a);
export class Sound{
 constructor(){this.buf={};this.lv={drums:1,bass:1,vocals:1,keys:1,guitar:0,crowd:.7,room:1};this.src=[];this.beds=[];this.t0=0;this.running=false}
 init(){if(this.ctx)return;const C=this.ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});this.out=C.createDynamicsCompressor();this.out.threshold.value=-9;this.out.ratio.value=5;this.out.attack.value=.004;this.out.release.value=.18;this.out.connect(C.destination);
  this.band=C.createGain();this.band.gain.value=.95;this.band.connect(this.out);this.crowd=C.createGain();this.crowd.gain.value=this.lv.crowd;this.crowd.connect(this.out);
  this.rev=C.createConvolver();this.rs=C.createGain();this.rl=C.createBiquadFilter();this.rl.type='lowpass';this.band.connect(this.rl);this.rl.connect(this.rev);this.rev.connect(this.rs);this.rs.connect(this.out);this.cs=C.createGain();this.cs.connect(this.rev);
  this.g={};for(const k of['drums','bass','vocals','keys','guitar']){const g=this.g[k]=C.createGain();g.gain.value=this.lv[k];g.connect(this.band)}}
 async get(n){return this.buf[n]??=(sounds??=loadPack('sounds')).then(()=>this.ctx.decodeAudioData(bytes(`audio/${n}.mp3`))).catch(()=>null)}
 async venue(v){this.v=v;const C=this.ctx,s=v.sz,[t,w,f]={s:[.45,.05,6500],p:[.85,.09,5200],m:[1.7,.14,4200],a:[2.9,.2,3200],b:[1.5,.13,5200]}[s];const n=Math.floor(C.sampleRate*t*1.1),b=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const x=i/C.sampleRate;l+=((Math.random()*2-1)-l)*(.75-.45*i/n);d[i]=l*Math.exp(-6.9*x/t)}
   // the slap off the back wall
   if(t>1.5){const e=Math.floor(C.sampleRate*{m:.1,a:.17,b:.31}[s]);for(let i=0;i<900;i++)d[e+i+c*60]+=(Math.random()*2-1)*.5*Math.exp(-i/260)}}
  this.rev.buffer=b;this.rs.gain.value=w*this.lv.room;this.wet=w;this.rl.frequency.value=f;for(const x of this.beds)x.kill();this.beds=[];
  const names=['mur','cheer','app','clap'].map(k=>k+'_'+s).concat('mab'.includes(s)?['hey_'+s]:[]);await Promise.all(names.map(k=>this.get(k)));if(this.v!=v)return;
  this.mur=this.bed('mur_'+s,.5);this.app=this.bed('app_'+s,0)}
 bed(n,g){const C=this.ctx,G=C.createGain();G.gain.value=0;G.gain.setTargetAtTime(g,C.currentTime,.8);G.connect(this.crowd);let dead=false,next=C.currentTime+.05,timer;const go=async()=>{const b=await this.get(n);if(!b||dead)return;const step=()=>{if(dead)return;while(next<C.currentTime+3){const s=C.createBufferSource(),e=C.createGain();s.buffer=b;const X=2.2,d=b.duration;e.gain.setValueAtTime(0,next);e.gain.linearRampToValueAtTime(1,next+X);e.gain.setValueAtTime(1,next+d-X);e.gain.linearRampToValueAtTime(0,next+d);s.connect(e);e.connect(G);s.start(next,first?R(0,d*.4):0);first=0;next+=d-X}};let first=0;step();timer=setInterval(step,800)};go();
  return{set:(v,t=.6)=>G.gain.setTargetAtTime(v,C.currentTime,t),kill:()=>{dead=true;clearInterval(timer);G.gain.setTargetAtTime(0,C.currentTime,.3);setTimeout(()=>G.disconnect(),1500)}}}
 async hit(n,g=1,when=0,o={}){if(!this.ctx||this.ctx.state!='running')return;const b=await this.get(n);if(!b)return;const C=this.ctx,s=C.createBufferSource(),G=C.createGain(),p=C.createStereoPanner();s.buffer=b;s.playbackRate.value=o.rate||1;G.gain.value=g;p.pan.value=o.pan||0;let x=s;if(o.lp){const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;s.connect(f);x=f}x.connect(G);G.connect(p);p.connect(this.crowd);if(o.wet){const w=C.createGain();w.gain.value=o.wet;p.connect(w);w.connect(this.cs)}s.start(Math.max(C.currentTime,when));return s}
 cheer(g=1){return this.hit('cheer_'+this.v.sz,g,0,{rate:R(.94,1.06)})}
 // the singer talking to the crowd, through the band's speakers; resolves to how long it lasts
 async say(i){if(!this.ctx||this.ctx.state!='running')return 0;const b=await this.get('say_'+String(i).padStart(2,'0'));if(!b)return 0;const C=this.ctx,s=C.createBufferSource(),g=C.createGain();s.buffer=b;g.gain.value=.62*Math.max(.35,this.lv.vocals);s.connect(g);g.connect(this.out);g.connect(this.rl);s.start();const d=b.getChannelData(0),h=Math.floor(b.sampleRate/40),e=[];for(let k=0;k+h<d.length;k+=h){let m=0;for(let j=0;j<h;j+=4)m+=d[k+j]**2;e.push(Math.min(1,Math.sqrt(m*4/h)*3.4))}this.sayAt={t:C.currentTime,e};return b.duration}
 // how wide her mouth is open while she talks
 talk(){const s=this.sayAt;return s?s.e[Math.floor((this.ctx.currentTime-s.t)*40)]||0:0}
 // one person, somewhere out there, kept well under the music
 shout(i){const s=this.v.sz;return this.hit('shout_'+String(i??Math.floor(R(0,60))).padStart(2,'0'),{s:.24,p:.19,m:.13,a:.085,b:.06}[s]*R(.6,1.1),0,{pan:R(-.85,.85),lp:{s:9000,p:7500,m:6000,a:5000,b:4400}[s],wet:{s:.3,p:.6,m:1.2,a:2,b:2.6}[s],rate:R(.95,1.06)})}
 clap(t,g){return this.hit('clap_'+this.v.sz,g,t-.075+R(0,.012),{rate:R(.96,1.04)})}
 hey(t,g){return this.hit('hey_'+this.v.sz,g,t-.1,{rate:R(.98,1.03)})}
 click(t){const C=this.ctx,o=C.createOscillator(),g=C.createGain();o.type='triangle';o.frequency.setValueAtTime(2300,t);o.frequency.exponentialRampToValueAtTime(1500,t+.03);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(g);g.connect(this.g.drums);o.start(t);o.stop(t+.1);this.src.push(o)}
 // stems: {name: AudioBuffer}
 load(stems){this.stop();this.stems=stems;this.env={};const F=40;for(const k in stems){const b=stems[k],a=b.getChannelData(0),h=Math.floor(b.sampleRate/F),n=Math.floor(a.length/h),e=new Float32Array(n);let m=1e-4;for(let i=0;i<n;i++){let s=0;for(let j=0;j<h;j+=3)s+=a[i*h+j]**2;e[i]=Math.sqrt(s*3/h)}const so=[...e].sort((x,y)=>x-y);m=Math.max(1e-3,so[Math.floor(n*.97)]);for(let i=0;i<n;i++)e[i]=Math.min(1.2,e[i]/m);this.env[k]=e}}
 at(k,t){const e=this.env?.[k];return e?e[Math.floor(t*40)]||0:0}
 play(off,lead=0){const C=this.ctx;this.halt();this.t0=C.currentTime+.08-off;for(const k in this.stems){const s=C.createBufferSource();s.buffer=this.stems[k];s.connect(this.g[k=='other'?'keys':k=='mix'?'drums':k]);if(off<0)s.start(this.t0);else s.start(C.currentTime+.08,off);this.src.push(s)}this.running=true;this.band.gain.cancelScheduledValues(0);this.band.gain.setValueAtTime(.95,C.currentTime)}
 halt(){for(const s of this.src)try{s.stop();s.disconnect()}catch{}this.src=[];this.running=false}
 stop(){this.halt()}
 // leave a song early without a click
 fade(){const t=this.ctx.currentTime,g=this.band.gain;g.setTargetAtTime(0,t,.22);const S=this.src;setTimeout(()=>{if(this.src==S)this.halt();g.cancelScheduledValues(0);g.setValueAtTime(.95,this.ctx.currentTime)},1100)}
 free(){this.halt();this.stems=null}
 now(){return this.ctx.currentTime-this.t0}
 heard(){return this.now()-Math.min(.35,(this.ctx.outputLatency||this.ctx.baseLatency||0))}
 level(k,v){this.lv[k]=v;if(!this.ctx)return;const t=this.ctx.currentTime;if(k=='crowd')this.crowd.gain.setTargetAtTime(v,t,.05);else if(k=='room')this.rs.gain.setTargetAtTime(this.wet*v,t,.05);else this.g[k].gain.setTargetAtTime(v,t,.05)}
}
