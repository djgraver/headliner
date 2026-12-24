// The five rooms. World origin is the front-centre of the stage floor; the crowd is towards -Z.
import * as T from '../lib/three.module.js';
import * as G from './gear.js';
import {tex} from './people.js';
import {dress} from './stage.js';
import {field} from './field.js';
import {backstage,tape,curtain} from './backstage.js';
import {detail} from './detail.js';
import {wearAll,dust} from './grit.js';
const {box,cyl,canvasTex,noise}=G,PI=Math.PI,R=(a,b)=>a+Math.random()*(b-a);
export const VENUES=[
 {id:'pub',name:'The Snug',kind:'Small pub',cap:40,w:5.4,front:-1.25,back:2.4,h:.3,room:[8.4,11.5,3],sz:'s',px:1.45,fog:.012,reach:14,near:40,mid:0},
 {id:'bar',name:'The Boilermaker',kind:'Bigger pub',cap:180,w:7.6,front:-1.5,back:3.2,h:.6,room:[14,18,4.6],sz:'p',px:1.8,fog:.014,reach:22,near:70,mid:110},
 {id:'hall',name:'Regent Hall',kind:'Mid-size venue',cap:1100,w:12,front:-2,back:4.8,h:1.1,room:[24,30,10],sz:'m',px:2.3,fog:.011,reach:45,near:80,mid:330},
 {id:'arena',name:'Harbour Arena',kind:'Small sports arena',cap:5200,w:17,front:-2.6,back:6.5,h:1.5,room:[34,44,17],sz:'a',px:2.8,fog:.0062,reach:80,near:70,mid:420},
 {id:'dome',name:'Colossus Field',kind:'Outdoor festival',cap:35000,w:22,front:-3,back:8,h:1.8,room:[46,66,30],sz:'b',px:3.1,fog:.0036,reach:150,near:80,mid:520,open:1}];
const std=(o)=>new T.MeshStandardMaterial(o),glow=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)});
const plane=(w,h,m,x,y,z,ry=0,rx=0)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ');o.receiveShadow=true;return o};
const concrete=(rep,c='#4a4846')=>std({roughness:.72,map:canvasTex(512,512,(x,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);noise(x,w,h,9000,.12);for(let i=0;i<40;i++){x.globalAlpha=.05;x.fillStyle=i%2?'#000':'#bbb';x.beginPath();x.ellipse(R(0,w),R(0,h),R(10,90),R(8,50),R(0,3),0,7);x.fill()}x.globalAlpha=1},rep)});
const poster=(i)=>canvasTex(256,360,(x,w,h)=>{const P=[['#c8352a','#f1e3c4','NIGHT','FERRY'],['#e7dcc0','#1f4a43','PAPER','KINGS'],['#1d2f55','#e8b93a','LOW','TIDE'],['#d9862b','#231512','RUST &','HONEY'],['#efe7d6','#b3202a','THE LONG','WEEKEND'],['#304a2c','#efe2c0','MOTOR','HYMNS']][i%6];x.fillStyle=P[0];x.fillRect(0,0,w,h);x.fillStyle=P[1];if(i%3==0){x.beginPath();x.arc(128,135,82,0,7);x.fill()}else if(i%3==1){for(let k=0;k<9;k++)x.fillRect(20,40+k*20,216-k*18,9)}else{x.beginPath();x.moveTo(128,40);x.lineTo(220,215);x.lineTo(36,215);x.fill()}x.textAlign='center';x.font='900 44px "Bowlby One",Impact,sans-serif';x.fillText(P[2],w/2,276,230);x.fillText(P[3],w/2,320,230);x.font='600 15px Barlow,sans-serif';x.fillText('LIVE  FRI  8PM',w/2,346);noise(x,w,h,900,.12)});
const sign=(t,c,w,h,font='italic 700 86px Georgia,serif')=>canvasTex(1024,192,(x,W,H)=>{x.font=font;x.textAlign='center';x.textBaseline='middle';x.shadowColor=c;x.shadowBlur=34;x.strokeStyle=c;x.lineWidth=8;x.strokeText(t,W/2,H/2);x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=2.5;x.strokeText(t,W/2,H/2)});
// uv.y can come out a hair below 0 on the cone's rim (edge smoothing samples just outside the triangle), and pow of a negative is not a number.
const beamMat=c=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:new T.Color(c)},i:{value:1},t:{value:0}},vertexShader:'varying float a;varying vec3 n,v,w;void main(){a=uv.y;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float i,t;varying float a;varying vec3 n,v,w;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.2);float s=.75+.25*sin(w.x*1.7+t*.7+sin(w.y*2.1-t*.5)+w.z*.9);float d=length(cameraPosition-w);gl_FragColor=vec4(c*i*e*s*pow(max(a,0.),1.7)*smoothstep(.3,2.5,d),1.);}'});
let flareT;const flare=()=>flareT??=canvasTex(256,256,(x,w)=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.05,'rgba(255,255,255,.8)');g.addColorStop(.12,'rgba(255,255,255,.3)');g.addColorStop(.25,'rgba(255,255,255,.1)');g.addColorStop(.5,'rgba(255,255,255,.025)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256)});
function truss(w,m){const g=new T.Group(),s=.3;for(const [y,z] of[[0,0],[s,0],[0,s],[s,s]]){const c=cyl(.024,.024,w,m,0,y,z,8);c.rotation.z=PI/2;c.castShadow=false;g.add(c)}const n=Math.floor(w/.45);const geo=new T.CylinderGeometry(.011,.011,.42,5),im=new T.InstancedMesh(geo,m,n*2),o=new T.Object3D();for(let i=0;i<n;i++)for(let k=0;k<2;k++){o.position.set(-w/2+(i+.5)*w/n,s/2,k*s);o.rotation.set(0,0,i%2?.8:-.8);o.updateMatrix();im.setMatrixAt(i*2+k,o.matrix)}g.add(im);return g}
export function buildVenue(v,name,quality=1){
 const g=new T.Group(),people=[],[RW,RD,RH]=v.room,F=-v.h,fz=v.front,big=v.cap>4000,houseY=F+RH,fix=[],lamps=[],U={};
 const add=(...o)=>g.add(...o);const alu=std({color:0x8d9095,roughness:.4,metalness:.9}),dark=std({color:0x131214,roughness:.85});
 // ---- stage ----
 const wood=(rep,c=0xffffff)=>std({map:tex('tex/hardwood2_diffuse.jpg',true,rep),bumpMap:tex('tex/hardwood2_bump.jpg',false,rep),bumpScale:1.2,roughnessMap:tex('tex/hardwood2_roughness.jpg',false,rep),roughness:.85,color:c});
 const stageM=big||v.id=='hall'?std({roughness:.42,metalness:.05,map:canvasTex(1024,1024,(x,w,h)=>{x.fillStyle='#1a1a1c';x.fillRect(0,0,w,h);noise(x,w,h,12000,.12,['#000','#555']);x.strokeStyle='rgba(0,0,0,.7)';x.lineWidth=3;for(let i=0;i<=w;i+=256){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.moveTo(0,i);x.lineTo(w,i);x.stroke()}for(let i=0;i<70;i++){x.strokeStyle=`rgba(170,165,160,${R(.03,.12)})`;x.lineWidth=R(.5,2);x.beginPath();const a=R(0,w),b=R(0,h);x.moveTo(a,b);x.lineTo(a+R(-90,90),b+R(-60,60));x.stroke()}},[v.w/5,(v.back-fz)/5])}):wood([v.w/2.2,(v.back-fz)/2.2],v.id=='pub'?0x8d7460:0x6a5648);
 const top=plane(v.w,v.back-fz,stageM,0,0,(v.back+fz)/2,0,-PI/2);add(top);add(box(v.w,v.h,.06,dark,0,F/2,fz+.03));
 const riser=big?.6:v.id=='hall'?.4:0;if(riser)add(box(3,riser,2.6,dark,0,riser/2,v.back*.5+1));v.riser=riser;v.dz=v.id=='pub'?1.75:v.back*.5+.55;
 dress(v,add);
 // ---- crowd floor and people ----
 const floorM=v.id=='pub'?wood([5,7],0x43322a):v.id=='bar'?concrete([5,6],'#2e2723'):concrete([10,14],'#38373a');
 if(!v.open)add(plane(RW,RD+(big?6:0),floorM,0,F,fz-RD/2+(big?3:0),0,-PI/2));
 const put=(x,z,y=F,lod)=>{const p={x:x,y,z,r:Math.atan2(-x*.8,-z+.3)*1+R(-.16,.16)};p.d=Math.hypot(x,z);people.push(p);return p};
 const fill=(x0,x1,z0,z1,sp,dens=1,y=F)=>{for(let z=z0,r=0;z>z1;z-=sp*.88,r++)for(let x=x0+(r%2)*sp/2;x<x1;x+=sp)if(Math.random()<dens)put(x+R(-.16,.16)*sp/.62,z+R(-.13,.13)*sp/.62,y)};
 const doors=(x,z,ry)=>{add(plane(1.9,2.2,std({color:0x2a1d15,roughness:.6}),x,F+1.1,z,ry));const e=plane(.7,.2,new T.MeshBasicMaterial({map:canvasTex(128,40,(c,w,h)=>{c.fillStyle='#0b5a2c';c.fillRect(0,0,w,h);c.fillStyle='#d8ffe2';c.font='700 30px sans-serif';c.textAlign='center';c.fillText('EXIT',w/2,31)})}),x,F+2.42,z,ry);e.position.x+=Math.sin(ry)*.02;e.position.z+=Math.cos(ry)*.02;add(e)};
 const lamp=(x,y,z,c=0xffb566,i=9,d=9,shade=1)=>{const l=new T.PointLight(c,i,d,1.8);l.position.set(x,y-.08,z);add(l);lamps.push(l);if(shade){add(cyl(.03,.17,.15,std({color:0x20372f,roughness:.35,metalness:.4,side:T.DoubleSide}),x,y+.06,z));add(cyl(.004,.004,houseY-y,dark,x,(houseY+y)/2,z,6));const b=new T.Mesh(new T.SphereGeometry(.042,14,10),glow(9,5,2.1));b.position.set(x,y-.02,z);add(b)}};
 const bottles=(x,y,z,w,ry,rows=3)=>{const b=new T.Group();b.position.set(x,y,z);b.rotation.y=ry;const n=Math.floor(w/.095);const pr=[[0,0],[.034,0],[.036,.02],[.036,.17],[.014,.22],[.012,.285],[.0145,.29],[.0145,.3],[0,.3]].map(p=>new T.Vector2(...p));const im=new T.InstancedMesh(new T.LatheGeometry(pr,14),new T.MeshPhysicalMaterial({roughness:.08,metalness:.1,transparent:true,opacity:.86,clearcoat:1}),n*rows),o=new T.Object3D(),c=new T.Color();for(let r=0;r<rows;r++){b.add(box(w+.1,.03,.24,std({color:0x3a2417,roughness:.5}),0,r*.42-.015,0));const st=box(w,.012,.02,glow(3.2,1.9,.8),0,r*.42+.004,-.1);st.castShadow=false;b.add(st);for(let i=0;i<n;i++){o.position.set(-w/2+(i+.5)*w/n,r*.42,R(-.03,.05));o.scale.set(R(.85,1.15),R(.8,1.12),1);o.updateMatrix();im.setMatrixAt(r*n+i,o.matrix);im.setColorAt(r*n+i,c.setHSL([.09,.07,.33,.11,.58,.0,.13][Math.floor(R(0,7))],R(.4,.9),R(.12,.5)))}}b.add(im);b.add(plane(w+.2,rows*.42+.1,std({color:0x2b1a10,emissive:0x3a1c0a,emissiveIntensity:.8,roughness:.4}),0,rows*.21,-.14));add(b)};
 const lampHead=(x,y,z,o={})=>{const f={x,y,z,ph:R(0,6),...o};const h=new T.Group();h.position.set(x,y,z);h.add(cyl(.11,.13,.26,dark,0,0,0,16));const len=o.len||9,cone=new T.Mesh(new T.CylinderGeometry(.09,len*(o.sp||.13),len,28,1,true),beamMat('#fff'));cone.geometry.translate(0,-len/2,0);h.add(cone);const s=new T.Sprite(new T.SpriteMaterial({map:flare(),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.setScalar(o.fl||1.2);s.position.y=-.16;h.add(s);const lens=new T.Mesh(new T.CircleGeometry(.1,20),new T.MeshBasicMaterial({side:T.DoubleSide}));lens.rotation.x=PI/2;lens.position.y=-.135;h.add(lens);add(h);Object.assign(f,{h,cone,s,lens,cs:o.sp||.13});fix.push(f);return f};
 const banner=(w,h,y,z)=>add(plane(w,h,std({roughness:.9,map:canvasTex(1024,512,(x,W,H)=>{x.fillStyle='#0e0d0f';x.fillRect(0,0,W,H);x.fillStyle='#e9dfca';x.textAlign='center';x.textBaseline='middle';const t=(name||'').toUpperCase();let s=170;x.font=`400 ${s}px "Bowlby One",Impact,sans-serif`;s*=Math.min(1,920/x.measureText(t).width);x.font=`400 ${s}px "Bowlby One",Impact,sans-serif`;x.fillText(t,W/2,H/2);x.fillStyle='#b3202a';x.fillRect(52,H/2+s*.62,W-104,12);x.fillRect(52,H/2-s*.72,W-104,12);noise(x,W,H,5000,.16)})}),0,y,z,PI));
 const X={add,put,F,houseY,RW,RD,truss,alu,dark,U,name:name||''};
 if(!big&&v.id!='hall'){
  const brick=(w,h)=>std({map:tex('tex/brick_diffuse.jpg',true,[w/2.6,h/2.6]),bumpMap:tex('tex/brick_bump.jpg',false,[w/2.6,h/2.6]),bumpScale:3,roughness:.95,color:v.id=='pub'?0x6a5144:0x5a4d47});
  const bz=v.back,len=bz-fz+RD,mz=(bz+fz-RD)/2,farZ=fz-RD,cy=F+RH/2,wain=std({color:0x4a2c1b,roughness:.5,map:tex('tex/hardwood2_diffuse.jpg',true,[1,8])});
  add(plane(RW,RH,brick(RW,RH),0,cy,farZ),plane(len,RH,brick(len,RH),-RW/2,cy,mz,PI/2),plane(len,RH,brick(len,RH),RW/2,cy,mz,-PI/2),plane(RW,RH,brick(RW,RH),0,cy,bz,PI));
  add(plane(RW,len,std({color:v.id=='pub'?0x241b15:0x141110,roughness:.95}),0,houseY,mz,0,PI/2));
  for(let z=farZ+1;z<bz;z+=v.id=='pub'?1.5:2.6)add(box(RW,v.id=='pub'?.2:.34,.17,std({color:0x24160e,roughness:.8}),0,houseY-.1,z));
  for(const s of[-1,1]){add(box(.04,1.05,len,wain,s*(RW/2-.02),F+.525,mz));add(box(.08,.05,len,wain,s*(RW/2-.04),F+1.07,mz))}
  add(box(RW,1.05,.04,wain,0,F+.525,farZ+.02));
  if(v.id=='pub'){
   // the bar runs along the back wall
   add(box(4.6,1.1,.55,wain,-1.2,F+.55,farZ+1.35));add(box(4.8,.06,.68,std({color:0x5a3018,roughness:.18}),-1.2,F+1.12,farZ+1.35));bottles(-1.2,F+1.25,farZ+.25,4.2,0,3);
   for(let i=0;i<5;i++){const x=-2.6+i*.3;add(cyl(.016,.02,.3,G.chrome,x,F+1.3,farZ+1.28,10));add(box(.035,.13,.03,std({color:[0xb3202a,0x1f4a43,0xd9a02b,0xe8e0cc,0x26365e][i],roughness:.3}),x,F+1.5,farZ+1.28))}
   for(let i=0;i<4;i++)lamp(-3+i*1.25,F+2.12,farZ+1.5,0xffac58,4.5,5);lamp(-RW/2+.8,F+2.05,-4.6,0xffa050,5,6);lamp(RW/2-.8,F+2.05,-5.4,0xffa050,5,6);
   const n=plane(2.7,.5,new T.MeshBasicMaterial({map:sign('The Snug','#ff5a3c'),transparent:true,blending:T.AdditiveBlending,color:new T.Color(2.2,2.2,2.2)}),2.45,F+2.15,farZ+.06);add(n);const nl=new T.PointLight(0xff5533,3,4);nl.position.set(2.4,F+2,farZ+.5);add(nl);
   for(const [x,z] of[[-3.3,-4],[3.3,-4.5],[3.25,-7.3]]){add(cyl(.36,.36,.04,std({color:0x4d2a16,roughness:.25}),x,F+1.03,z));add(cyl(.03,.03,1,dark,x,F+.5,z));add(cyl(.22,.25,.03,dark,x,F+.02,z));for(let i=0;i<4;i++){const a=i*1.7+x,gx=x+Math.cos(a)*.2,gz=z+Math.sin(a)*.2;add(cyl(.036,.03,.13,new T.MeshPhysicalMaterial({color:0xc97a18,roughness:.05,transparent:true,opacity:.85}),gx,F+1.12,gz,16));add(cyl(.037,.037,.02,std({color:0xf6eedb}),gx,F+1.19,gz,16))}}
   doors(3.2,farZ+.03,0);let i=0;for(const s of[-1,1])for(const z of[-2.6,-3.9,-6.3,-8.1]){add(box(.03,.76,.56,std({color:0x18110c,roughness:.4}),s*(RW/2-.02),F+1.75,z));add(plane(.48,.68,std({map:poster(i++),roughness:.35}),s*(RW/2-.04),F+1.75,z,-s*PI/2))}
   fill(-3,3,fz-.8,fz-4.4,.7,.88);for(let k=0;k<6;k++)put(R(-3.4,.9),farZ+R(2.1,3));for(const [x,z] of[[-3.3,-4],[3.3,-4.5],[3.25,-7.3]])for(let k=0;k<2;k++){const a=R(0,6);const p=put(x+Math.cos(a)*.62*(x<0?1:-1)*.8,z+Math.sin(a)*.6)}
   for(const x of[-2.1,-.8,.8,2.1])lampHead(x,F+2.72,fz-1.1,{front:1,len:3.2,sp:.2,fl:.9,small:1});for(const x of[-2.2,-.75,.75,2.2])lampHead(x,F+2.72,1.95,{back:1,len:Math.abs(x)>1?3:6,sp:Math.abs(x)>1?.17:.11,fl:.7,small:1});
  }else{
   add(box(.65,1.12,9,wain,RW/2-1.4,F+.56,-9.4));add(box(.78,.06,9.2,std({color:0x4a2814,roughness:.2}),RW/2-1.4,F+1.14,-9.4));bottles(RW/2-.25,F+1.3,-9.4,8,-PI/2,4);for(let i=0;i<5;i++)lamp(RW/2-1.5,F+2.6,-5.8-i*1.8,0xffa850,6,6);
   for(let i=0;i<4;i++)lamp(-RW/2+1,F+2.7,-4.5-i*3.6,0xff9a48,5,6);
   const n=plane(5.2,.95,new T.MeshBasicMaterial({map:sign('BOILERMAKER','#ff3b4e',1,1,'400 104px "Bowlby One",Impact,sans-serif'),transparent:true,blending:T.AdditiveBlending,color:new T.Color(2,2,2)}),-1.6,F+3.45,farZ+.07);add(n);doors(-1.6,farZ+.03,0);doors(-4.2,farZ+.03,0);
   let i=0;for(const z of[-3,-5,-7,-9,-11,-13,-15])for(const y of[1.85]){add(plane(.72,1.02,std({map:poster(i++),roughness:.6}),-RW/2+.03,F+y,z,PI/2))}
   fill(-5.9,4.3,fz-.95,fz-13.8,.7,.84);for(let k=0;k<14;k++)put(RW/2-2.1+R(-.2,.1),-5.6-k*.58);
   const t=truss(9,alu);t.position.set(0,F+4,fz-1.6);add(t);for(let i=0;i<6;i++)lampHead(-3.75+i*1.5,F+3.8,fz-1.45,{front:1,len:4.5,sp:.18,fl:1.1});{const t=truss(8,alu);t.position.set(0,F+4.05,2.75);add(t)}for(let i=0;i<6;i++)lampHead(-3.25+i*1.3,F+3.9,2.7,{back:1,len:i%5?9:5,sp:i%5?.085:.13,fl:1});
   for(const s of[-1,1])for(let k=0;k<2;k++){const a=G.weld(G.cab({w:.62,h:1.02,d:.55,cols:1,rows:2,name:''}));a.position.set(s*(v.w/2+.6),F+k*1.03,fz-.1);a.rotation.y=PI;add(a)}
  }
  banner(v.id=='pub'?2.6:4.4,v.id=='pub'?1.05:1.9,F+(v.id=='pub'?2.1:2.9),bz-.05);
 }else{
  const stairs=[];X.stairs=stairs;const farZ=fz-RD,black2=std({color:0x0d0c0f,roughness:.95,side:T.DoubleSide});
  // backdrop, truss roof, hanging speakers
  const DH=v.open?11.5-F+1:RH*.8;{const c=curtain(v.w+10,DH,std({color:v.id=='hall'?0x1c0d10:0x0f0e12,roughness:.97,side:T.DoubleSide}),{fold:.42,deep:.11});c.position.set(0,F,v.back+.12);c.rotation.y=PI;add(c)}
  if(!big)banner(v.w*.62,v.w*.31,4.6,v.back-.1);else{const nm=canvasTex(1024,256,(x,W,H)=>{x.fillStyle='#000';x.fillRect(0,0,W,H);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';let q=190;const t=(name||'').toUpperCase();x.font=`400 ${q}px "Bowlby One",Impact,sans-serif`;q*=Math.min(1,960/x.measureText(t).width);x.font=`400 ${q}px "Bowlby One",Impact,sans-serif`;x.fillText(t,W/2,H/2)});
   U.wall=new T.ShaderMaterial({uniforms:{m:{value:nm},a:{value:new T.Color()},b:{value:new T.Color()},t:{value:0},p:{value:0},i:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D m;uniform vec3 a,b;uniform float t,p,i;varying vec2 u;void main(){vec2 q=(u-.5)*vec2(2.4,1.);float r=length(q);float ring=smoothstep(.75,1.,sin(r*14.-t*2.2)*.5+.5);float ray=smoothstep(.3,1.,sin(atan(q.y,q.x)*9.+t*.35)*.5+.5);vec3 c=mix(b,a,smoothstep(0.,1.1,r+.2*sin(t*.4)))*(.1+.5*ring*ray+.22*ray*p);float n=texture2D(m,vec2(u.x,(u.y-.5)*2.+.5)).r*step(abs(u.y-.5),.25);c=mix(c,vec3(1.,.95,.88)*(.8+.5*p),n);vec2 g=abs(fract(u*vec2(240.,100.))-.5);c*=1.25*(1.-smoothstep(.28,.5,max(g.x,g.y))*.75);gl_FragColor=vec4(c*i,1.);}'});add(plane(v.w*.78,v.w*.325,U.wall,0,v.w*.1625+1.4,v.back-.25,PI));}
  const ty=v.id=='hall'?6.4:big&&v.id=='dome'?11.5:9;v.ty=ty;
  for(const z of[fz-1,v.back*.45,v.back-.6]){const t=truss(v.w*1.05,alu);t.position.set(0,ty,z);add(t)}
  for(const s of[-1,1]){const n=v.id=='hall'?6:v.id=='arena'?10:14;for(let i=0;i<n;i++){const a=i*i*.0075,b=box(1.15,.33,.6,dark,s*(v.w/2+1.3),ty-.4-i*.34,fz-.3-a*4);b.rotation.x=a;add(b)}for(let i=0;i<(big?5:3);i++)add(box(1,.75,.9,dark,s*(v.w/2+.6),F+.4+i*.0,fz-.5-i*.0))}
  const nb=v.id=='hall'?8:12;for(let i=0;i<nb;i++)lampHead((i/(nb-1)-.5)*v.w*.94,ty-.18,v.back-.45,{back:1,len:v.id=='hall'?16:28,sp:.055,fl:v.id=='hall'?1.7:2.3,move:1});
  for(let i=0;i<nb-2;i++)lampHead((i/(nb-3)-.5)*v.w*.9,ty-.18,fz-.85,{front:1,len:9,sp:.1,fl:v.id=='hall'?1.8:2.4});
  if(!v.open)for(const s of[-1,1])lampHead(s*RW*.23,v.id=='hall'?houseY-1.6:houseY-3.5,farZ+(big?4:3),{front:1,len:v.id=='hall'?24:40,sp:.016,fl:v.id=='hall'?2.6:5,aim:[s*.6,1,0]});
  if(big)for(let i=0;i<10;i++)lampHead((i/9-.5)*v.w*.9,.3,v.back-1.2,{back:1,up:1,len:14,sp:.05,fl:1.4});
  // crowd barrier
  const bar=std({color:0x9a9da2,roughness:.35,metalness:.85}),bw=v.open?66:v.w+3,bo=v.open?2.35:1.25;{const g=G.group();g.add(box(bw,.05,.06,bar,0,F+1.12,fz-bo),box(bw,.72,.02,dark,0,F+.62,fz-bo+.01));for(let x=-bw/2;x<=bw/2;x+=1.05)g.add(box(.04,1.1,.05,bar,x,F+.55,fz-bo+.01));add(G.weld(g))}
  if(v.id=='hall'){
   const wall=std({color:0x3b2428,roughness:.9});add(plane(RW,RH,wall,0,F+RH/2,farZ));for(const s of[-1,1]){add(plane(RD+8,RH,wall,s*RW/2,F+RH/2,fz-RD/2+4,-s*PI/2));for(let z=fz-4;z>farZ;z-=5.2){add(box(.35,RH,.5,std({color:0x4b2f2c,roughness:.7}),s*(RW/2-.15),F+RH/2,z));const l=new T.Mesh(new T.SphereGeometry(.09,12,8),glow(5,2.6,1));l.position.set(s*(RW/2-.45),F+3,z);add(l)}}
   add(plane(RW,RD+8,std({color:0x17131a,roughness:1}),0,houseY,fz-RD/2+4,0,PI/2));
   fill(-RW/2+1,RW/2-1,fz-1.7,farZ+3.5,.72,.93);
   // balcony round three sides
   const by=F+4.3,gold=std({color:0x8a6a35,roughness:.4,metalness:.55}),red=std({color:0x5a1a20,roughness:.75});add(box(RW,.35,7,red,0,by-.2,farZ+3.5));add(box(RW,.95,.16,red,0,by+.35,farZ+7));add(box(RW,.07,.24,gold,0,by+.85,farZ+7));for(const s of[-1,1]){add(box(2.6,.35,RD-9,red,s*(RW/2-1.3),by-.2,fz-RD/2+1.5));add(box(.16,.95,RD-9,red,s*(RW/2-2.6),by+.35,fz-RD/2+1.5));add(box(.24,.07,RD-9,gold,s*(RW/2-2.6),by+.85,fz-RD/2+1.5))}
   for(let r=0;r<6;r++)fill(-RW/2+.8,RW/2-.8,farZ+6.5-r*1,farZ+6.4-r*1,.68,.92,by+r*.33-.03);for(const s of[-1,1])for(let r=0;r<2;r++)for(let z=farZ+8.5;z<fz-3.5;z+=.72)if(Math.random()<.9)put(s*(RW/2-2.2+r*.95),z+R(-.1,.1),by+r*.3);
   add(box(3,1,1.4,dark,0,F+.6,farZ+5.6));const sc=box(1.4,.6,.03,glow(.35,.6,.9),0,F+1.5,farZ+5.3);add(sc);for(const x of[-6,6])doors(x,farZ+.03,0);
  }else if(v.open)field(v,{add,put,truss,alu,dark,lampHead,F,U});
  else{
   // seating bowl: a rounded horseshoe of stepped rows
   const hx=RW/2,cr=v.id=='arena'?7:11,tiers=v.id=='arena'?[[14,2.4,.44,.86,0]]:[[17,2.6,.42,.86,0]];const seat=std({color:v.id=='arena'?0x1f3350:0x4a1720,roughness:.6}),step=concrete([60,1],'#3a3a3e');
   const path=o=>{const X=hx+o,Z=farZ-o,r=cr+o,P=[],z0=fz+4;const st=.62;for(let z=z0;z>Z+r;z-=st)P.push([X,z,-PI/2]);const n=Math.max(4,Math.round(r*PI/2/st));for(let i=0;i<=n;i++){const a=i/n*PI/2;P.push([X-r+Math.cos(a)*r,Z+r-Math.sin(a)*r,-PI/2+a])}for(let x=X-r-st;x>0;x-=st)P.push([x,Z,0]);const m=[];for(const q of P)m.push(q);for(let i=P.length-1;i>=0;i--)m.push([-P[i][0],P[i][1],-P[i][2]]);return m};
   for(const [rows,y0,ry,rd,off] of tiers){const pos=[],idx=[];const prof=[];for(let r=0;r<rows;r++){prof.push([off+r*rd,F+y0+r*ry-(r?ry:y0*.0)],[off+r*rd,F+y0+r*ry]);}prof.push([off+rows*rd,F+y0+rows*ry-ry]);const N=path(0).length;
     // walls and steps, swept around the horseshoe
     const ring=(a,b,m)=>{const A=path(a[0]),B=path(b[0]),n=Math.min(A.length,B.length),p=[],q=[];const at=(P,i)=>P[Math.round(i/(n-1)*(P.length-1))];for(let i=0;i<n;i++){const u=at(A,i),w=at(B,i);p.push(u[0],a[1],u[1],w[0],b[1],w[1]);if(i<n-1){const k=i*2;q.push(k,k+2,k+1,k+1,k+2,k+3)}}const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('uv',new T.Float32BufferAttribute(p.filter((_,i)=>i%3<2),2));ge.setIndex(q);ge.computeVertexNormals();m.side=T.DoubleSide;add(new T.Mesh(ge,m))};
     ring([off,F+(off?y0-1.6:0)],[off,F+y0],dark);const top0=[off,F+y0-.02],top1=[off+rows*rd,F+y0+rows*ry-.02];ring(top0,top1,step);
     // LED ribbon
     const led=new T.ShaderMaterial({uniforms:{t:{value:0},c:{value:new T.Color('#f33')},i:{value:1}},side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,i;uniform vec3 c;varying vec3 p;void main(){float s=p.x*.35+p.z*.35;float w=smoothstep(.2,.9,sin(s-t*1.6)*.5+.5);vec2 g=fract(vec2(s*6.,p.y*9.));float d=smoothstep(.0,.25,g.x)*smoothstep(0.,.25,g.y);gl_FragColor=vec4(c*(.12+w*1.15)*d*i,1.);}'});(U.led??=[]).push(led);ring([off-.05,F+y0+(off?-.9:.02)],[off-.05,F+y0+(off?-.05:.75)],led);
     const sl=[];for(let r=0;r<rows;r++){const P=path(off+(r+.45)*rd);P.forEach(([x,z,a],i)=>{if(i%26<2){if(i%26==0&&z<=fz+2.5)stairs.push([x,F+y0+r*ry+.02,z,a]);return}if(z>fz+2.5)return;sl.push([x,F+y0+r*ry+.2,z,a]);if(Math.random()<.93){const p=put(x+R(-.07,.07),z+R(-.05,.05),F+y0+r*ry);p.stand=1}})}
     const im=new T.InstancedMesh(new T.BoxGeometry(.46,.42,.1),seat,sl.length),o=new T.Object3D();sl.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3],0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});add(im);
     if(off||v.id=='arena'){ring([off+rows*rd,F+y0+rows*ry],[off+rows*rd+.1,houseY+4],std({color:0x15161b,roughness:1}))}else{const sg=glow(1.5,.95,.5);ring([off+rows*rd+.6,F+y0+rows*ry+1.1],[off+rows*rd+.6,F+y0+rows*ry+1.45],sg);ring([off+rows*rd+.7,F+y0+rows*ry],[off+rows*rd+.7,F+y0+rows*ry+4.4],std({color:0x18181d,roughness:1}))}}
   fill(-hx+2.2,hx-2.2,fz-1.8,farZ+(v.id=='arena'?4:6),v.id=='arena'?.8:.86,.95);
   const roof=std({color:0x0b0c10,roughness:1,side:T.DoubleSide});add(plane(RW+90,RD+90,roof,0,houseY+3.5,fz-RD/2,0,PI/2));for(let z=fz-6;z>farZ-14;z-=9){const t=truss(RW+30,alu);t.scale.setScalar(1);t.position.set(0,houseY+1.5,z);add(t)}
   // scoreboard over the middle of the floor
   const cube=new T.Group();cube.position.set(0,houseY-(v.id=='arena'?4.4:6),fz-RD*.52);const cs=v.id=='arena'?7.2:7.5;cube.add(box(cs,cs*.55,cs,dark));const scr=canvasTex(512,288,(x,w,h)=>{x.fillStyle='#120608';x.fillRect(0,0,w,h);x.fillStyle='#ff5a3c';x.font='400 60px "Bowlby One",Impact,sans-serif';x.textAlign='center';x.fillText((name||'').toUpperCase(),w/2,130,470);x.fillStyle='#fff';x.font='600 36px Barlow,sans-serif';x.fillText('TONIGHT  •  SOLD OUT',w/2,200)});for(let i=0;i<4;i++){const p=plane(cs*.93,cs*.5,new T.MeshBasicMaterial({map:scr,color:new T.Color(1.3,1.3,1.3)}),Math.sin(i*PI/2)*cs*.505,0,Math.cos(i*PI/2)*cs*.505,i*PI/2);cube.add(p)}add(cube);X.cube=cube;X.cs=cs;
   // side screens by the stage
   for(const s of[-1,1])add(box(5.4,3.2,.2,dark,s*(v.w/2+5.2),4.5,fz+.5));
   const tw=box(3.4,1,2,dark,0,F+.6,farZ+9);add(tw);
  }
 }
 detail(v,X);backstage(v,X);tape(v,add);
 // dim coloured lamps on the floor at the sides of the bigger stages, so the drapes and amps never vanish
 if(big||v.id=='hall')for(const s of[-1,1]){const l=new T.PointLight(s>0?0x5a4cff:0xff5a3c,16,11,1.5);l.position.set(s*(v.w/2-.6),1.1,v.back*.3);add(l);const l2=new T.PointLight(0xff9a50,9,7,1.6);l2.position.set(s*(v.px+2.1),2.7,v.back*.5-.4);add(l2)}
 // a little light on the drummer, and a lamp on the side wall so no direction is pitch black
 {const l=new T.PointLight(0xffc890,big||v.id=='hall'?7:3.2,6,1.6);l.position.set(.9,riser+2,v.dz-1.7);add(l)}
 if(v.id=='pub'||v.id=='bar')for(const s of[-1,1])lamp(s*(RW/2-.45),F+2.15,.9,0xffa050,v.id=='pub'?5:15,v.id=='pub'?6:10);
 // which lamps throw real light: two from behind and two from the front sweep the stage, four sweep the crowd
 {const fr=fix.filter(f=>f.front&&!f.aim&&!f.tower),ba=fix.filter(f=>f.back&&!f.up),n=ba.length,S=[ba[0],ba[n-1],fr[Math.min(1,fr.length>4?1:0)],fr[fr.length-(fr.length>4?2:1)]];S.forEach((f,i)=>{f.spot=i;if(big||v.id=='hall'){f.cone.scale.set(1.9,.62,1.9);f.wide=1.9}});const B=ba.filter(f=>f.spot==null);for(let i=0;i<4;i++){const f=B[Math.floor((i+.5)*B.length/4)];if(f&&f.beam==null)f.beam=i}}
 // choose detail by distance
 people.sort((a,b)=>a.d-b.d);const n0=Math.round(v.near*quality),n1=n0+Math.round(v.mid*quality);people.forEach((p,i)=>{p.lod=i<n0?0:i<n1?1:2;if(v.id=='pub'||v.id=='bar')p.lod=i<n0?0:1;p.a=Math.min(1,Math.max(0,R(0,1)*.75+.3*(1-i/people.length)));p.r=p.yaw??Math.atan2(-p.x*.75,-p.z)+R(-.13,.13);if(p.crew){p.a=0;p.tint??=[.05,.05,.06];p.s=1.04;if(p.d<14)p.lod=0}});
 // phone torches
 const ph=people.filter((p,i)=>!p.crew&&i%(v.cap>9000?8:6)==0&&v.cap>500),pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(ph.flatMap(p=>[p.x+R(-.1,.1),p.y+2.02,p.z+.2]),3));pg.setAttribute('s',new T.Float32BufferAttribute(ph.map(()=>Math.random()),1));
 U.ph=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},b:{value:0},i:{value:0},k:{value:1}},vertexShader:'attribute float s;uniform float t,b,i,k;varying float a;void main(){vec3 p=position;p.x+=sin(b*1.5708+s*.7)*.17;vec4 q=modelViewMatrix*vec4(p,1.);a=smoothstep(s*.8,s*.8+.2,i)*(.75+.25*sin(t*2.+s*50.));gl_PointSize=max(1.5,k*16./-q.z*(.7+s*.6));gl_Position=projectionMatrix*q;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.96,.88)*pow(max(0.,1.-d),1.6)*3.2*a,1.);}'});const pts=new T.Points(pg,U.ph);pts.frustumCulled=false;add(pts);
 if(quality>=1){wearAll(g);const d=U.dust=dust(v.w,v.back-fz+3,v.id=='pub'?2.5:4.2,(v.back+fz)/2-1);add(d)}
 return{group:g,people,fix,lamps,U,v,dispose(){U.feed?.rt.dispose();g.traverse(o=>{o.geometry?.dispose?.();for(const m of[].concat(o.material||[])){for(const k in m)if(m[k]?.isTexture&&m[k]!==flareT)m[k].dispose();m.dispose?.()}})}}
}
