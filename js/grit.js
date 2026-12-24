// Wear and dirt: stains, grain and scuffs laid over every surface, so nothing looks fresh out of the box.
import * as T from '../lib/three.module.js';
const R=(a,b)=>a+Math.random()*(b-a);
let pic;
// One repeating picture holds three kinds of wear: red is stains, green is grain, blue is scratches and scuffs.
function wearT(){if(pic)return pic;const N=512,layer=f=>{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';f(x);return x.getImageData(0,0,N,N).data};
 // drawn nine times over so the edges meet
 const all=(x,f)=>{for(const a of[-N,0,N])for(const b of[-N,0,N]){x.save();x.translate(a,b);f(x);x.restore()}};
 const A=layer(x=>{x.fillStyle='#8a8a8a';x.fillRect(0,0,N,N);for(let i=0;i<190;i++){const X=R(0,N),Y=R(0,N),r=R(8,120)*R(.4,1),k=Math.random()<.52?0:255,al=R(.05,.3);all(x,x=>{if(X<-r||Y<-r)return;const g=x.createRadialGradient(X,Y,r*.2,X,Y,r);g.addColorStop(0,`rgba(${k},${k},${k},${al})`);g.addColorStop(.75,`rgba(${k},${k},${k},${al*.6})`);g.addColorStop(1,`rgba(${k},${k},${k},0)`);x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)})}
  // drips and splashes
  for(let i=0;i<34;i++){const X=R(0,N),Y=R(0,N),l=R(14,110),w=R(1,4);all(x,x=>{x.fillStyle='rgba(0,0,0,.16)';x.fillRect(X,Y,w,l);x.beginPath();x.arc(X+w/2,Y+l,w*.9,0,7);x.fill()})}});
 const B=layer(x=>{const d=x.createImageData(N,N);for(let i=0;i<d.data.length;i+=4){d.data[i]=128+(Math.random()+Math.random()-1)*120;d.data[i+3]=255}x.putImageData(d,0,0);x.globalAlpha=.5;for(let i=0;i<5000;i++){const k=Math.random()<.5?40:215;x.fillStyle=`rgb(${k},0,0)`;x.fillRect(R(0,N),R(0,N),R(1,3),R(1,3))}});
 const C=layer(x=>{x.fillRect(0,0,N,N);x.lineCap='round';for(let i=0;i<230;i++){const X=R(0,N),Y=R(0,N),a=R(0,6.3),l=R(6,95)*R(.3,1),w=R(.5,1.7),al=R(.15,.8),k=R(-12,12);all(x,x=>{x.strokeStyle=`rgba(255,255,255,${al})`;x.lineWidth=w;x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo(X+Math.cos(a)*l/2+k,Y+Math.sin(a)*l/2+k,X+Math.cos(a)*l,Y+Math.sin(a)*l);x.stroke()})}for(let i=0;i<60;i++){const X=R(0,N),Y=R(0,N),r=R(3,16);all(x,x=>{for(let k=0;k<14;k++){x.fillStyle='rgba(255,255,255,.35)';x.fillRect(X+R(-r,r),Y+R(-r,r),R(1,3),1)}})}});
 const D=new Uint8Array(N*N*4);for(let i=0;i<D.length;i+=4){D[i]=A[i];D[i+1]=B[i];D[i+2]=C[i];D[i+3]=255}pic=new T.DataTexture(D,N,N);pic.wrapS=pic.wrapT=T.RepeatWrapping;pic.generateMipmaps=true;pic.minFilter=T.LinearMipmapLinearFilter;pic.magFilter=T.LinearFilter;pic.anisotropy=4;pic.needsUpdate=true;return pic}
// k: how worn. body: the pattern sticks to a moving person, and is fine like cloth.
export function wear(m,k=1,body=false){if(m.userData.wear)return m;m.userData.wear=1;const old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);s.uniforms.tWear={value:wearT()};s.uniforms.kWear={value:k};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vWn;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+(body?'vWp=position*3.;vWn=normal;':`vec4 wq=vec4(transformed,1.);vec3 wn=normal;
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
#endif
vWp=(modelMatrix*wq).xyz;vWn=mat3(modelMatrix)*wn;`));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tWear;uniform float kWear;varying vec3 vWp;varying vec3 vWn;vec3 wearK;')
   .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 a=abs(vWn);vec2 q=a.y>a.x&&a.y>a.z?vWp.xz:a.x>a.z?vWp.zy:vWp.xy;wearK=vec3(texture2D(tWear,q*.31).r*.62+texture2D(tWear,q.yx*.083+.37).r*.38,texture2D(tWear,q*1.9).g,texture2D(tWear,q*.67+.21).b);
diffuseColor.rgb*=mix(1.,clamp((.18+1.5*wearK.r)*(.72+.56*wearK.g),0.,1.7),kWear);diffuseColor.rgb+=(diffuseColor.rgb*.7+.022)*wearK.b*.8*kWear;}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*mix(1.,.6+.75*wearK.r,kWear)+.12*wearK.b*kWear,.06,1.);')};
 m.customProgramCacheKey=()=>'wear'+(body?1:0);m.needsUpdate=true;return m}
// every solid surface under a group
export function wearAll(g){g.traverse(o=>{for(const m of[].concat(o.material||[]))if(m.isMeshStandardMaterial&&!m.transparent&&!m.userData.clean)wear(m,m.metalness>.5?.55:.85)})}
// Dust and haze specks hanging in the light above the stage.
export function dust(w,d,h,z,n=300){const P=new Float32Array(n*3),S=new Float32Array(n);for(let i=0;i<n;i++){P[i*3]=R(-w/2,w/2);P[i*3+1]=R(.2,h);P[i*3+2]=z+R(-d/2,d/2);S[i]=Math.random()}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('s',new T.BufferAttribute(S,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},k:{value:1},c:{value:new T.Color(1,.8,.6)}},vertexShader:'attribute float s;uniform float t,k;varying float a;void main(){vec3 p=position;p.x+=sin(t*.13+s*40.)*.6+sin(t*.31+s*90.)*.15;p.y+=sin(t*.09+s*70.)*.5;p.z+=cos(t*.11+s*55.)*.5;vec4 q=modelViewMatrix*vec4(p,1.);a=(.25+.75*pow(.5+.5*sin(t*(.4+s)+s*60.),3.))*smoothstep(.25,1.,-q.z)*smoothstep(9.,3.,-q.z);gl_PointSize=clamp(k*(5.+6.*s*s)/max(.3,-q.z),1.,k*7.);gl_Position=projectionMatrix*q;}',fragmentShader:'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*a*.17*smoothstep(1.,.1,d),1.);}'});
 const p=new T.Points(g,m);p.frustumCulled=false;return p}
