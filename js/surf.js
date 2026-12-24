// Crowd surfing: someone gets hoisted up, is passed over people's heads to the front, and is set down in the pit.
import * as T from '../lib/three.module.js';
import {Rig,MOVE_IDS} from './people.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,cl=T.MathUtils.clamp,R=(a,b)=>a+Math.random()*(b-a),sm=x=>{x=cl(x,0,1);return x*x*(3-2*x)};
const LOOP=48,LIFT=40,UPHIGH=2.12;
// Two strips of poses: riding on people's hands (a loop), and going from standing to lying down.
function strip(id,seed){const r=new Rig(id),f=id[0]=='F'?'f':'m',nb=r.list.length,W=nb*3,d=new Uint16Array(W*(LOOP+LIFT)*4),h=T.DataUtils.toHalfFloat,m=new T.Matrix4(),A=new T.Matrix4(),B=new T.Matrix4(),side=V(1,0,0),L=V;
 const pose=(u,q)=>{const P=u*2*PI;r.reset();r.root.position.set(0,0,0);r.clip(f+'_idle_neutral_01',.4);r.update();
  // legs kick, back arches, arms wave: all of it fades in as they go up
  r.turn('Spine',side,-.16*q);r.turn('Neck',side,.3*q);r.turn('Head',side,.22*q);r.update();
  r.reach('L',0,L(.14+.1*q,.1+q*(.16+.16*Math.sin(P*2)),.02+q*(.2+.2*Math.sin(P*2))),L(.15,.1,1));r.reach('R',0,L(-.14-.1*q,.1+q*(.16-.16*Math.sin(P*2+.6)),.02+q*(.2-.2*Math.sin(P*2+.6))),L(-.15,.1,1));
  r.reach('L',1,L(.36+.2*q+.1*Math.sin(P)*q,1.05+.62*q+.1*Math.cos(P)*q,.14+.3*q),L(1,-.5,-.4));r.reach('R',1,L(-.36-.16*q+.12*Math.sin(P*2+1)*q,1.05+.72*q,.14+(.34+.1*Math.cos(P*2))*q),L(-1,-.5,-.4));r.curl('L',.3);r.curl('R',seed%2?.3:[.2,.2,1.4,1.3]);r.jaw(.3*q);r.update();
  const a=-PI/2*.96*sm(q),y=1+(UPHIGH-1)*sm(q*1.25);A.makeTranslation(0,y,0).multiply(B.makeRotationX(a)).multiply(m.makeTranslation(0,-1,0));return A};
 for(let i=0;i<LOOP+LIFT;i++){const M=i<LOOP?pose(i/LOOP,1):pose(0,(i-LOOP)/(LIFT-1));let o=i*W*4;for(let b=0;b<nb;b++){m.multiplyMatrices(r.list[b].matrixWorld,r.inv[b]).premultiply(M);const e=m.elements;for(let c=0;c<3;c++){d[o++]=h(e[c]);d[o++]=h(e[4+c]);d[o++]=h(e[8+c]);d[o++]=h(e[12+c])}}}
 const t=new T.DataTexture(d,W,LOOP+LIFT,T.RGBAFormat,T.HalfFloatType);t.needsUpdate=true;return t}
export class Surfer{
 constructor(crowd,scene){this.crowd=crowd;this.scene=scene;this.made={};this.on=false;this.pos=V();this.held=new Set();this.wait=R(45,95)}
 make(i){return this.made[i]??=(()=>{const c=this.crowd.ch[i],pose=strip(c.id,i),mv=Array.from({length:MOVE_IDS.length},(_,k)=>new T.Vector4(k?LOOP:0,k?LIFT:LOOP,1e9,0)),M=c.M[0].map(s=>new T.ShaderMaterial({vertexShader:s.vertexShader,fragmentShader:s.fragmentShader,defines:{...s.defines},side:s.side,uniforms:{...s.uniforms,uPose:{value:pose},uMv:{value:mv}}}));
  const p={x:0,y:0,z:0,r:0,mv:0,ph:0,tint:[.62,.6,.55],s:1},g=this.crowd.inst(c.G[0],[p]),o=new T.Mesh(g,M);o.frustumCulled=false;return{o,g}})()}
 // counts playing time; about every five minutes someone goes up
 tick(dt,playing,E,v){if(this.on||!playing)return false;this.wait-=dt;if(this.wait>0||E<.42)return false;this.wait=R(240,295);this.start(v);return true}
 start(v,o={}){this.stop();const i=o.who??Math.floor(Math.random()*this.crowd.ch.length);this.m=this.make(i);this.scene.add(this.m.o);const f=v.front;this.v=v;this.t=0;this.on=true;this.x0=o.x??R(-9,8);this.z0=f-R(15,20);this.x1=cl(this.x0+R(-5,5),-9,9);this.z1=f-3.3;this.go=(this.z1-this.z0)/.72;this.seed=R(0,9);this.near=null;this.dir=this.x1>0?1:-1}
 stop(){if(this.m)this.scene.remove(this.m.o);this.on=false;for(const p of this.held)p.busy=0;this.held.clear()}
 step(dt,people,wall){if(!this.on)return;const v=this.v,g=this.m.g.attributes,F=-v.h,t=this.t+=dt,UP=2.4,G=this.go,DN=2.6,OFF=6.5;let x,z,y=0,ph,mv=1,r;
  if(t<UP){const u=t/UP;x=this.x0;z=this.z0;ph=sm(u);r=Math.atan2(-x*.2,-z)}
  else if(t<UP+G){const u=(t-UP)/G,w=cl(u+.02*Math.sin(u*31+this.seed)+.012*Math.sin(u*67),0,1)*sm(u*12)*1;const k=u<.08?w:cl(u+.018*Math.sin(u*31+this.seed),0,1);x=this.x0+(this.x1-this.x0)*sm(k)+Math.sin(u*9+this.seed)*.5*Math.sin(PI*u);z=this.z0+(this.z1-this.z0)*k;y=.05*Math.sin(t*3.1)+.035*Math.sin(t*5.3+1);mv=0;ph=((t-UP)/3.6)%1;r=Math.sin(t*.7+this.seed)*.32*Math.sin(PI*cl(u,0,1))}
  else if(t<UP+G+DN){const u=(t-UP-G)/DN;x=this.x1;z=this.z1+1.55*sm(u*1.2);y=.12*Math.sin(PI*u);ph=1-sm((u-.15)*1.2);r=0}
  else if(t<UP+G+DN+OFF){const s=t-UP-G-DN;x=this.x1+this.dir*Math.max(0,s-.6)*2.1;z=this.z1+1.55;y=.03*Math.abs(Math.sin(s*7));ph=0;r=this.dir*PI/2*sm(s*1.6)}else{this.stop();return}
  // hand over from the loop to the set-down without a jump
  if(mv==0&&t>UP+G-.6){const u=(t-UP-G+.6)/.6;ph=ph*(1-u);if(ph<.02)ph=0}
  this.pos.set(x,F+UPHIGH*(mv?ph:1),z);g.iPos.array.set([x,F+y,z,r]);g.iPos.needsUpdate=true;g.iAnim.array.set([mv,mv,-9,mv?Math.min(ph,1)*(LIFT-1.01)/LIFT:Math.min(ph,.999)]);g.iAnim.needsUpdate=true;
  // the people underneath put their hands up
  if((this.lk=(this.lk||0)-dt)<0){this.lk=.16;this.near??=people.filter(p=>!p.crew&&p.z>this.z0-3&&Math.abs(p.x)<16);const up=t<UP+G+.4;for(const p of this.near){const a=p.x-x,b=p.z-z,on=up&&Math.abs(a)<.95&&b>-1.25&&b<1.7;if(on&&!this.held.has(p)){this.held.add(p);p.busy=1;this.crowd.set(p,'high',wall)}else if(!on&&this.held.has(p)){this.held.delete(p);p.busy=0;this.crowd.set(p,Math.random()<.5?'cheer':'nod',wall)}}}}
}
