// The band: three bandmates who play what is actually in the song, plus your own body and guitar.
import * as T from '../lib/three.module.js';
import {Rig,bandMember,loadClips} from './people.js';
import * as G from './gear.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,cl=T.MathUtils.clamp,sm=x=>{x=cl(x,0,1);return x*x*(3-2*x)};
const up=(a,t)=>{let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m].t<=t)l=m+1;else h=m}return l};
const FWD=V(0,0,1),SIDE=V(1,0,0);
class Mate{
 constructor(rig,x,z,yaw){this.rig=rig;rig.root.position.set(x,0,z);this.home=V(x,0,z);this.yaw0=yaw;this.yaw=yaw;rig.root.rotation.y=yaw;this.look=null;this.lk=0;this.lookYaw=0;this.lookP=0;this.smile=0;this.seed=x*7.3+z*3.1;this.bl=1}
 w(x,y,z){return this.rig.root.localToWorld(V(x,y,z))}
 d(x,y,z){return V(x,y,z).applyQuaternion(this.rig.root.quaternion)}
 turnTo(yaw,dt){this.yaw+=(yaw-this.yaw)*(1-Math.exp(-dt*2.2));this.rig.root.rotation.y=this.yaw}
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
 update(t,dt,S){const r=this.rig,o=this.o,b=S.beat,e=S.e,P=S.playing;r.reset();
  r.clip(o.f?'f_idle_neutral_01':'m_idle_neutral_01',t*.6+this.seed);
  this.turnTo(this.yaw0+(this.face2||0),dt);r.update();
  const sway=Math.sin(b/2*PI)*(.02+.035*e)*P,dip=(.5+.5*Math.cos(b*2*PI))*(.018+.045*e)*P;
  r.dip(dip+.015,sway,this.d(0,0,1));if(!o.me)r.turn('Spine',this.d(0,0,1),-sway*1.6);if(!o.me)r.turn('Spine',this.d(1,0,0),.05+.1*e*P);
  const pel=r.root.worldToLocal(r.pos('Spine1',V()));this.p0??=pel.clone();
  this.g.position.copy(this.base);this.g.position.x+=(pel.x-this.p0.x)*.9;this.g.position.y+=(pel.y-this.p0.y)*.9;this.g.position.z+=(pel.z-this.p0.z)*.7;
  this.g.rotation.set(-.12,-.1,o.tilt+Math.sin(b/4*PI)*.03*e*P);this.st.position.copy(this.g.position).sub(this.base);r.root.updateMatrixWorld(true);
  if(!o.me)this.nod(P*(.12+.4*e),b);if(!o.me)this.face(this.look,dt);this.mood(t,dt,this.look?.9:.15+.35*e);r.update();
  // fretting hand follows the chords, picking hand follows the notes
  this.fret+=((S.fret??.5)-this.fret)*(1-Math.exp(-dt*14));const nut=this.g.userData.nut,sc=this.g.userData.scale,x=nut-sc*(.05+.32*this.fret),wob=Math.sin(b*2*PI)*.004*P;
  r.reach('L',1,...hand(this,this.g,[x-.012,-.092+wob,-.002],[.05,.9,.42],[.12,.42,-.9],this.d(.5,-1,-.45)));
  const n=S.pluck||0,w=S.raw??b,q=Math.floor(w*2)%2;r.curl('L',o.bass?[.75-.25*q*P,.7,.7+.2*q*P,.85]:[.72,.78,.8,.9],.25);
  if(o.bass){r.reach('R',1,...hand(this,this.g,[.0,.112,.058],[.36,-.92,-.05],[.05,-.1,-1],this.d(-1,-.25,-.6)));r.curl('R',[.55+.5*n*(q?1:.2),.55+.5*n*(q?.2:1),.9,1],.15)}
  else{const s=Math.sin(w*2*PI*2)*.035*P*(.4+e);r.reach('R',1,...hand(this,this.g,[-.03-s*.2,.1+s,.075],[.5,-.82,-.18],[.1,-.2,-1],this.d(-1,-.25,-.6)));r.curl('R',[1.1,1.2,1.25,1.3],.75)}
 }
}
class Singer extends Mate{
 constructor(rig,x,z,yaw){super(rig,x,z,yaw);this.mic=G.mic();rig.root.parent;this.up=0;this.arm=0;this.open=0}
 update(t,dt,S){const r=this.rig,b=S.beat,e=S.e,P=S.playing,Y=V(0,1,0);r.reset();r.clip('f_idle_neutral_01',t*.7);const gr=cl((e-.35)*1.3,0,.5)*P;if(gr>.02)r.clip('f_dancing_cool',t,gr);
  r.b.Root.position.x*=.4;r.b.Root.position.z*=.4;this.turnTo(this.yaw0+(this.face2||0)+Math.sin(t*.23)*.22,dt);r.update();
  r.dip((.5+.5*Math.cos(b*2*PI))*(.012+.035*e)*P,Math.sin(b/2*PI)*.035*P,this.d(0,0,1));this.nod(P*(.08+.16*e),b);const sing=S.voc||0;
  this.up+=((S.singing?1:0)-this.up)*(1-Math.exp(-dt*5));this.open+=(sing-this.open)*(1-Math.exp(-dt*26));
  r.turn('Head',this.d(1,0,0),-.12*this.up*sing);this.face(this.look,dt);this.mood(t,dt,this.look?.9:.25+.3*e);r.jaw(.04+this.open*.36);r.update();
  const lip=r.pos('MUpperLip',V()),h=new T.Quaternion();r.b.Head.matrixWorld.decompose(V(),h,V());const L=r.root.worldToLocal(lip.clone());
  const yaw=this.lookYaw,rot=v=>v.applyAxisAngle(Y,yaw).applyQuaternion(r.root.quaternion);
  const ax=rot(V(-.12,.55,-.82)).normalize(),tip=lip.clone().add(rot(V(-.005,.012,.03)));const low=this.w(-.06,1.18,.3),g=tip.clone().addScaledVector(ax,-.135).lerp(low,1-sm(this.up));
  const a2=ax.clone().lerp(this.d(.25,.9,-.1).normalize(),1-sm(this.up)).normalize();
  this.mic.position.copy(g);this.mic.quaternion.setFromUnitVectors(Y,a2);
  const X=rot(V(.62,.3,.72)).normalize(),PL=rot(V(.7,-.1,-.6)).normalize();r.reach('R',1,g.clone().addScaledVector(X,-.082).addScaledVector(PL,-.022),this.d(-.8,-1,.05),X,PL);r.curl('R',[1.05,1.1,1.15,1.2],.55);
  // free hand: down by the side, out to the crowd on the big lines, up in the air at the peak
  const want=P*(e>.9&&S.phrase%4<2?2:(S.singing&&e>.4&&S.phrase%2==0)?1:0);this.arm+=(want-this.arm)*(1-Math.exp(-dt*3));
  if(this.arm>.03){const a=this.arm,cur=r.root.worldToLocal(r.pos('LHand',V())),mid=V(.52,1.32+Math.sin(b*PI)*.03,.38),hi=V(.3,1.98+.05*Math.cos(b*2*PI),.12),p=a<1?cur.lerp(mid,sm(a)):mid.lerp(hi,sm(a-1));
   const fx=V(.75,.25,.6).lerp(V(.1,1,.1),cl(a-1,0,1)),pp=V(-.1,.95,.2).lerp(V(0,.1,1),cl(a-1,0,1));if(a>.35)r.reach('L',1,this.w(p.x,p.y,p.z),this.d(1,-.6,-.4),this.d(fx.x,fx.y,fx.z),this.d(pp.x,pp.y,pp.z));else r.reach('L',1,this.w(p.x,p.y,p.z),this.d(1,-.6,-.4));r.curl('L',.25)}
 }
}
class Drummer extends Mate{
 constructor(rig,x,y,z,yaw,name,color){super(rig,x,z,yaw);rig.root.position.y=y;this.kit=G.drums(color,name);rig.root.add(this.kit);this.sR=G.stick();this.sL=G.stick();rig.root.add(this.sR,this.sL);this.tl=null;this.sw={}}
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
  const D=T1.sub(grip).normalize(),st=s=='R'?this.sR:this.sL;st.position.copy(grip);st.quaternion.setFromUnitVectors(V(0,1,0),D);
  const k=s=='R'?1:-1,X=D.clone().add(V(k*.28,.05,0)).normalize(),PL=V(k*.35,-1,0);const wr=grip.clone().addScaledVector(X,-.075).add(V(-k*.012,.022,0));
  const r=this.rig;r.reach(s,1,this.w(wr.x,wr.y,wr.z),this.d(s=='R'?-1:1,-.55,-.35),this.d(X.x,X.y,X.z),this.d(PL.x,PL.y,PL.z));r.curl(s,[1.15,1.3,1.35,1.4],.6)}
 update(t,dt,S){const r=this.rig,e=S.e,P=S.playing,b=S.beat;r.reset();r.clip('m_sit_chair_idle_neutral_01',t*.6);r.b.Root.position.x=0;r.b.Root.position.z=0;r.b.Root.position.y=.615;r.update();
  r.turn('Spine',this.d(1,0,0),.12+.03*Math.cos(b*2*PI)*P);r.turn('Spine1',V(0,1,0),Math.sin(b*PI)*.05*P);this.nod(P*(.12+.3*e),b);this.face(this.look,dt,1.2);this.mood(t,dt,this.look?1:.2+.3*e);r.jaw(e>.85&&P?.1:.03);r.update();
  const K=this.tl?.K||[],i=up(K,t),n=K[i],p=K[i-1];let f=.03;if(n&&n.t-t<.16)f=.03+.07*Math.sin(cl((n.t-t)/.16,0,1)*PI);if(p&&t-p.t<.08)f=0;
  r.reach('R',0,this.w(-.1,.1+f,.47),this.d(-.18,.3,1));r.reach('L',0,this.w(.36,.1+(.5+.5*Math.cos(b*2*PI))*.02*P,.4),this.d(.3,.3,1));
  this.arm('R',t,dt,S);this.arm('L',t,dt,S);
  for(const k in this.kit.userData.cym){const m=this.kit.userData.cym[k];let h=null;for(const s of['L','R']){const E=this.tl?.[s]||[],j=up(E,t);for(let q=j-1;q>Math.max(-1,j-6);q--)if(E[q].p==k){if(!h||E[q].t>h.t)h=E[q];break}}const q=h?t-h.t:9,A=(k=='h'?.02:.17)*Math.exp(-q*1.7)*(h?.v||0);m.rotation.set(Math.cos(q*15)*A,0,Math.sin(q*15)*A*.4)}
 }
}
export async function makeBand(scene,name){
 await loadClips(['m_idle_neutral_01','f_idle_neutral_01','f_dancing_cool','m_sit_chair_idle_neutral_01']);
 const [s,b,d,me]=await Promise.all(['Female_Party_02','Male_Adult_09','Male_Adult_04','Male_Adult_20'].map(i=>bandMember(i)));
 const B={singer:new Singer(s,0,-.5,PI),bass:new Strings(b,-1.6,.2,PI,{bass:true,color:0x1d2b22,y:1.05,tilt:.42,strap:0x20140d}),drums:new Drummer(d,0,.3,2.2,PI,name,0x7d0f18),me:new Strings(me,1.6,.3,PI,{me:true,color:0x9c1218,y:1.07,tilt:.38,strap:0x15110f})};
 const head=me.b.Head;head.scale.setScalar(.001);me.root.traverse(o=>{if(o.isMesh)o.castShadow=true});
 for(const k in B)scene.add(B[k].rig.root);scene.add(B.singer.mic);return B}
