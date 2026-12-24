// People: loads the Rocketbox characters, poses them with mocap plus inverse kinematics,
// and bakes the crowd's moves into textures so thousands can be drawn at once.
import * as T from '../lib/three.module.js';
import {bytes,url} from './pack.js';
import {wear} from './grit.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
let man;const clips={},bins={};
const tl=new T.TextureLoader();
export const tex=(u,srgb=true,rep)=>{const t=tl.load(url(u));if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t};
const texWait=(u,srgb=true)=>new Promise((r,j)=>tl.load(url(u),t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=8;r(t)},undefined,()=>j(new Error('Could not load '+u))));
export async function loadManifest(){man=JSON.parse(new TextDecoder().decode(bytes('people/people.json')));return man}
export async function loadClips(ids){await Promise.all(ids.map(async id=>{if(!clips[id])clips[id]=new Int16Array(bytes(`people/clip_${id}.bin`))}))}
async function geo(id,lod=0){
 const c=man.chars[id];bins[id]??=bytes(`people/${id}.bin`);const b=bins[id],o=c.off,g=new T.BufferGeometry(),n=c.nv;
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(b,o.pos,n*3),3));
 g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b,o.nor,n*3),3,true));
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(b,o.uv,n*2),2));
 g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(b,o.ji,n*4),4));
 g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(b,o.we,n*4),4,true));
 g.setIndex(new T.BufferAttribute(new Uint16Array(b,lod?o.i1:o.i0,lod?c.n1:c.n0),1));
 (lod?c.g1:c.g0).forEach((x,i)=>g.addGroup(x.s,x.c,i));return g}

const tmp={a:V(),b:V(),c:V(),x:V(),y:V(),z:V(),f:V(),q:Q(),q2:Q(),m:new T.Matrix4()};
const basis=(x,y,z,q)=>q.setFromRotationMatrix(tmp.m.makeBasis(x,y,z));
export class Rig{
 constructor(id){this.id=id;const c=man.chars[id];this.root=new T.Group();this.b={};this.list=c.bones.map((d,i)=>{const b=new T.Bone();b.name=d.n;b.position.fromArray(d.t);b.quaternion.fromArray(d.r);b.rest=b.quaternion.clone();b.rp=b.position.clone();(d.p<0?this.root:this.list0[d.p]).add(b);(this.list0??=[])[i]=b;this.b[d.n]=b;return b});
  this.core=man.core.map(n=>this.b[n]);this.inv=c.ib.map(m=>new T.Matrix4().fromArray(m));this.root.updateMatrixWorld(true)}
 reset(){for(const b of this.list){b.quaternion.copy(b.rest);b.position.copy(b.rp)}}
 // play a mocap clip; w blends over the current pose
 clip(id,t,w=1){const c=man.clips[id],X=Math.floor(c.fps*.8),L=c.nf-X,f=((t*c.fps)%L+L)%L;this.frame(id,f,w);if(f<X)this.frame(id,f+L,w>=1?1-f/X:w*(1-f/X))}
 // a move cut to repeat exactly, such as a walk; ph counts repeats
 cycle(id,ph,w=1){this.frame(id,(ph-Math.floor(ph))*man.clips[id].nf,w,1)}
 frame(id,f,w,wrap){const c=man.clips[id],d=clips[id],n=this.core.length,st=n*4+3;{const i=Math.min(Math.floor(f),c.nf-1),u=f-i,j=i+1<c.nf?i+1:wrap?0:i,A=i*st,B=j*st;
   const r=this.b.Root;tmp.a.set((d[A]*(1-u)+d[B]*u)/1e4,(d[A+1]*(1-u)+d[B+1]*u)/1e4,(d[A+2]*(1-u)+d[B+2]*u)/1e4);tmp.a.y+=r.rp.y-.895;r.position.lerp(tmp.a,w);
   for(let k=0;k<n;k++){const p=A+3+k*4,q=B+3+k*4;tmp.q.set(d[p],d[p+1],d[p+2],d[p+3]).normalize();tmp.q2.set(d[q],d[q+1],d[q+2],d[q+3]).normalize();tmp.q.slerp(tmp.q2,u);this.core[k].quaternion.slerp(tmp.q,w)}}}
 update(){this.root.updateMatrixWorld(true)}
 pos(n,o=V()){return o.setFromMatrixPosition(this.b[n].matrixWorld)}
 setWorld(b,q){b.parent.matrixWorld.decompose(tmp.a,tmp.q2,tmp.b);b.quaternion.copy(tmp.q2.invert().multiply(q))}
 // add a world-space rotation to a bone
 turn(n,axis,a){const b=this.b[n];b.matrixWorld.decompose(tmp.a,tmp.q,tmp.b);tmp.q.premultiply(new T.Quaternion().setFromAxisAngle(axis,a));const q=tmp.q.clone();this.setWorld(b,q);b.updateMatrixWorld(true)}
 // two-bone reach. s: 'L'|'R'. arm: upper/fore/hand, leg: thigh/calf/foot
 reach(s,arm,target,pole,fingers,palm){
  const U=this.b[s+(arm?'UpperArm':'Thigh')],F=this.b[s+(arm?'Forearm':'Calf')],H=this.b[s+(arm?'Hand':'Foot')];
  const a=F.rp.x,b=H.rp.x,S=this.pos(U.name,V()),d=target.clone().sub(S);let L=d.length();d.normalize();L=Math.min(L,(a+b)*.998);
  const hq=Q();if(!fingers)H.matrixWorld.decompose(tmp.a,hq,tmp.b);
  const ca=(a*a+L*L-b*b)/(2*a*L),sa=Math.sqrt(Math.max(0,1-ca*ca)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  const x=d.clone().multiplyScalar(ca).addScaledVector(p,sa),E=S.clone().addScaledVector(x,a),f=S.addScaledVector(d,L).sub(E).normalize();
  const z=V().crossVectors(x,f).negate();if(z.lengthSq()<1e-8)z.crossVectors(p,d);z.normalize();
  const q=Q();basis(x,V().crossVectors(z,x),z,q);this.setWorld(U,q);U.updateMatrixWorld(true);
  basis(f,V().crossVectors(z,f),z,q);
  if(fingers){const X=fingers.clone().normalize(),Y=palm.clone().addScaledVector(X,-palm.dot(X)).normalize();basis(X,Y,V().crossVectors(X,Y),hq);
   // share the wrist twist with the forearm
   const n=q.clone().multiply(H.rest),r=n.invert().multiply(hq);let tw=2*Math.atan2(r.x,r.w);if(tw>Math.PI)tw-=2*Math.PI;if(tw<-Math.PI)tw+=2*Math.PI;q.multiply(tmp.q.setFromAxisAngle(tmp.x.set(1,0,0),T.MathUtils.clamp(tw,-2.2,2.2)*.5))}
  this.setWorld(F,q);F.updateMatrixWorld(true);this.setWorld(H,hq);H.updateMatrixWorld(true)}
 curl(s,c,thumb=.3){const z=tmp.z.set(0,0,1);for(let i=1;i<5;i++)for(let j=0;j<3;j++){const b=this.b[s+'Finger'+i+(j||'')];if(!b)continue;const a=Array.isArray(c)?c[i-1]:c;b.quaternion.copy(b.rest).multiply(tmp.q.setFromAxisAngle(z,a*(j==0?.75:1)))}
  for(let j=0;j<3;j++){const b=this.b[s+'Finger0'+(j||'')];if(b)b.quaternion.copy(b.rest).multiply(tmp.q.setFromAxisAngle(z,thumb*(j?1:.4)))}}
 // drop the hips and keep the feet planted
 dip(y,sx=0,fwd){const L=this.pos('LFoot',V()),R=this.pos('RFoot',V());const o=tmp.f.set(sx,-y,0);const r=this.b.Root;r.position.x+=o.x;r.position.y+=o.y;r.updateMatrixWorld(true);this.reach('L',0,L,fwd);this.reach('R',0,R,fwd)}
 jaw(a){const b=this.b.MJaw;b.quaternion.copy(b.rest).multiply(tmp.q.setFromAxisAngle(tmp.z.set(0,0,1),a))}
}
export const stride=id=>man.clips[id].stride;
export async function bandMember(id,rough=1){
 const rig=new Rig(id),g=await geo(id),c=man.chars[id];
 const [bc,bn,br,hc,hn,hr,op]=await Promise.all([texWait(`people/${id}_body_color.jpg`),texWait(`people/${id}_body_normal.jpg`,false),texWait(`people/${id}_body_rough.jpg`,false),texWait(`people/${id}_head_color.jpg`),texWait(`people/${id}_head_normal.jpg`,false),texWait(`people/${id}_head_rough.jpg`,false),c.g0.some(x=>x.m=='opacity')?texWait(`people/${id}_opacity.webp`):null]);
 const M={body:new T.MeshStandardMaterial({map:bc,normalMap:bn,roughnessMap:br,roughness:1}),head:new T.MeshStandardMaterial({map:hc,normalMap:hn,roughnessMap:hr,roughness:.95}),opacity:new T.MeshStandardMaterial({map:op,transparent:true,alphaTest:.12,side:T.DoubleSide,roughness:.65})};
 wear(M.body,.5,true);const mesh=new T.SkinnedMesh(g,c.g0.map(x=>M[x.m]));mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.bind(new T.Skeleton(rig.list,rig.inv),new T.Matrix4());rig.root.add(mesh);rig.mesh=mesh;rig.mats=M;return rig}

// ---------- crowd ----------
export const MOVES={idle:{n:60,sec:6},nod:{n:32,beats:2},clap:{n:24,beats:1},pump:{n:24,beats:1},jump:{n:24,beats:1},sway:{n:48,beats:4},cheer:{n:60,sec:4},groove:{n:80,sec:8},film:{n:32,beats:4},high:{n:24,beats:2},talk:{n:88,sec:11},phone:{n:44,sec:8},arms:{n:32,sec:8}};export const FARMOVES=10;
{let r=0,i=0;for(const k in MOVES){MOVES[k].row=r;MOVES[k].i=i++;r+=MOVES[k].n}MOVES.rows=r}
Object.defineProperty(MOVES,'rows',{enumerable:false});
export const MOVE_IDS=Object.keys(MOVES);
const F=V(0,0,1),UP=V(0,1,0),side=V(1,0,0);
function poseCrowd(r,m,u,sx,seed){ // u: 0..1 through the loop, facing +Z, character's left is +X
 const f=sx=='f'?'f':'m',P=Math.PI*2;r.reset();r.root.position.set(0,0,0);
 const beatDip=(b,a)=>{const x=(b%1);return a*(.5+.5*Math.cos(x*P))};
 const L=(x,y,z)=>V(x,y,z),dn=V(.6,-1,-.2),dnR=V(-.6,-1,-.2);
 const base=(a=1)=>r.clip(f+(seed%2?'_idle_neutral_01':'_idle_neutral_03'),u*2*a);
 if(m=='idle'){r.clip(f+(seed%2?'_idle_neutral_01':'_idle_neutral_03'),u*(man.clips[f+(seed%2?'_idle_neutral_01':'_idle_neutral_03')].nf/15-.8));r.update();return}
 if(m=='cheer'){const c=f+(seed%2?'_cheer_01':'_cheer_03'),d=man.clips[c].nf/15-.8;r.clip(c,u*Math.min(d,4));r.update();r.jaw(.3);r.update();return}
 if(m=='talk'){r.clip(f+'_gestic_talk_relaxed_01',u*11);r.update();return}
 if(m=='phone'){r.clip(f+'_cell_phone_textmessage',u*8);r.update();return}
 if(m=='arms'){r.clip(f+'_idle_neutral_03',u*8);r.update();r.reach('R',1,L(.04,1.2,.235),L(-1,-.8,-.1),V(1,.2,-.3),V(0,.1,-1));r.reach('L',1,L(-.05,1.155,.25),L(1,-.8,-.1),V(-1,.12,-.42),V(0,-.1,-1));r.curl('L',.5);r.curl('R',.5);r.update();return}
 if(m=='groove'){r.clip(f+(seed%2?'_dancing_neutral':'_dancing_cool'),u*8);r.update();return}
 base(0);r.update();const B=u*MOVES[m].beats;
 const nod=(a,k=1)=>{const x=a*(.5+.5*Math.cos(B*P*k));r.turn('Spine1',side,x*.35);r.turn('Neck',side,x*.5);r.turn('Head',side,x*.6)};
 if(m=='nod'){r.dip(beatDip(B,.035),Math.sin(B*Math.PI)*.03,F);nod(.32)}
 if(m=='clap'){r.dip(beatDip(B,.04),0,F);nod(.15);const o=.16*(.5-.5*Math.cos(B*P)),y=seed%3?1.32:1.72,z=seed%3?.36:.3;r.reach('L',1,L(.035+o,y,z),dn,V(-.25,1,.35),V(-1,0,0));r.reach('R',1,L(-.035-o,y,z),dnR,V(.25,1,.35),V(1,0,0));r.jaw(.1)}
 if(m=='pump'){r.dip(beatDip(B,.05),0,F);nod(.2);const x=.5+.5*Math.cos(B*P),R=seed%2?'R':'L',s=seed%2?-1:1;r.reach(R,1,L(s*(.26+x*.05),1.98-x*.2,.12+x*.16),V(s,-.4,-.3),V(0,1,.12+x*.25),V(-s*.3,0,1));r.curl(R,1.35,.7);r.jaw(.22*x)}
 if(m=='jump'){const x=B%1,h=Math.max(0,Math.sin(x*Math.PI))*.2;r.b.Root.position.y+=h;r.update();const lf=V(),rf=V();if(h<.03)r.dip(.07*(1-h/.03),0,F);for(const [s,k] of[['L',1],['R',-1]]){r.reach(s,1,L(k*(.24+.04*x),1.92+h*.7,.14),V(k,-.3,-.2),V(k*.12,1,.1),V(0,0,1));r.curl(s,.25)}r.turn('Head',side,-.12);r.jaw(.3)}
 if(m=='sway'){const s=Math.sin(B/4*P);r.dip(.02,s*.06,F);r.turn('Spine1',F,-s*.09);r.update();for(const [q,k] of[['L',1],['R',-1]]){r.reach(q,1,L(k*.22+s*.2,1.96,.12),V(k,-.3,-.2),V(k*.05+s*.3,1,.05),V(0,0,1));r.curl(q,.15)}}
 if(m=='film'){r.dip(beatDip(B,.012),0,F);r.reach('R',1,L(-.1,1.62,.36),dnR,V(.35,1,0),V(.2,-.1,1));r.reach('L',1,L(.06,1.6,.36),dn,V(-.35,1,0),V(-.2,-.1,1));r.curl('L',.7);r.curl('R',.7)}
 if(m=='high'){const s=.5+.5*Math.cos(B*P);r.dip(beatDip(B,.045),0,F);nod(.2);for(const [q,k] of[['L',1],['R',-1]]){r.reach(q,1,L(k*(.2-.0*s),1.92-.13*s,.16+.1*s),V(k,-.3,-.2),V(0,1,.1+.4*s),V(0,0,1));r.curl(q,q=='R'?.1:1.2,.6)}r.jaw(.2)}
 r.update()}
// Where someone is in their move. Nobody is exactly on the beat: each person runs a little early or late and drifts,
// people further back hear it later, and jumpers sit a beat out now and then and jump higher or lower than their neighbours.
const SYNC=`
float h1(float x){return fract(sin(x*78.233+1.7)*43758.5453);}
float when(vec4 m,float mv,float bp,float d,out float up){up=0.;if(m.w<.5)return fract(uTime/m.z+bp);int k=int(mv+.5);
 float a=h1(bp*7.1+.3),b=h1(bp*13.7+.9),c=h1(bp*29.3+.1);
 float x=uBeat+((a+b-1.)*.3+.07*sin(uBeat*(.11+.23*c)+a*40.))*(k==2?.32:k==5?1.7:1.)-min(d,70.)*.0024;
 if(k==4){float n=floor(x),f=x-n;if(h1(n*1.37+bp*91.)<.07+.36*c*c||(b>.8&&fract(n*.5)>.25))f=0.;up=(1.25*a-.55)*.2*sin(f*3.14159);return f;}
 return fract(x/m.z);}`;
const CV=`
uniform sampler2D uPose;uniform float uTime,uBeat;uniform vec4 uMv[${MOVE_IDS.length}];
attribute vec4 iPos;attribute vec4 iAnim;attribute vec4 iLook;
#ifdef FAR
#define NI 2
#else
#define NI 4
#endif
mat4 bm(float b,int row){int x=int(b)*3;vec4 a=texelFetch(uPose,ivec2(x,row),0),c=texelFetch(uPose,ivec2(x+1,row),0),d=texelFetch(uPose,ivec2(x+2,row),0);return transpose(mat4(a,c,d,vec4(0,0,0,1)));}
${SYNC}
mat4 pose(float mv,float bp,float d,out float up){vec4 m=uMv[int(mv)];float u=when(m,mv,bp,d,up)*m.y;int i=int(u);
 mat4 r=mat4(0.);
 #ifndef FAR
 int j=int(mod(float(i+1),m.y));float f=fract(u);
 #endif
 for(int k=0;k<NI;k++){float w=aW[k];
 #ifdef FAR
 w/=max(.001,aW.x+aW.y);
 #endif
 if(w<=0.)continue;
 #ifdef FAR
 r+=w*bm(aJ[k],int(m.x)+i);
 #else
 r+=w*((1.-f)*bm(aJ[k],int(m.x)+i)+f*bm(aJ[k],int(m.x)+j));
 #endif
 }return r;}
varying vec2 vUv;varying vec3 vN,vW;varying vec4 vL;varying float vH;
void main(){float bl=smoothstep(0.,.55,uTime-iAnim.z);float bp=iAnim.w;
 float far=length(iPos.xz),up,u2=0.;mat4 M=pose(iAnim.y,bp,far,up);if(bl<1.){M=M*bl+pose(iAnim.x,bp,far,u2)*(1.-bl);up=mix(u2,up,bl);}
 vec4 p=M*vec4(position,1.);vec3 n=mat3(M)*normal;vH=p.y;p.xyz*=iLook.w;float yw=iPos.w+(uMv[int(iAnim.y)].w>.5?.1*sin(uBeat*.37+bp*50.):0.),c=cos(yw),s=sin(yw);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
 vec3 w=R*p.xyz+iPos.xyz;w.y+=up;vN=R*n;vW=w;vUv=uv;vL=iLook;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const LIGHT=`
float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float wear(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
vec3 dress(vec3 a,vec3 t){float g=dot(a,vec3(.3,.55,.15));float skin=smoothstep(.012,.05,a.g-a.b)*smoothstep(.36,.46,a.g/max(a.r,.001))*(1.-smoothstep(.8,.92,a.g/max(a.r,.001)))*smoothstep(.02,.07,a.r);vec3 c=mix(vec3(g),a,.4)*t*1.35;return mix(c,a,skin);}
uniform vec3 uWash,uBack,uAmb,uFogC,uSide;uniform vec3 uBmP[4],uBmD[4],uBmC[4];uniform vec2 uBmA[4];uniform float uFogD,uReach;uniform vec3 uEye;
vec3 lit(vec3 a,vec3 N,vec3 W,float h){float d=length(W.xz);float near=uReach/(uReach+d*d*.12);
 vec3 toS=normalize(vec3(-W.x*.6,3.2,-W.z+1.));vec3 L=uAmb*(.55+.45*N.y);
 L+=uWash*near*(pow(max(dot(N,toS)*.85+.15,0.),1.6)*1.25+.03);
 // people beside the stage catch the light spilling off it
 L+=uSide*smoothstep(-2.6,-.9,W.z)*(.18+max(dot(N,normalize(vec3(-W.x,1.4,.2-W.z))),0.));
 vec3 up=normalize(vec3(.35,1.,-.75)),v=normalize(uEye-W);float rim=pow(clamp(1.-dot(N,v),0.,1.),2.5);
 L+=uBack*(max(dot(N,up),0.)*.55+rim*max(N.y*.6+.5,0.)*.9);
 // the four sweeping lamps
 for(int i=0;i<4;i++){vec3 q=W-uBmP[i];float l=length(q)+.001;q/=l;L+=uBmC[i]*smoothstep(uBmA[i].y,uBmA[i].x,dot(q,uBmD[i]))*(.3+.9*max(dot(N,-q),0.));}
 L*=mix(.28,1.,smoothstep(.5,1.45,h));return a*L;}
vec3 haze(vec3 c,vec3 W){float d=length(uEye-W);return mix(uFogC,c,exp(-d*uFogD));}`;
const CF=`uniform sampler2D map;uniform float uCloth,uPhones,uCut;varying vec2 vUv;varying vec3 vN,vW;varying vec4 vL;varying float vH;${LIGHT}
void main(){vec4 t=texture2D(map,vUv);if(t.a<uCut)discard;vec3 a=t.rgb;
 if(uCloth>.5&&vL.x<.999){float g=dot(a,vec3(.3,.55,.15));a=dress(a,vL.xyz);float g2=wear(vUv*vec2(230.,230.)+vL.xy*9.);a*=.88+.24*g2;a*=mix(.72,1.,smoothstep(.0,.55,vH+.25*wear(vUv*17.+vL.yz*7.)));}
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 c=haze(lit(a,N,vW,vH),vW);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const SV=`uniform float uTime,uBeat;uniform vec4 uMv[${MOVE_IDS.length}];attribute vec4 iPos,iAnim,iLook;attribute float iChar;varying vec2 vUv;varying vec3 vW;varying vec3 vT;varying float vH,vPh;
uniform float uCols,uRows,uPhones;${SYNC}
void main(){float bl=step(.3+fract(iAnim.w*13.)*.3,uTime-iAnim.z);float mv=mix(iAnim.x,iAnim.y,bl);vec4 m=uMv[int(mv)];float up,u=when(m,mv,iAnim.w,length(iPos.xz),up);float fr=floor(u*6.);
 float cell=iChar*50.+mv*0.+floor(mv+.5)*0.;float idx=(iChar*10.+mv)*6.+fr;vec2 c=vec2(mod(idx,uCols),floor(idx/uCols));
 vec2 q=position.xy+.5;float flip=step(.5,fract(iAnim.w*31.));q.x=mix(q.x,1.-q.x,flip);vUv=(c+vec2(q.x*.96+.02,q.y))/vec2(uCols,uRows);
 float s=iLook.w;vec3 P=iPos.xyz;vec3 to=normalize(vec3(cameraPosition.x-P.x,0.,cameraPosition.z-P.z));vec3 r=vec3(to.z,0.,-to.x);
 vH=(position.y+.5)*2.35;P+=r*position.x*1.175*s;P.y+=vH*s+up;vW=P;vT=iLook.xyz;vPh=0.;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const SF=`uniform sampler2D map;varying vec2 vUv;varying vec3 vW,vT;varying float vH,vPh;${LIGHT}
void main(){vec4 t=texture2D(map,vUv);if(t.a<.5)discard;vec3 a=t.rgb/max(t.a,.01);float cloth=(1.-smoothstep(1.5,1.62,vH))*step(.85,vH);a=mix(a,dress(a,vT),cloth);
 vec3 N=normalize(vec3(-vW.x*.02,.45,1.));vec3 c=haze(lit(a,N,vW,vH),vW);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const pickHue=()=>[.0,.03,.06,.1,.55,.6,.63,.68,.93][Math.floor(Math.random()*9)];
export class Crowd{
 constructor(){this.U={uTime:{value:0},uBeat:{value:0},uWash:{value:new T.Color(1,.8,.6)},uBack:{value:new T.Color(.2,.2,.3)},uAmb:{value:new T.Color(.05,.05,.06)},uSide:{value:new T.Color(.2,.15,.1)},uFogC:{value:new T.Color(0,0,0)},uFogD:{value:.01},uReach:{value:30},uEye:{value:V()},uPhones:{value:0},uBmP:{value:[V(),V(),V(),V()]},uBmD:{value:[V(0,-1,0),V(0,-1,0),V(0,-1,0),V(0,-1,0)]},uBmC:{value:[0,1,2,3].map(()=>new T.Color(0,0,0))},uBmA:{value:[0,1,2,3].map(()=>new T.Vector2(.99,.98))},uMv:{value:MOVE_IDS.map(k=>new T.Vector4(MOVES[k].row,MOVES[k].n,MOVES[k].beats||MOVES[k].sec,MOVES[k].beats?1:0))}};this.group=new T.Group();this.ch=[];this.people=[]}
 async load(ids,prog=()=>{}){
  const far=await new Promise((r,j)=>tl.load('crowd/far.webp',r,undefined,()=>j(new Error('The distant crowd could not be loaded. Check your connection and reload.'))));far.colorSpace=T.SRGBColorSpace;far.premultiplyAlpha=true;far.generateMipmaps=false;far.minFilter=T.LinearFilter;this.sheet={map:far,cols:24,rows:30};
  await loadClips(ids.some(i=>i[0]=='F')?['m_idle_neutral_01','m_idle_neutral_03','f_idle_neutral_01','f_idle_neutral_03','m_cheer_01','m_cheer_03','f_cheer_01','f_cheer_03','m_dancing_neutral','m_dancing_cool','f_dancing_cool','f_dancing_neutral','m_gestic_talk_relaxed_01','f_gestic_talk_relaxed_01','m_cell_phone_textmessage','f_cell_phone_textmessage']:[]);
  const rows=MOVES.rows;
  for(let q=0;q<ids.length;q++){const id=ids[q],r=new Rig(id),nb=r.list.length,W=nb*3,d=new Uint16Array(W*rows*4),h=T.DataUtils.toHalfFloat,m=new T.Matrix4();
   for(const k of MOVE_IDS){const mv=MOVES[k];for(let i=0;i<mv.n;i++){poseCrowd(r,k,i/mv.n,id[0]=='F'?'f':'m',q);let o=(mv.row+i)*W*4;for(let b=0;b<nb;b++){m.multiplyMatrices(r.list[b].matrixWorld,r.inv[b]);const e=m.elements;for(let c=0;c<3;c++){d[o++]=h(e[c]);d[o++]=h(e[4+c]);d[o++]=h(e[8+c]);d[o++]=h(e[12+c])}}}}
   const pose=new T.DataTexture(d,W,rows,T.RGBAFormat,T.HalfFloatType);pose.needsUpdate=true;
   const c=man.chars[id];const [body,head,op]=await Promise.all([texWait(`people/${id}_body_color.jpg`),texWait(`people/${id}_head_color.jpg`),c.g0.some(x=>x.m=='opacity')?texWait(`people/${id}_opacity.webp`):null]);
   const mat=(k,far)=>new T.ShaderMaterial({vertexShader:CV.replace('attribute vec4 iPos;','attribute vec4 aJ,aW;attribute vec4 iPos;'),fragmentShader:CF,defines:far?{FAR:1}:{},side:k=='opacity'?T.DoubleSide:T.FrontSide,uniforms:{...this.U,uPose:{value:pose},map:{value:k=='body'?body:k=='head'?head:op},uCloth:{value:k=='body'?1:0},uCut:{value:k=='opacity'?.35:0}}});
   const G=[await geo(id,0),await geo(id,1)];for(const g of G){g.setAttribute('aJ',g.attributes.skinIndex);g.setAttribute('aW',g.attributes.skinWeight);g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight')}
   this.ch.push({id,G,M:[c.g0.map(x=>mat(x.m,0)),c.g1.map(x=>mat(x.m,1))],meshes:[]});prog((q+1)/ids.length);await new Promise(r=>setTimeout(r))}
 }
 inst(g,list,char){const n=list.length,ig=new T.InstancedBufferGeometry();ig.index=g.index;for(const k in g.attributes)ig.setAttribute(k,g.attributes[k]);ig.groups=g.groups;ig.instanceCount=n;
  const P=new Float32Array(n*4),A=new Float32Array(n*4),L=new Float32Array(n*4);
  list.forEach((p,i)=>{P.set([p.x,p.y,p.z,p.r],i*4);A.set([p.mv,p.mv,-9,p.ph],i*4);L.set([...p.tint,p.s],i*4);p.A=null;p.i=i});
  ig.setAttribute('iPos',new T.InstancedBufferAttribute(P,4));const a=new T.InstancedBufferAttribute(A,4);a.setUsage(T.DynamicDrawUsage);ig.setAttribute('iAnim',a);ig.setAttribute('iLook',new T.InstancedBufferAttribute(L,4));
  if(char)ig.setAttribute('iChar',new T.InstancedBufferAttribute(new Float32Array(list.map(p=>p.c)),1));list.forEach(p=>p.A=a);return ig}
 // Build tool only (?test, G.bake()): draws every character and move to the sheet of small pictures saved as crowd/far.webp.
 // The game loads that file, because drawing 720 pictures when a big venue opens is a lot to ask of some graphics chips.
 bake(ren){const n=this.ch.length*60,cols=24,rows=Math.ceil(n/cols),cw=64,chh=128,rt=new T.WebGLRenderTarget(cols*cw,rows*chh,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter});
  const sc=new T.Scene(),cam=new T.OrthographicCamera(-.5875,.5875,2.35,0,.1,20);cam.position.set(0,.5,8);cam.lookAt(0,0,0);cam.position.set(0,0,8);cam.rotation.set(0,0,0);cam.updateMatrixWorld();
  const S={};for(const k in this.U){const v=this.U[k].value;S[k]=v?.clone?v.clone():v}
  this.U.uWash.value.setRGB(0,0,0);this.U.uBack.value.setRGB(0,0,0);this.U.uAmb.value.setRGB(1.25,1.25,1.25);this.U.uFogD.value=0;
  const tm=ren.toneMapping,old=ren.getRenderTarget(),cc=ren.getClearColor(new T.Color()),ca=ren.getClearAlpha(),ac=ren.autoClear;ren.toneMapping=T.NoToneMapping;ren.setRenderTarget(rt);ren.setClearColor(0,0);ren.clear();ren.autoClear=false;
  const ids=MOVE_IDS.slice(0,FARMOVES);this.ch.forEach((c,q)=>{const p={x:0,y:0,z:0,r:0,mv:0,ph:0,tint:[1,1,1],s:1},g=this.inst(c.G[0],[p]),me=new T.Mesh(g,c.M[0]);me.frustumCulled=false;sc.add(me);
   ids.forEach((k,mi)=>{for(let f=0;f<6;f++){const i=(q*10+mi)*6+f;p.A.array.set([mi,mi,-9,0]);p.A.needsUpdate=true;const m=MOVES[k];this.U.uTime.value=(m.sec||0)*(f+.5)/6;this.U.uBeat.value=(m.beats||0)*(f+.5)/6;rt.viewport.set(i%cols*cw,Math.floor(i/cols)*chh,cw,chh);rt.scissor.copy(rt.viewport);rt.scissorTest=true;ren.setRenderTarget(rt);ren.render(sc,cam)}});sc.remove(me);g.dispose()});
  rt.scissorTest=false;rt.viewport.set(0,0,rt.width,rt.height);ren.setRenderTarget(old);ren.toneMapping=tm;ren.setClearColor(cc,ca);ren.autoClear=ac;
  for(const k in S)if(S[k]!==undefined){if(this.U[k].value?.copy&&k!='uMv')this.U[k].value.copy(S[k]);else if(k!='uMv')this.U[k].value=S[k]}
  return{rt,cols,rows}}
 // people: [{x,y,z,r,lod}] ; lod 0 close, 1 mid, 2 picture
 place(people,ren){this.clear();this.people=people;const n=this.ch.length;people.forEach((p,i)=>{if(p.c==null){const near=people.slice(Math.max(0,i-60),i).filter(o=>(o.x-p.x)**2+(o.z-p.z)**2<4.5).map(o=>o.c);let c;for(let t=0;t<14;t++){c=Math.floor(Math.random()*n);if(!near.includes(c))break}p.c=c}p.mv??=p.side?MOVES[p.side].i:0;p.ph??=Math.random();p.s??=.94+Math.random()*.12;p.a??=Math.random();if(!p.tint){const h=pickHue(),c=new T.Color().setHSL(h,Math.random()<.5?.05:.1+.28*Math.random(),.16+Math.random()**1.4*.6);p.tint=[c.r+.08,c.g+.08,c.b+.08]}});
  for(let l=0;l<2;l++)this.ch.forEach((c,q)=>{const L=people.filter(p=>p.lod==l&&p.c==q);if(!L.length)return;const m=new T.Mesh(this.inst(c.G[l],L),c.M[l]);m.frustumCulled=false;this.group.add(m)});
  const L=people.filter(p=>p.lod==2);if(L.length){const s=this.sheet;this.sm??=new T.ShaderMaterial({vertexShader:SV,fragmentShader:SF,side:T.DoubleSide,uniforms:{...this.U,map:{value:s.map},uCols:{value:s.cols},uRows:{value:s.rows}}});const m=new T.Mesh(this.inst(new T.PlaneGeometry(1,1),L,1),this.sm);m.frustumCulled=false;this.group.add(m)}}
 clear(){for(const m of[...this.group.children]){this.group.remove(m);m.geometry.dispose()}}
 set(p,mv,t){const i=MOVES[mv].i;if(p.mv==i)return;const a=p.A.array,o=p.i*4;a[o]=p.mv;a[o+1]=i;a[o+2]=t;p.mv=i;p.A.needsUpdate=true}
}
