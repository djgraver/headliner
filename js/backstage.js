// The sides of the stage: heavy curtains, the clutter behind them, and the people who hang about there watching the show.
import * as T from '../lib/three.module.js';
import * as G from './gear.js';
const PI=Math.PI,R=(a,b)=>a+Math.random()*(b-a),{box,cyl,rod,rbox,canvasTex,noise}=G;
const std=o=>new T.MeshStandardMaterial(o),glow=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)});
// old velvet: faded along the folds, dusty at the hem, with a repair or two
const velvet=c=>std({roughness:.96,side:T.DoubleSide,map:canvasTex(512,1024,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);for(let i=0;i<w;i+=2){x.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,210,180'},${R(0,.06)})`;x.fillRect(i,0,2,h)}
 let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(.25,'rgba(0,0,0,.08)');g.addColorStop(.86,'rgba(0,0,0,0)');g.addColorStop(.97,'rgba(150,125,100,.24)');g.addColorStop(1,'rgba(20,12,8,.6)');x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let i=0;i<16;i++){const X=R(0,w),Y=R(h*.3,h),r=R(20,120);g=x.createRadialGradient(X,Y,0,X,Y,r);const d=Math.random()<.6;g.addColorStop(0,d?'rgba(8,4,3,.3)':'rgba(190,150,130,.13)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)}
 for(let i=0;i<3;i++){const X=R(40,w-80),Y=R(h*.55,h*.9);x.fillStyle='rgba(0,0,0,.28)';x.fillRect(X,Y,R(24,46),R(26,50));x.strokeStyle='rgba(220,200,170,.25)';x.setLineDash([4,4]);x.strokeRect(X+2,Y+2,28,30);x.setLineDash([])}noise(x,w,h,9000,.12)})});
// A gathered curtain, w wide and h tall, hanging from y=h. Folds are deep at the bottom and tight at the rail.
export function curtain(w,h,m,{fold=.24,deep=.085,sweep=0}={}){const nx=Math.max(24,Math.round(w/fold*9)),ny=10,g=new T.PlaneGeometry(w,h,nx,ny),p=g.attributes.position,s0=R(0,9);for(let i=0;i<p.count;i++){const x=p.getX(i),v=.5-p.getY(i)/h,u=x/fold*2*PI,a=deep*(.45+.75*v)*(1+.35*Math.sin(x*1.9+s0));
  p.setZ(i,Math.sin(u+.7*Math.sin(x*2.3+s0)+v*.5*Math.sin(x*3+s0))*a+.03*Math.sin(v*5+x*1.3)*v);p.setX(i,x+Math.cos(u)*a*.25+sweep*v*v)}g.computeVertexNormals();const o=new T.Mesh(g,m);o.position.y=h/2;o.castShadow=o.receiveShadow=true;const q=G.group();q.add(o);return q}
const chair=()=>{const g=G.group(),m=std({color:0x1b1c1f,roughness:.6});g.add(rbox(.44,.05,.42,m,0,.46,0,.02),rbox(.42,.34,.04,m,0,.78,-.2,.02));for(const a of[-1,1])for(const b of[-1,1])g.add(rod([a*.19,.45,b*.17],[a*.21,0,b*.2],.011,G.steel));for(const a of[-1,1])g.add(rod([a*.19,.45,-.18],[a*.19,.95,-.21],.011,G.steel));return g};
const ladder=h=>{const g=G.group(),m=std({color:0xb06a22,roughness:.5});for(const s of[-1,1]){g.add(rod([s*.24,0,.35],[s*.17,h,0],.022,m),rod([s*.24,0,-.35],[s*.17,h,0],.02,m))}for(let i=1;i<h/.29;i++){const u=i*.29/h;g.add(box(.42-.12*u,.025,.07,G.steel,0,i*.29,.35*(1-u)))}return g};
const extinguisher=()=>{const g=G.group();g.add(cyl(.075,.075,.42,std({color:0xa81814,roughness:.3}),0,.24,0,18),cyl(.03,.05,.07,G.black,0,.48,0,12),box(.03,.05,.13,G.black,0,.53,.02));return g};
const rack=()=>{const g=G.group();g.add(rod([-.75,.12,.18],[.75,.12,.18],.02,G.black),rod([-.75,.72,-.16],[.75,.72,-.16],.02,G.black));for(const s of[-1,1])g.add(rod([s*.75,.02,.24],[s*.75,.8,-.2],.02,G.black),rod([s*.75,.02,-.3],[s*.75,.8,-.2],.02,G.black));[0x14233f,0xd8b36a,0x7a2f16,0x111214,0x2c5a4a].forEach((c,i)=>{const k=G.guitar({color:c,bass:i==3});k.rotation.set(-.3,0,PI/2);k.position.set(-.56+i*.28,.42,.04);g.add(k)});return g};
const desk=()=>{const g=G.group();g.add(box(1.1,.05,.55,G.black,0,.92,0));for(const a of[-1,1])g.add(box(.05,.92,.5,G.black,a*.5,.46,0));g.add(rbox(.5,.32,.03,G.black,-.2,1.16,-.12,.01));const s=box(.46,.27,.006,glow(.18,.34,.42),-.2,1.16,-.1);s.castShadow=false;g.add(s,rod([.38,.94,-.16],[.4,1.3,-.1],.008,G.black),rod([.4,1.3,-.1],[.3,1.34,.06],.008,G.black));const l=cyl(.02,.045,.06,G.black,.29,1.33,.08,12);g.add(l);const b=box(.05,.008,.05,glow(1.2,3.2,3.6),.29,1.298,.08);b.castShadow=false;g.add(b,box(.21,.012,.3,std({color:0xd9d3c4,roughness:.9}),.28,.95,.06));for(let i=0;i<10;i++){const q=box(.02,.012,.02,glow(...[[2,.3,.2],[.3,2,.5],[2,1.3,.2]][i%3]),-.4+i*.05,.952,.17);q.castShadow=false;g.add(q)}return g};
const fan=()=>{const g=G.group(),m=G.steel;const t=new T.Mesh(new T.TorusGeometry(.27,.02,8,30),G.black);t.position.y=.34;g.add(t);for(let i=0;i<5;i++){const c=new T.Mesh(new T.TorusGeometry(.05+i*.045,.004,5,26),m);c.position.set(0,.34,.05);g.add(c)}for(let i=0;i<4;i++){const b=box(.09,.2,.01,std({color:0x3a3c40,roughness:.5}),Math.cos(i*PI/2)*.13,.34+Math.sin(i*PI/2)*.13,0);b.rotation.set(0,.5,i*PI/2-PI/2);g.add(b)}g.add(rod([-.24,.02,0],[.24,.02,0],.018,G.black),rod([-.24,.02,0],[-.27,.34,0],.012,G.black),rod([.24,.02,0],[.27,.34,0],.012,G.black));return g};
const LOOK={crew:[.05,.05,.06],denim:[.2,.28,.4],grey:[.32,.32,.33],rust:[.42,.2,.12],cream:[.6,.55,.46],green:[.17,.25,.19],wine:[.34,.1,.13]};
export function backstage(v,{add,put,F}){
 const{id,w,front:fz,back:bz}=v,big=v.cap>4000,W=w/2,at=(o,x,z,ry=0,y=0)=>{o.position.set(x,y,z);o.rotation.y=ry;add(o);return o};
 // someone at the side: what they do, what they wear, which way they face
 const who=(x,z,side,look,yaw,c,y=0)=>{const p=put(x,z,y);p.crew=1;p.side=side;p.yaw=yaw??Math.atan2(-x,.4-z);p.tint=LOOK[look];if(c!=null)p.c=c;return p};
 const face=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]),pair=(a,b,l1,l2,c1,c2,y=0)=>{who(...a,'talk',l1,face(a,b),c1,y);who(...b,Math.random()<.5?'talk':'arms',l2,face(b,a),c2,y)};
 if(id=='pub'){const red=velvet('#4e1213'),H=v.room[2]-.32;
  // a rail each side with a tatty curtain, and the door to the yard behind one of them
  for(const s of[-1,1]){const x=s*(W+.72);at(curtain(1.35,H,red,{fold:.19,deep:.06}),x,1.55,PI,F);at(curtain(.62,H,red,{fold:.13,deep:.07}),s*(W+.24),bz-.55,PI/2,F);add(rod([s*(W+.02),F+H,1.55],[s*(v.room[0]/2-.02),F+H,1.55],.014,G.steel))}
  who(W+.62,.35,'arms','crew',undefined,4,F);who(-W-.75,.55,'phone','denim',undefined,1,F);who(W+.95,1.12,'nod','rust',undefined,3,F);
  at(G.weld(extinguisher()),W+1.2,1.35,-.4,F);at(G.weld(chair()),-W-.95,1.18,1.2,F);at(G.flightCase(.6,.36,.42,'CABLES'),W+.42,1.25,PI/2+.2,F);
 }else if(id=='bar'){const m=velvet('#40201f'),m2=velvet('#661318'),H=v.room[2]-.5;
  for(const s of[-1,1]){at(curtain(3,H,m,{fold:.27}),s*(W+1.72),2.05,PI,F);at(curtain(1,H,m2,{fold:.18,deep:.1}),s*(W+.5),1.98,PI,F);at(curtain(1.1,H,m,{fold:.22}),s*(W+.16),bz-.7,PI/2,F);add(rod([s*(W-.1),F+H,2],[s*(v.room[0]/2),F+H,2],.02,G.steel))}
  pair([W+.75,.35],[W+1.5,.62],'crew','cream',0,3,F);who(W+.6,1.25,'nod','denim',undefined,6,F);who(-W-.8,.5,'arms','crew',undefined,8,F);who(-W-1.6,1.1,'phone','wine',undefined,1,F);who(-W-.75,1.4,'groove','grey',undefined,9,F);
  at(G.flightCase(.9,.55,.6,'NIGHT SHIFT'),W+1.9,1.45,PI+.15,F);at(G.flightCase(.7,.4,.5,'DRUMS'),W+1.85,1.5,PI-.1,F+.68);at(G.weld(rack()),-W-1.65,1.62,PI,F);at(G.weld(extinguisher()),-W-2.6,1.7,0,F);at(G.weld(ladder(2)),W+2.75,1.3,.5,F);
 }else{
  // the deck carries on into the wings, behind rows of narrow curtains
  const X0=W-.05,D=big?4.4:3.2,dark=std({color:0x17161a,roughness:.85}),H=id=='hall'?7.2:id=='arena'?9:10.4,m=velvet(id=='hall'?'#4d1218':id=='arena'?'#5c1219':'#3a1420'),legs=id=='hall'?[fz+.75,2.15,bz-.45]:[fz+.9,1.9,bz-1.6];
  for(const s of[-1,1]){const d=box(D,.12,bz-fz-.6,dark,s*(X0+D/2),-.06,(bz+fz)/2+.3);d.castShadow=false;add(d);add(box(D,v.h-.1,.05,dark,s*(X0+D/2),F/2-.06,fz+.62));
   legs.forEach((z,i)=>{const lw=i?1.75:1.25;at(curtain(lw,H,m,{fold:.26,deep:.1}),s*(W+(i?.55:.9)+lw/2),z,PI)});
   at(curtain(bz-fz,H,m,{fold:.3}),s*(X0+D-.1),(bz+fz)/2+.4,-s*PI/2);
   // a lit white line, so nobody walks off the edge in the dark
   for(let z=fz+.8;z<bz;z+=.34){const t=box(.05,.004,.2,std({color:0xcfc9b8,roughness:.8}),s*(W-.12),.003,z);t.castShadow=false;add(t)}}
  const a=W+.95,b=W+1.7,c=W+2.35;
  // your side: the crew you know
  pair([a+.1,.95],[b+.05,1.3],'crew','cream',4,3);who(a,-.2,'arms','crew',undefined,0);who(b+.1,.15,'nod','denim',undefined,5);who(c+.2,-.35,'phone','wine',undefined,7);
  // the far side
  pair([-a-.1,.3],[-b-.15,.75],'crew','rust',8,1);who(-a,1.25,'groove','grey',undefined,9);who(-b-.1,-.4,'arms','crew',undefined,6);
  if(big){who(a+.1,2.6,'nod','crew',undefined,2);who(b+.3,3.1,'talk','green',-2,10);who(-a-.2,2.7,'film','cream',undefined,11);who(-b-.4,3.3,'phone','crew',undefined,4);who(c+.8,1.1,'clap','grey',undefined,8)}
  at(G.weld(desk()),c+(big?.9:.25),.55,-PI/2);{const l=new T.PointLight(0x9fdcff,1.1,3.4,1.7);l.position.set(c-.05,1.5,.6);add(l);const l3=new T.PointLight(0xffb070,big?15:4.5,big?11:6,1.5);l3.position.set(b,2.9,.5);add(l3);const l2=new T.PointLight(0xff8a4a,big?14:4.5,big?11:6,1.5);l2.position.set(-b-.2,2.6,.6);add(l2)}
  at(G.weld(rack()),a+.55,1.72,PI);at(G.flightCase(1,.62,.6,'NIGHT SHIFT'),-c-.1,1.55,PI/2+.1);at(G.flightCase(.8,.45,.55,'FRAGILE'),-c-.05,1.5,PI/2-.12,.76);at(G.flightCase(.9,.5,.55,'CABLES'),b+.1,2.75,PI+.3);at(G.weld(ladder(2.4)),-b-.2,2.75,.7);
  at(G.weld(fan()),W-.5,fz+1.85,-2.1);at(G.weld(fan()),-W+.5,fz+1.85,2.1);at(G.weld(extinguisher()),a-.25,1.95);at(G.weld(chair()),-c-.1,.2,PI/2+.3);
  // tall speakers at each side, turned in so the band can hear itself
  for(const s of[-1,1])for(let k=0;k<2;k++)at(G.weld(G.cab({w:.7,h:.95,d:.6,cols:1,rows:2,name:''})),s*(W-.42),fz+1.05,-s*PI/2+s*.55,k*.96);
 }}
export const tape=(v,add)=>{// gaffer tape: crosses for where people stand, strips over the cords, arrows and scribbles
 const m=[0xb9b3a4,0x9c2f27,0x1d1d1f,0xb89a2a].map(c=>std({color:c,roughness:.75})),g=G.group(),y=v.id=='pub'||v.id=='bar'?.0225:.016,strip=(x,z,l,a,k,w=.048)=>{const o=box(l,.0012,w,m[k],x,y+Math.random()*.001,z);o.rotation.y=a;o.castShadow=false;g.add(o)};
 for(const[x,z,k]of[[0,-.35,0],[-v.px-.1,.25,0],[v.px,.42,1],[0,v.front+.98,1]]){const a=R(-.3,.3);strip(x,z,.19,a+PI/4,k);strip(x,z,.19,a-PI/4,k)}
 for(let i=0;i<(v.cap>1000?20:9);i++)strip(R(-v.w/2+.5,v.w/2-.5),R(v.front+.4,v.back-1),R(.1,.42),R(0,PI),[2,2,2,0,3][i%5]);
 for(let x=-v.w/2+.1;x<v.w/2;x+=.5)if(Math.random()<.9){const o=box(.47,.0012,.05,m[v.cap>1000?0:3],x+.25,y-.008,v.front+.06);o.castShadow=false;g.add(o)}add(G.weld(g))};
