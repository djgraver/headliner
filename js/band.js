// The band: three bandmates who play what is actually in the song, plus your own body and guitar.
import * as T from '../lib/three.module.js';
import {Rig,bandMember,loadClips,stride} from './people.js';
import * as G from './gear.js';
import {wear} from './grit.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,cl=T.MathUtils.clamp,sm=x=>{x=cl(x,0,1);return x*x*(3-2*x)};
const up=(a,t)=>{let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m].t<=t)l=m+1;else h=m}return l};
const wrap=a=>a-2*PI*Math.round(a/(2*PI)),ease=(dt,k)=>1-Math.exp(-dt*k);
const HORNS=[.04,1.75,1.8,.05];
class Mate{
 constructor(rig,x,z,yaw){this.rig=rig;rig.root.position.set(x,0,z);this.home=V(x,0,z);this.yaw0=yaw;this.yaw=yaw;rig.root.rotation.y=yaw;this.look=null;this.lk=0;this.lookYaw=0;this.lookP=0;this.smile=0;this.seed=x*7.3+z*3.1;this.path=[];this.v=0;this.ph=0;this.back=false;this.rest=yaw;this.pace=1.05;this.hop=0;this.bang=0}
 w(x,y,z){return this.rig.root.localToWorld(V(x,y,z))}
 d(x,y,z){return V(x,y,z).applyQuaternion(this.rig.root.quaternion)}
 turnTo(yaw,dt,k=2.2){this.yaw+=wrap(yaw-this.yaw)*ease(dt,k);this.rig.root.rotation.y=this.yaw}
 // put someone on their mark, standing still
 place(x,y,z){this.home.set(x,y,z);this.rig.root.position.copy(this.home);this.path=[];this.v=0;this.ww=0;this.rest=this.yaw=this.yaw0;this.hop=0;this.foot=0;this.step=0}
 // walk along some points on the floor, then face `yaw`
 go(pts,yaw=this.yaw0,pace=1.05){this.path=pts.map(p=>[p[0],p[1]]);this.rest=yaw;this.pace=pace;const p=this.rig.root.position,q=this.path.at(-1),dx=q[0]-p.x,dz=q[1]-p.z;
  // a short way back from the front is walked backwards, so the crowd never gets a turned back for long
  this.back=Math.hypot(dx,dz)<2.4&&Math.cos(Math.atan2(dx,dz)-yaw)<-.25}
 get moving(){return this.path.length>0}
 // moves along the path and turns the body; returns how much of the pose should be walking
 walk(dt,face=0){const p=this.rig.root.position;let left=0,x=p.x,z=p.z;for(const q of this.path){left+=Math.hypot(q[0]-x,q[1]-z);x=q[0];z=q[1]}
  const want=left<.02?0:Math.min(this.pace,.22+left*1.5);this.v+=cl(want-this.v,-3.4*dt,2.1*dt);let go=this.v*dt,trav=null;
  while(this.path.length&&go>0){const q=this.path[0],dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz);if(d>.05)trav=Math.atan2(dx,dz);const m=Math.min(d,go);if(d>1e-4){p.x+=dx/d*m;p.z+=dz/d*m}go-=m;if(d-m<.015)this.path.shift();else break}
  if(!this.path.length)this.v=0;let yaw=this.rest+face;if(trav!=null&&left>.3){const t=trav+(this.back?PI:0);yaw=t+cl(wrap(this.rest-t),-.55,.55)}
  this.turnTo(yaw,dt,left>.3?4.2:2.6);this.ph+=this.v*dt/this.stride*(this.back?-1:1);this.ww=(this.ww||0)+((this.v>.05?sm(this.v/.5):0)-(this.ww||0))*ease(dt,9);return this.ww}
 // bend the knees and spread the feet, without the feet sliding
 crouch(y,sx,wide=0){const r=this.rig,L=r.pos('LFoot',V()),R=r.pos('RFoot',V()),f=this.d(0,0,1);L.add(this.d(.15*wide,0,.05*wide));R.add(this.d(-.15*wide,0,-.06*wide));const o=r.b.Root;o.position.x+=sx;o.position.y-=y+.035*wide*wide;o.updateMatrixWorld(true);r.reach('L',0,L,this.d(.25*wide,0,1));r.reach('R',0,R,this.d(-.25*wide,0,1))}
 // jumping on the beat while `hop` beats are left
 jumpY(beat,dt,P){if(this.hop<=0||!P)return 0;if(this.lb!=null)this.hop-=Math.max(0,Math.min(.5,beat-this.lb));this.lb=beat;const x=beat-Math.floor(beat);return Math.max(0,Math.sin(x*PI))*.19*Math.min(1,this.hop+.3)}
 // look at a world point with the neck and head, on top of the playing pose
 face(p,dt,max=1.25){const r=this.rig;let yaw=0,pit=0;if(p){const h=r.pos('Head',V());const l=r.root.worldToLocal(p.clone()),o=r.root.worldToLocal(h);l.sub(o);yaw=cl(Math.atan2(l.x,l.z),-max,max);pit=cl(-Math.atan2(l.y,Math.hypot(l.x,l.z)),-.5,.6)}
  const k=1-Math.exp(-dt*5);this.lookYaw+=(yaw-this.lookYaw)*k;this.lookP+=(pit-this.lookP)*k;const Y=V(0,1,0),X=this.d(1,0,0);
  r.turn('Spine2',Y,this.lookYaw*.22);r.turn('Neck',Y,this.lookYaw*.34);r.turn('Head',Y,this.lookYaw*.44);X.applyAxisAngle(Y,this.lookYaw);r.turn('Neck',X,this.lookP*.4);r.turn('Head',X,this.lookP*.5)}
 nod(a,beat,ph=0){const x=a*(.5+.5*Math.cos((beat-ph)*2*PI)),X=this.d(1,0,0);this.rig.turn('Spine1',X,x*.22);this.rig.turn('Neck',X,x*.42);this.rig.turn('Head',X,x*.5)}
 mood(t,dt,target){this.smile+=(target-this.smile)*(1-Math.exp(-dt*3));const b=this.rig.b;for(const s of['L','R']){const c=b[s+'MouthCorner'];if(c){c.position.copy(c.rp);c.position.x+=this.smile*.007;c.position.z+=(s=='L'?1:-1)*this.smile*.0045;const k=b[s+'Cheek'];k.position.copy(k.rp);k.position.x+=this.smile*.004}}
  const bl=((t+this.seed*3)%3.7)<.13?1:0;for(const s of['L','R']){const e=b[s+'EyeBlinkTop'];if(e){e.position.copy(e.rp);e.position.x-=bl*.0105}}}
}
const hand=(m,g,p,x,y,pole)=>[g.localToWorld(V(...p)),pole,V(...x).transformDirection(g.matrixWorld),V(...y).transformDirection(g.matrixWorld)];
class Strings extends Mate{ // bass player, and the body you see when you look down
 constructor(rig,x,z,yaw,o){super(rig,x,z,yaw);this.o=o;this.g=G.guitar(o);this.g.position.set(o.bass?-.05:-.03,o.y,.215);rig.root.add(this.g);this.base=this.g.position.clone();
  this.fret=.5;this.st=G.strap(o.bass?[[-.27,1.02,.2],[-.2,1.12,-.07],[-.08,1.3,-.135],[.06,1.47,-.09],[.105,1.52,.0],[.115,1.43,.1],[.13,1.25,.19]]:[[-.23,1.0,.2],[-.23,1.12,-.06],[-.1,1.3,-.17],[.07,1.5,-.12],[.11,1.535,.0],[.12,1.45,.13],[.14,1.2,.2]],o.strap);rig.root.add(this.st);if(o.me)this.st.visible=false;
  // the lead hangs from the guitar to the floor
  rig.root.add(G.cable([[-.24,o.y-.06,.21],[-.31,o.y-.14,.2],[-.33,.62,.13],[-.3,.2,.1],[-.26,.03,.16],[-.12,.02,.3],[-.18,.02,.42]],.0042,o.me?0x7a1512:0x0c0c0d))}
 update(t,dt,S){const r=this.rig,o=this.o,b=S.beat,e=S.e,P=S.playing,Q=S.brk>=0;r.reset();const f=o.f?'f':'m';
  r.clip(f+'_idle_neutral_01',t*.6+this.seed);const w=o.me?(this.turnTo(this.yaw0+(this.face2||0),dt),0):this.walk(dt,this.face2||0);if(w>.01)r.cycle('m_walk_cool_01',this.ph,w);
  const h=o.me?0:this.jumpY(b,dt,P);r.b.Root.position.y+=h;r.update();const still=1-w;
  this.wide=(this.wide||0)+((this.stance&&!this.moving&&(P||Q)?1:0)-(this.wide||0))*ease(dt,3);
  const sway=Math.sin(b/2*PI)*(.02+.035*e)*P*still,dip=(.5+.5*Math.cos(b*2*PI))*(.018+.045*e)*P*(1-.7*w);
  if(h<.02)this.crouch(dip+.015+(this.hop>0?.05:0),sway,this.wide*still);
  if(!o.me){r.turn('Spine',this.d(0,0,1),-sway*1.6);r.turn('Spine',this.d(1,0,0),.05+.1*e*P+.12*this.bang*P)}
  const pel=r.root.worldToLocal(r.pos('Spine1',V()));this.p0??=pel.clone();
  this.g.position.copy(this.base);this.g.position.x+=(pel.x-this.p0.x)*.9;this.g.position.y+=(pel.y-this.p0.y)*.9;this.g.position.z+=(pel.z-this.p0.z)*.7;
  this.lift=(this.lift||0)+((o.me?0:this.stance&&P&&e>.7?.16:0)-(this.lift||0))*ease(dt,2);
  this.g.rotation.set(-.12,-.1,o.tilt+this.lift+Math.sin(b/4*PI)*.03*e*P);this.st.position.copy(this.g.position).sub(this.base);r.root.updateMatrixWorld(true);
  if(!o.me)this.nod(P*(.12+.4*e+.6*this.bang),b);if(!o.me)this.face(this.look,dt);this.mood(t,dt,this.look||Q?.9:.15+.35*e);r.update();
  // fretting hand follows the chords, picking hand follows the notes
  this.fret+=((S.fret??.5)-this.fret)*(1-Math.exp(-dt*14));const nut=this.g.userData.nut,sc=this.g.userData.scale,x=nut-sc*(.05+.32*this.fret),wob=Math.sin(b*2*PI)*.004*P;
  r.reach('L',1,...hand(this,this.g,[x-.012,-.092+wob,-.002],[.05,.9,.42],[.12,.42,-.9],this.d(.5,-1,-.45)));
  const n=S.pluck||0,k=S.raw??b,q=Math.floor(k*2)%2;r.curl('L',o.bass?[.75-.25*q*P,.7,.7+.2*q*P,.85]:[.72,.78,.8,.9],.25);
  let H,c,th;if(o.bass){H=hand(this,this.g,[.0,.112,.058],[.36,-.92,-.05],[.05,-.1,-1],this.d(-1,-.25,-.6));c=[.55+.5*n*(q?1:.2),.55+.5*n*(q?.2:1),.9,1];th=.15}
  else{const s=Math.sin(k*2*PI*2)*.035*P*(.4+e);H=hand(this,this.g,[-.03-s*.2,.1+s,.075],[.5,-.82,-.18],[.1,-.2,-1],this.d(-1,-.25,-.6));c=[1.1,1.2,1.25,1.3];th=.75}
  // between songs the picking hand goes up: yours in front of your eyes, throwing the horns
  this.up=(this.up||0)+((Q&&(S.horn||0)>0?1:0)-(this.up||0))*ease(dt,this.up>.5?5:6.5);if(this.up>.004){const u=sm(this.up),pump=Math.sin(S.brk*2*PI*1.05);let T1,X,PL,pole;
   if(o.me){const C=S.cam,m=(x,y,z)=>V(x,y,z).transformDirection(C.matrixWorld);T1=C.localToWorld(V(.2+.012*Math.sin(S.brk*1.7),-.135+.035*pump-.25*(1-u),-.5-.03*pump));X=m(-.1+.05*Math.sin(S.brk*2.3),1,-.22-.12*pump);PL=m(.18,.1,-1);pole=this.d(-1,-1,-.1)}
   else{T1=this.w(-.34,1.86+.09*pump,.16);X=this.d(-.12,1,.12);PL=this.d(.1,-.1,1);pole=this.d(-1,-.4,-.3)}
   const[a,p,x1,p1]=H;H=[a.lerp(T1,u),p.lerp(pole,u),x1.lerp(X,u).normalize(),p1.lerp(PL,u).normalize()];c=c.map((v,i)=>v+(HORNS[i]-v)*u);th+=(.95-th)*u}
  r.reach('R',1,...H);r.curl('R',c,th)}
}
// What the singer's free hand does. Places are relative to the body: x to the left, y up, z ahead.
const GEST={out:(b,t)=>[[.52,1.34+Math.sin(b*PI)*.03,.38],[.75,.25,.6],[-.1,.95,.2],.25],high:(b)=>[[.3,1.98+.05*Math.cos(b*2*PI),.12],[.1,1,.1],[0,.1,1],.2],
 pump:(b)=>{const x=.5+.5*Math.cos(b*2*PI);return[[.3,1.93-.24*x,.14+.16*x],[0,1,.1+.3*x],[-.3,0,1],1.4]},point:(b,t)=>{const a=Math.sin(t*.55)*.7;return[[.2+Math.sin(a)*.5,1.55,.12+Math.cos(a)*.5],[Math.sin(a),.12,Math.cos(a)],[-.3,-.9,0],[.05,1.5,1.55,1.6]]},
 you:()=>[[.2,1.36,.6],[-.1,-.08,1],[-.3,-.9,0],[.05,1.5,1.55,1.6]],
 reach:(b,t)=>[[.24+.1*Math.sin(t*1.3),.82,.72],[.1,-.35,.9],[-.35,-.8,-.2],.2],ear:()=>[[.24,1.66,.06],[-.25,.9,.25],[.1,.1,1],.35],horns:(b)=>[[.32,1.96+.05*Math.cos(b*2*PI),.12],[.1,1,.08],[-.1,0,1],HORNS],wave:(b,t)=>[[.38+.12*Math.sin(t*5),1.9,.14],[.25*Math.sin(t*5),1,.05],[0,0,1],.12]};
class Singer extends Mate{
 constructor(rig,x,z,yaw){super(rig,x,z,yaw);this.mic=G.mic();this.up=0;this.arm=0;this.open=0;this.foot=0;this.step=0;this.lean=0;this.out=0;this.act=null;this.gp=V(.3,1.2,.3);this.gx=V(0,0,1);this.gq=V(0,1,0);this.gc=[.3,.3,.3,.3]}
 update(t,dt,S){const r=this.rig,b=S.beat,e=S.e,P=S.playing,Q=S.brk>=0,Y=V(0,1,0);r.reset();r.clip('f_idle_neutral_01',t*.7);const w=this.walk(dt,(this.face2||0)+(this.moving?0:Math.sin(t*.23)*.2)),still=1-w;
  this.foot+=((this.step&&!this.moving?1:0)-this.foot)*ease(dt,this.step?2.6:5);const gr=cl((e-.35)*1.3,0,.55)*P*still*(1-this.foot)*(1-this.lean);if(gr>.02)r.clip('f_dancing_cool',t,gr);
  r.b.Root.position.x*=.4;r.b.Root.position.z*=.4;if(w>.01)r.cycle(this.pace>1.2?'f_walk_self-assured':'f_walk_cool_01',this.ph,w);const h=this.jumpY(b,dt,P);r.b.Root.position.y+=h;r.update();
  if(h<.02)this.crouch((.5+.5*Math.cos(b*2*PI))*(.012+.035*e)*P*(1-.6*w)+(this.hop>0?.05:0)+.1*this.lean,Math.sin(b/2*PI)*.035*P*still,.55*this.lean+(e>.75&&P?.35*still:0));
  if(this.foot>.01){const f=sm(this.foot),q=r.pos('RFoot',V()),g=V(r.root.position.x-.02,this.top,this.wz);q.lerp(g,f);q.y+=.13*Math.sin(f*PI);r.reach('R',0,q,this.d(-.15,.3,1))}
  this.lean+=((this.act=='reach'&&!this.moving?1:0)-this.lean)*ease(dt,2.4);if(this.lean>.01){r.turn('Spine',this.d(1,0,0),.42*this.lean);r.turn('Spine1',this.d(1,0,0),.22*this.lean)}if(this.foot>.01)r.turn('Spine',this.d(1,0,0),.14*this.foot);
  const talk=S.say||0,sing=Math.max(S.voc||0,talk);this.nod(P*(.08+.16*e+.55*this.bang*(1-this.up)),b);
  const want=(S.singing||talk>0)&&this.act!='mic';this.up+=((want?1:0)-this.up)*ease(dt,5);this.open+=(sing*this.up-this.open)*ease(dt,26);
  r.turn('Head',this.d(1,0,0),-.12*this.up*sing);this.face(this.look,dt);this.mood(t,dt,this.look||Q?.9:.25+.3*e);r.jaw(.04+this.open*.36);r.update();
  const lip=r.pos('MUpperLip',V());const yaw=this.lookYaw,rot=v=>v.applyAxisAngle(Y,yaw).applyQuaternion(r.root.quaternion),u=sm(this.up);
  const ax=rot(V(-.12,.55,-.82)).normalize(),tip=lip.clone().add(rot(V(-.005,.012,.03)));const low=this.w(-.06,1.18,.3),g=tip.clone().addScaledVector(ax,-.135).lerp(low,1-u);
  const a2=ax.clone().lerp(this.d(.25,.9,-.1).normalize(),1-u).normalize(),X=rot(V(.62,.3,.72)).normalize(),PL=rot(V(.7,-.1,-.6)).normalize();
  // holding the microphone out so the crowd can sing
  this.out+=((this.act=='mic'&&!this.moving?1:0)-this.out)*ease(dt,3.4);if(this.out>.01){const o=sm(this.out);g.lerp(this.w(-.3,1.5+.02*Math.sin(b*PI),.52),o);a2.lerp(this.d(.05,.62,.78),o).normalize();X.lerp(this.d(.3,-.62,.7),o).normalize();PL.lerp(this.d(1,.05,-.3),o).normalize()}
  this.mic.position.copy(g);this.mic.quaternion.setFromUnitVectors(Y,a2);
  r.reach('R',1,g.clone().addScaledVector(X,-.082).addScaledVector(PL,-.022),this.d(-.8,-1,.05),X,PL);r.curl('R',[1.05,1.1,1.15,1.2],.55);
  // the free hand
  const k=this.act=='mic'?'ear':this.act,D=k&&GEST[k]&&(P||Q)?GEST[k](b,t):null;this.arm+=((D?1:0)-this.arm)*ease(dt,D?3.2:2.4);
  if(D){const j=ease(dt,this.arm<.15?30:7);this.gp.lerp(V(...D[0]),j);this.gx.lerp(V(...D[1]).normalize(),j);this.gq.lerp(V(...D[2]).normalize(),j);this.gc=this.gc.map((v,i)=>v+((Array.isArray(D[3])?D[3][i]:D[3])-v)*j)}
  if(this.arm>.03){const a=sm(this.arm),p=r.root.worldToLocal(r.pos('LHand',V())).lerp(this.gp,a);if(a>.3)r.reach('L',1,this.w(p.x,p.y,p.z),this.d(1,-.6,-.4),this.d(this.gx.x,this.gx.y,this.gx.z),this.d(this.gq.x,this.gq.y,this.gq.z));else r.reach('L',1,this.w(p.x,p.y,p.z),this.d(1,-.6,-.4));r.curl('L',this.gc,k=='horns'?.95:.3)}
 }
}
class Drummer extends Mate{
 constructor(rig,x,y,z,yaw,name,color){super(rig,x,z,yaw);rig.root.position.y=y;this.kit=G.drums(color,name);rig.root.add(this.kit);this.sR=G.stick();this.sL=G.stick();rig.root.add(this.sR,this.sL);this.tl=null;this.sd=0}
 rename(n){this.rig.root.remove(this.kit);this.kit=G.drums(0x7d0f18,n);this.rig.root.add(this.kit)}
 plan(hits){const L=[],R=[],K=[];let last={R:-9,L:-9},tm=0,cr=0,alt=0;
  for(const [t,k,v] of hits){if(k=='k'){K.push({t,v});continue}let p,side='R';if(k=='s'){p='s';side='L'}else if(k=='t'){p=['t1','t1','t2','t3'][tm++%4];side=alt++%2?'L':'R';if(p=='t3')side='R'}else if(k=='c'){p=cr++%2?'c2':'c';side=p=='c'?'L':'R'}else if(k=='x'){R.push({t,p:'x',v});L.push({t,p:'x',v});continue}else p=k;
   if(k!='t')tm=0;const oth=side=='R'?'L':'R';if(t-last[side]<.09){if(t-last[oth]>=.09&&k!='h')side=oth;else continue}last[side]=t;(side=='R'?R:L).push({t,p,v})}
  this.tl={L,R,K}}
 arm(s,t,dt,S){const E=this.tl?.[s]||[],i=up(E,t),n=E[i],p=E[i-1],rest=s=='R'?[-.12,.86,.36]:[.16,.84,.4];const at=h=>!h?V(...rest):h.p=='x'?V(s=='R'?-.03:.05,1.12,.52):V(...G.KIT[h.p]);
  let a=at(p),q=at(n),tip,lift=.05;const gap=n?n.t-(p?.t??-9):9,dur=Math.min(gap,.62);if(n&&t>n.t-dur){const u=(t-(n.t-dur))/dur;tip=a.lerp(q,sm(u*1.35));const am=Math.min(.34,.05+dur*.42)*(.45+.65*n.v);lift=am*(u<.58?Math.sin(u/.58*PI/2):Math.cos((u-.58)/.42*PI/2)**.8);if(dur<gap&&u<.2)lift=Math.max(lift,.05)}
  else{tip=a;const k=t-(p?.t??-9);lift=.05+.05*Math.exp(-k*3)}
  if(n?.p=='x'||p?.p=='x'&&gap<2)lift*=.5;
  const sh=V(s=='R'?-.19:.19,0,.03),dir=V(tip.x-sh.x,0,tip.z-sh.z).normalize();if((n?.p=='x'&&t>n.t-.4)||(p?.p=='x'&&t<p.t+.15))dir.set(s=='R'?.75:-.75,0,.65).normalize();
  const T1=tip.clone();T1.y+=lift+.008;const grip=tip.clone().addScaledVector(dir,-.27);grip.y+=.07+lift*.42;
  const D=T1.sub(grip).normalize(),k=s=='R'?1:-1;
  // a stick twirl when there is time for one
  if(n&&p&&gap>1.2&&S.playing){const q=(t-p.t)/gap;if(q>.22&&q<.72){const a=(q-.22)/.5;grip.y+=.2*Math.sin(a*PI);D.applyAxisAngle(V(.2*k,.1,1).normalize(),sm(a)*4*PI*k)}}
  let X=D.clone();if(n&&p&&gap>1.2)X=T1.set(tip.x,tip.y+lift,tip.z).sub(grip).normalize();X.add(V(k*.28,.05,0)).normalize();const PL=V(k*.35,-1,0),wr=grip.clone().addScaledVector(X,-.075).add(V(-k*.012,.022,0)),pole=V(-k,-.55,-.35);
  // on his feet between songs: sticks in the air, a twirl, one thrown and caught
  const st=s=='R'?this.sR:this.sL,m=sm(this.sd);let free=null;if(m>.002){const q=S.brk<0?9:S.brk,beat=Math.sin(q*2*PI*1.05);const tw=s=='R'&&q>3.3&&q<4.9,th=(q-5.1)/1.05,pt=q>6.6;
   const w2=tw?V(-.5,1.66,.3):pt?V(-k*.3,1.62,.46):V(-k*(.36-.02*beat),1.93+.05*beat,.16),D2=pt?V(-k*.12,.35,.92):V(k*(s=='R'?.42:.5),1,.12),X2=pt?V(-k*.15,.1,1):V(-k*.05,.95,.3),P2=V(k,-.1,.15);D2.normalize();
   if(tw)D2.applyAxisAngle(V(.25,0,1).normalize(),(q-3.3)/1.6*8*PI);if(s=='R'&&th>0&&th<1){free=th;w2.y-=.12*Math.sin(th*PI)}
   wr.lerp(w2,m);X.lerp(X2.normalize(),m).normalize();PL.lerp(P2,m);D.lerp(D2,m).normalize();pole.lerp(V(-k,-.5,-.2),m);grip.lerp(w2.clone().addScaledVector(X2,.075),m)}
  if(free!=null){const H=1.5,a=free*6*PI;st.position.copy(grip);st.position.y+=4*H*free*(1-free);st.quaternion.setFromUnitVectors(V(0,1,0),V(Math.sin(a)*.95,Math.cos(a),.2).normalize())}else{st.position.copy(grip);st.quaternion.setFromUnitVectors(V(0,1,0),D)}
  const r=this.rig;r.reach(s,1,this.w(wr.x,wr.y,wr.z),this.d(pole.x,pole.y,pole.z),this.d(X.x,X.y,X.z),this.d(PL.x,PL.y,PL.z));r.curl(s,free!=null&&free>.08&&free<.93?.35:[1.15,1.3,1.35,1.4],.6)}
 update(t,dt,S){const r=this.rig,e=S.e,P=S.playing,b=S.beat;r.reset();
  // up off the stool between songs, back down in time for the count
  const want=S.brk>.7&&S.brk<S.brkT-1.9?1:0;this.sd=cl(this.sd+(want?dt/.95:-dt/.85),0,1);const st=sm(this.sd);
  r.clip('m_sit_chair_idle_neutral_01',t*.6);r.b.Root.position.x=0;r.b.Root.position.z=0;r.b.Root.position.y=.615;if(st>.001){r.clip('m_idle_neutral_01',t*.6,st);r.b.Root.position.z+=.2*st}r.update();if(st>.01&&st<.99)r.turn('Spine',this.d(1,0,0),.55*Math.sin(st*PI));
  r.turn('Spine',this.d(1,0,0),(.12+.03*Math.cos(b*2*PI)*P)*(1-st));r.turn('Spine1',V(0,1,0),Math.sin(b*PI)*.05*P);this.nod(P*(.12+.3*e),b);this.face(this.look,dt,1.2);this.mood(t,dt,this.look||st>.1?1:.2+.3*e);r.jaw(e>.85&&P?.1:.03+.22*st);r.update();
  const K=this.tl?.K||[],i=up(K,t),n=K[i],p=K[i-1];let f=.03;if(n&&n.t-t<.16)f=.03+.07*Math.sin(cl((n.t-t)/.16,0,1)*PI);if(p&&t-p.t<.08)f=0;
  r.reach('R',0,this.w(-.1,.1+f,.47).lerp(r.pos('RFoot',V()),st),this.d(-.18,.3*(1-st),1));r.reach('L',0,this.w(.36,.1+(.5+.5*Math.cos(b*2*PI))*.02*P,.4).lerp(r.pos('LFoot',V()),st),this.d(.3,.3*(1-st),1));
  this.arm('R',t,dt,S);this.arm('L',t,dt,S);
  for(const k in this.kit.userData.cym){const m=this.kit.userData.cym[k];let h=null;for(const s of['L','R']){const E=this.tl?.[s]||[],j=up(E,t);for(let q=j-1;q>Math.max(-1,j-6);q--)if(E[q].p==k){if(!h||E[q].t>h.t)h=E[q];break}}const q=h?t-h.t:9,A=(k=='h'?.02:.17)*Math.exp(-q*1.7)*(h?.v||0);m.rotation.set(Math.cos(q*15)*A,0,Math.sin(q*15)*A*.4)}
 }
}
export async function makeBand(scene,name){
 await loadClips(['m_idle_neutral_01','f_idle_neutral_01','f_dancing_cool','m_sit_chair_idle_neutral_01','f_walk_cool_01','f_walk_self-assured','m_walk_cool_01']);
 const [s,b,d,me]=await Promise.all(['Female_Party_02','Male_Adult_09','Male_Adult_04','Male_Adult_20'].map(i=>bandMember(i)));
 const B={singer:new Singer(s,0,-.5,PI),bass:new Strings(b,-1.6,.2,PI,{bass:true,color:0x1d2b22,y:1.05,tilt:.42,strap:0x20140d}),drums:new Drummer(d,0,.3,2.2,PI,name,0x7d0f18),me:new Strings(me,1.6,.3,PI,{me:true,color:0x9c1218,y:1.07,tilt:.38,strap:0x15110f})};
 B.singer.stride=stride('f_walk_cool_01');B.bass.stride=stride('m_walk_cool_01');
 for(const m of[B.bass,B.drums,B.me])m.rig.root.traverse(o=>{for(const q of[].concat(o.material||[]))if(q.isMeshStandardMaterial&&!q.transparent)wear(q,.6)});
 const head=me.b.Head;head.scale.setScalar(.001);me.root.traverse(o=>{if(o.isMesh)o.castShadow=true});
 for(const k in B)scene.add(B[k].rig.root);scene.add(B.singer.mic);return B}

// ---------- who goes where ----------
// Sends the singer and the bass player round the stage: the front edge, the wedges, over to you, over to the drums.
export class Moves{
 constructor(band){this.b=band}
 venue(v,riser){this.v=v;const f=v.front,p=v.px,pub=v.id=='pub',big=v.cap>4000,ang=(x,z,a,b)=>Math.atan2(a-x,b-z),dz=v.dz;const S=this.b.singer,B=this.b.bass;S.wz=f+.36;S.top=.425;
  const sm=(x,z,o={})=>({x,z,yaw:PI,...o}),me=pub?[.38,-.5]:[p-.95,-.2],by=pub?[-.62,.05]:[-p+.8,.12],dr=pub?[-.42,.28]:[.5,dz-1.6];
  this.S={home:sm(0,-.35),foot:sm(0,f+.96,{step:1}),left:sm(-p*.5,f+(pub?.6:.42)),right:sm(p*.5,f+(pub?.6:.42)),you:sm(...me,{yaw:ang(...me,p,.35)}),bass:sm(...by,{yaw:ang(...by,-p-.1,.25)}),drums:sm(...dr,{yaw:ang(...dr,0,dz)}),...(big?{farL:sm(-p-2,f+.6),farR:sm(p+2,f+.6)}:v.id=='hall'?{farL:sm(-p-1.4,f+.55),farR:sm(p+1.5,f+.55)}:{})};
  const hb=sm(-p-.1,.25),bd=pub?[-1,.8]:[-1.25,dz-1.15];
  this.B={home:hb,front:pub?sm(-1.62,-.2):sm(-p-1.05,f+.5),drums:sm(...bd,{yaw:ang(...bd,0,dz)}),mid:pub?sm(-1.25,.1,{yaw:PI-.5}):sm(-p+1,-.1,{yaw:PI-.55}),...(big?{wide:sm(-p-2.4,-.3)}:{})};
  this.lane=f+1.72;this.cs='home';this.cb='home';this.nS=this.nB=0;this.sec=-9;this.brk=0;S.act=null;S.step=0;S.bang=B.bang=0;B.stance=0}
 // the way there, round the microphone stands and pedals when it is far
 way(from,to){const L=this.lane,far=Math.abs(to.x-from.x)>this.v.px*.75;return far?[[from.x+(to.x-from.x)*.18,L],[from.x+(to.x-from.x)*.85,L],[to.x,to.z]]:[[to.x,to.z]]}
 send(who,k,pace){const m=this.b[who],to=(who=='singer'?this.S:this.B)[k];if(!to)return;const p=m.rig.root.position;m.go(this.way(p,to),to.yaw,pace);m.step=to.step||0;if(who=='singer')this.cs=k;else this.cb=k}
 pick(o,not){let n=0,k=not;const L=Object.entries(o).filter(([a,w])=>w>0&&a!=not);for(const[,w]of L)n+=w;let q=Math.random()*n;for(const[a,w]of L)if((q-=w)<=0){k=a;break}return k}
 step(dt,S){if(!this.v)return;const s=this.b.singer,B=this.b.bass,P=S.playing,e=S.e,big=this.v.cap>1000,quick=big?1.35:1.05;
  if(S.brk>=0){ // between songs
   if(!this.brk){this.brk=1;this.send('singer',Math.random()<.6?'foot':'right',quick);this.send('bass','front',1.15);s.act='horns';B.stance=1;s.bang=B.bang=0;s.hop=B.hop=0}
   const q=S.brk;s.act=S.say?'out':q<3?'horns':q<6?'wave':'pump';if(q>S.brkT-2.6&&this.brk==1){this.brk=2;this.send('singer','home',1.1);this.send('bass','home',1.1);B.stance=0;s.act=null}return}
  if(this.brk){this.brk=0;this.nS=S.beat+4;this.nB=S.beat+6}
  if(!P){s.act=null;s.bang=B.bang=0;return}
  const sec=S.sec,b=S.beat,name=S.name||'',up=sec!=this.sec&&e>.7&&(this.le??0)<e-.15;let nu=sec!=this.sec;if(nu){this.le=e;this.sec=sec;if(up){if(Math.random()<.75)s.hop=4;if(Math.random()<.65)B.hop=4+4*(Math.random()<.4)}}
  if(nu||b>=this.nS||b<this.nS-40){this.nS=b+(e>.7?6+Math.random()*6:9+Math.random()*9);const hot=e>.7,solo=name=='solo';
   const w=solo?{you:6,bass:2,drums:2,foot:1}:hot?{foot:4,left:3,right:3,farL:2.4,farR:2.4,you:1.2,home:.6}:{home:2.6,left:2,right:2,foot:1.8,bass:.9,you:.9,drums:S.singing?0:.8,farL:.5,farR:.5};
   if(Math.random()<.8||nu)this.send('singer',this.pick(w,this.cs),quick*(hot?1.12:.9))}
  if(nu||b>=(this.nB||0)||b<this.nB-60){this.nB=b+10+Math.random()*14;const hot=e>.7;const w=name=='solo'?{mid:4,drums:2,home:1}:hot?{front:4,wide:1.5,mid:1.5,home:1}:{home:3,drums:2,front:1,mid:1.2};let k=this.pick(w,this.cb);if((k=='mid'||k=='drums')&&this.cs=='bass')k='home';this.send('bass',k,big?1.15:.95);B.stance=hot||Math.random()<.4?1:0}
  // hands and heads change every phrase or so
  const ph=Math.floor(b/4);if(ph!=this.ph){this.ph=ph;const r=Math.random(),edge=['left','right','farL','farR','foot'].includes(this.cs);
   if(name=='solo'&&this.cs=='you')s.act=r<.6?'you':r<.8?'horns':null;else if(!S.singing)s.act=e>.75?(r<.3?'pump':r<.45?'horns':r<.62&&edge&&!s.step?'reach':r<.75?'mic':null):r<.2?'wave':r<.35?'out':null;
   else s.act=e>.7?(r<.3?'high':r<.5?'point':r<.7?'pump':r<.82?'out':null):e>.4?(r<.35?'out':r<.55?'point':null):r<.25?'out':null;
   s.bang=!S.singing&&e>.72&&Math.random()<.6?1:0;B.bang=e>.72&&Math.random()<.55?1:0;if(e>.86&&Math.random()<.12)B.hop=4}
 }}
