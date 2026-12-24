// The festival field: dusk sky, a grass slope full of people, delay towers, a mixing tent, flags, food stalls and a big wheel.
import * as T from '../lib/three.module.js';
import * as G from './gear.js';
const PI=Math.PI,{box,cyl,rod,canvasTex,noise}=G,R=(a,b)=>a+Math.random()*(b-a);
const std=o=>new T.MeshStandardMaterial(o),glow=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)});
const NOISE='float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}';
export const FIELD={far:-152,mix:[-43,5.2,4.2],towers:[[-25,-58],[25,-58],[-34,-104],[34,-104]]};
// flat in front of the stage, then a gentle hill so the back rows can see (and be seen)
const rise=z=>{const d=Math.max(0,-z-42);return d<30?d*d/30*.045:(d-15)*.09};
export function field(v,{add,put,truss,alu,dark,lampHead,F,U}){
 const fz=v.front,ground=(x,z)=>F+rise(z)+Math.max(0,Math.abs(x)-70)*.05;v.ground=ground;
 // ---- sky ----
 U.sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform float t;'+NOISE+`void main(){vec3 n=normalize(d);float h=max(n.y,0.),w=pow(max(0.,-n.z*.5+.5),1.5);
 vec3 c=mix(vec3(.011,.016,.042),vec3(.0025,.0035,.011),smoothstep(0.,.55,h));
 c+=vec3(.36,.105,.028)*exp(-h*15.)*w*.62+vec3(.17,.035,.055)*exp(-h*6.5)*w*.42+vec3(.02,.022,.05)*exp(-h*3.)*w;
 vec2 q=n.xz/(h+.12);float cl=ns(q*vec2(.75,1.7)+t*.006)*.6+ns(q*vec2(2.1,4.3)-t*.004)*.3+ns(q*vec2(5.,9.))*.1;cl=smoothstep(.5,.82,cl)*smoothstep(0.,.1,h)*(1.-smoothstep(.5,.85,h));
 c=mix(c,vec3(.13,.043,.04)*exp(-h*4.5)*w+vec3(.006,.007,.013),cl*.8);
 vec2 g=vec2(atan(n.x,n.z+1e-5)*70.,n.y*110.);vec2 k=floor(g);float s=hs(k);vec2 o=fract(g)-.5-(vec2(hs(k+3.),hs(k+7.))-.5)*.6;c+=vec3(.8,.88,1.)*step(.955,s)*smoothstep(.17,.0,length(o))*smoothstep(.06,.4,h)*(1.-cl)*(.25+.75*hs(k+11.))*(.8+.2*sin(t*3.+s*400.))*.55;
 vec3 m=normalize(vec3(-.55,.42,-.72));float a=dot(n,m);c+=vec3(.9,.92,.86)*smoothstep(.99965,.99975,a)*.9+vec3(.12,.14,.2)*exp((a-1.)*900.)*.4;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});const dome=new T.Mesh(new T.SphereGeometry(480,48,32),U.sky);dome.renderOrder=-10;dome.frustumCulled=false;add(dome);
 // ---- ground ----
 const grass=std({roughness:1,map:canvasTex(512,512,(x,w,h)=>{x.fillStyle='#2c3318';x.fillRect(0,0,w,h);noise(x,w,h,14000,.45,['#141a0a','#4a5526','#3a2f1c','#59603a']);for(let i=0;i<50;i++){const X=R(0,w),Y=R(0,h),r=R(16,80),g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba(58,44,28,.6)');g.addColorStop(1,'rgba(58,44,28,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}},[46,46])});
 {const g=new T.PlaneGeometry(420,330,60,80);g.rotateX(-PI/2);g.translate(0,0,-150);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i)));g.computeVertexNormals();const m=new T.Mesh(g,grass);m.receiveShadow=true;add(m)}
 // hills and trees against the last of the light
 for(const[r,h0,h1,col,sd]of[[300,10,30,0x04050a,3],[225,9,8,0x030405,11]]){const P=[],I=[],n=260;for(let i=0;i<=n;i++){const a=i/n*2*PI,x=Math.sin(a)*r,z=Math.cos(a)*r;const e=h0+h1*(.5+.5*Math.sin(a*3+sd))*(.5+.5*Math.sin(a*7.3+sd*2))+(r<250?R(0,4.5):R(0,.5));P.push(x,F-14,z,x,F+rise(-150)*.9+e,z);if(i<n){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);add(new T.Mesh(g,new T.MeshBasicMaterial({color:col,side:T.DoubleSide,fog:false})))}
 // ---- stage house: a roof on four towers ----
 const ty=v.ty,W=v.w/2+1.6,roof=std({color:0x0b0b0e,roughness:.9,side:T.DoubleSide});{const m=new T.Mesh(new T.PlaneGeometry(v.w+7,v.back-fz+4),roof);m.rotation.x=PI/2;m.position.set(0,ty+.9,(v.back+fz)/2+.4);add(m)}
 for(const s of[-1,1])for(const z of[fz-.6,v.back-.4]){const t=truss(ty-F+1,alu);t.rotation.z=PI/2;t.position.set(s*(W+2.2),(ty+F+1)/2,z);add(t)}
 // ---- pit crew, facing the crowd with their backs to you ----
 for(const x of[-9.5,-5.2,-1.6,1.9,5.6,9.8]){const p=put(x+R(-.4,.4),fz-1.45);p.crew=1;p.yaw=PI+R(-.25,.25);p.c=[0,4,2][Math.abs(Math.round(x))%3]}
 // ---- mixing tent ----
 {const[z,w,d]=FIELD.mix,y=ground(0,z),g=G.group();g.add(box(w*2,1,d*2,dark,0,y+.5,z),box(w*2,1.05,.08,std({color:0x17181c,roughness:.8}),0,y+1.5,z+d));for(const a of[-1,1])for(const b of[-1,1])g.add(rod([a*w,y,z+b*d],[a*w,y+5.4,z+b*d],.07,alu,8));const top=new T.Mesh(new T.ConeGeometry(w*1.52,2.1,4,1),std({color:0x3b3d45,roughness:.9,side:T.DoubleSide}));top.rotation.y=PI/4;top.position.set(0,y+6.4,z);top.scale.z=d/w;g.add(top);
  for(let i=0;i<7;i++){const s=box(.62,.36,.04,glow(.25+.2*(i%2),.42,.75),-3+i,y+2.3,z+d-.6);s.castShadow=false;g.add(s)}add(G.weld(g));for(const s of[-1,1])lampHead(s*3.6,y+5.6,z+d-.2,{front:1,len:42,sp:.02,fl:4.2,aim:[s*.6,1,0]})}
 // ---- delay towers ----
 for(const[x,z]of FIELD.towers){const y=ground(x,z),g=G.group();for(const a of[-1,1])for(const b of[-1,1])g.add(rod([x+a*1.5,y,z+b*1.5],[x+a*1.5,y+11.5,z+b*1.5],.07,alu,8));for(let k=0;k<4;k++)for(const[a,b,c,d]of[[-1,1,1,1],[-1,-1,1,-1],[1,-1,1,1],[-1,-1,-1,1]]){g.add(rod([x+a*1.5,y+k*2.9,z+b*1.5],[x+c*1.5,y+k*2.9+2.9,z+d*1.5],.035,alu,6))}for(let i=0;i<8;i++)g.add(box(1.3,.42,.8,dark,x,y+10.4-i*.45,z-1.9-i*i*.012));g.add(box(3.4,.12,3.4,dark,x,y+11.5,z));add(G.weld(g));for(const s of[-1,1])lampHead(x+s*1.2,y+11.2,z+1.7,{front:1,len:20,sp:.05,fl:3,tower:s});const r=new T.Mesh(new T.SphereGeometry(.11,8,6),glow(6,.4,.3));r.position.set(x,y+11.9,z);add(r)}
 // ---- flags, waving in the crowd ----
 {const n=34,g=new T.PlaneGeometry(1,1,12,1),M=new T.InstancedMesh(g,U.flag=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0},l:{value:new T.Color(1,1,1)}},vertexShader:'varying vec2 u;varying vec3 c;varying float s;uniform float t;void main(){u=uv;c=instanceColor;vec3 p=position;p.x+=.5;float f=p.x,q=instanceMatrix[3].x*1.7+instanceMatrix[3].z;float w=sin(f*5.-t*4.2+q)*.13+sin(f*9.-t*6.7+q*2.)*.05;s=.62+cos(f*5.-t*4.2+q)*.38;p.z+=w*f;p.y-=f*f*.16;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 u;varying vec3 c;varying float s;uniform vec3 l;void main(){float b=step(.36,u.y)*step(u.y,.64);float k=smoothstep(.2,.19,length((u-vec2(.42,.5))*vec2(1.3,1.)));vec3 q=mix(c,vec3(.85,.8,.68),max(b*.0,k));gl_FragColor=vec4(q*l*s,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}),n),P=new T.InstancedMesh(new T.CylinderGeometry(.022,.03,1,6),std({color:0x8a8d90,roughness:.5}),n),o=new T.Object3D(),C=new T.Color(),cs=['#c8352a','#e0a526','#1f5f9a','#2f8a5a','#d8d0bc','#7a3cff','#e0602a','#d84a8a'];
  for(let i=0;i<n;i++){const z=R(-14,-120),x=R(-1,1)*(12+-z*.42),h=R(4.2,6.6),y=ground(x,z);o.rotation.set(0,R(-.5,.5),0);o.position.set(x,y+h-.6,z);o.scale.set(R(1.6,2.5),R(1,1.5),1);o.updateMatrix();M.setMatrixAt(i,o.matrix);M.setColorAt(i,C.set(cs[i%8]));o.rotation.set(0,0,0);o.position.set(x,y+h/2,z);o.scale.set(1,h,1);o.updateMatrix();P.setMatrixAt(i,o.matrix)}M.frustumCulled=P.frustumCulled=false;add(M,P)}
 // ---- food stalls and their festoon lights ----
 const bulbs=[],bc=[];const string=(a,b,sag,n,c)=>{for(let i=0;i<=n;i++){const u=i/n;bulbs.push(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-sag*4*u*(1-u),a[2]+(b[2]-a[2])*u);bc.push(...c)}};
 {const g=G.group(),warm=glow(.62,.32,.11),dim=glow(.36,.17,.055),cv=['#7a1f1a','#8a6a2a','#1f4a55','#6a3a5a','#c9bfa6'].map(c=>std({color:c,roughness:.9,side:T.DoubleSide}));
  for(const s of[-1,1])for(let i=0;i<13;i++){const z=-30-i*9.2,x=s*(48+Math.min(36,-z*.36)+(i%2)*1.4),y=ground(x,z),t=G.group();t.add(box(4.6,2.5,.1,i%3?warm:dim,0,1.6,-1.7),box(4.8,1,.6,cv[i%5],0,.5,1.4),box(.1,2.9,3.4,cv[(i+1)%5],-2.4,1.45,0),box(.1,2.9,3.4,cv[(i+1)%5],2.4,1.45,0));const r=new T.Mesh(new T.ConeGeometry(3.9,1.7,4),cv[i%5]);r.rotation.y=PI/4;r.position.y=3.7;r.scale.z=.8;t.add(r);t.position.set(x,y,z);t.rotation.y=-s*PI/2+s*.25;g.add(t);if(i<12){const z2=z-9.2,x2=s*(48+Math.min(36,-z2*.36));string([x-s*4,y+4.6,z],[x2-s*4,ground(x2,z2)+4.6,z2],.7,13,[1,.62,.25])}}add(G.weld(g))}
 // big top
 {const x=74,z=-150,y=ground(x,z),st=canvasTex(512,64,(c,w,h)=>{for(let i=0;i<16;i++){c.fillStyle=i%2?'#8a2320':'#cbbf9f';c.fillRect(i*32,0,32,h)}}),m=new T.MeshBasicMaterial({map:st,color:new T.Color(.42,.33,.24)}),c=new T.Mesh(new T.CylinderGeometry(15,15,5,48,1,true),m),k=new T.Mesh(new T.ConeGeometry(16,9,48,1,true),new T.MeshBasicMaterial({map:st,color:new T.Color(.2,.15,.13)}));c.position.set(x,y+2.5,z);k.position.set(x,y+9.5,z);add(c,k);for(let i=0;i<12;i++){const a=i/12*2*PI;string([x,y+14,z],[x+Math.cos(a)*16,y+5,z+Math.sin(a)*16],.8,14,[1,.7,.32])}}
 // big wheel
 {const w=U.wheel=G.group(),r=17,x=-62,z=-142,y=ground(x,z)+r+3,g=G.group(),wp=[],wc=[];g.add(rod([0,0,-1.2],[0,0,1.2],.6,alu,12));for(const q of[-.8,.8]){const o=new T.Mesh(new T.TorusGeometry(r,.12,6,72),alu);o.position.z=q;g.add(o)}
  for(let i=0;i<18;i++){const a=i/18*2*PI,c=Math.cos(a),s=Math.sin(a);for(const q of[-.8,.8])g.add(rod([0,0,q],[c*r,s*r,q],.05,alu,5));for(let k=2;k<16;k++){wp.push(c*r*k/16,s*r*k/16,1);wc.push(...(i%3==0?[1,.25,.2]:i%3==1?[.25,.6,1]:[1,.75,.3]))}}for(let i=0;i<120;i++){const a=i/120*2*PI;wp.push(Math.cos(a)*r,Math.sin(a)*r,1);wc.push(1,.85,.6)}
  w.add(G.weld(g));const cab=new T.InstancedMesh(new T.BoxGeometry(1.7,1.9,1.5),std({color:0x9a3a2a,roughness:.6}),18);U.cabs={m:cab,r};w.add(cab);const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(wp,3));pg.setAttribute('color',new T.Float32BufferAttribute(wc,3));U.wheelDots=pg;w.position.set(x,y,z);w.rotation.y=.35;add(w);const f=G.group();for(const s of[-1,1])for(const q of[-1.6,1.6])f.add(rod([x+s*8,y-r-3,z+q],[x,y,z+q],.22,alu,6));add(G.weld(f))}
 // every little lamp out there is one batch of points
 U.dots=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,uniforms:{k:{value:1},t:{value:0}},vertexShader:'varying vec3 c;uniform float k,t;void main(){c=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(k*300./-q.z*.36,2.,40.);c*=.85+.15*sin(t*2.+position.x*3.+position.y*5.);gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(pow(max(0.,1.-d),3.)*1.6+.9*smoothstep(.35,.2,d)),1.);}'});
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(bulbs,3));g.setAttribute('color',new T.Float32BufferAttribute(bc,3));const p=new T.Points(g,U.dots);p.frustumCulled=false;add(p);const q=new T.Points(U.wheelDots,U.dots);q.frustumCulled=false;U.wheel.add(q)}
 // ---- people: tight at the front, looser up the hill ----
 const M=FIELD.mix;for(let z=fz-3.1,r=0;z>FIELD.far;r++){const k=Math.min(1,(-z-6)/110),sp=.64+.3*Math.max(0,k),hw=Math.min(78,30+-z*.45)-R(0,2.5),dens=.95-.12*Math.max(0,k);
  for(let x=-hw+(r%2)*sp/2;x<hw;x+=sp){if(Math.random()>dens)continue;const X=x+R(-.2,.2)*sp,Z=z+R(-.2,.2)*sp;if(Math.abs(X)<M[1]+1.2&&Math.abs(Z-M[0])<M[2]+1.2)continue;if(FIELD.towers.some(([a,b])=>Math.abs(X-a)<2.6&&Math.abs(Z-b)<2.9))continue;put(X,Z,ground(X,Z))}z-=sp*.9}
}
const O=new T.Object3D();
export function moveField(U,t,colA,cam){U.sky.uniforms.t.value=t;U.flag.uniforms.t.value=t;U.flag.uniforms.l.value.setRGB(.16,.13,.14).lerp(colA,.14);U.dots.uniforms.t.value=t;const a=t*.07;U.wheel.children[0].rotation.z=a;U.wheel.children[2].rotation.z=a;const{m,r}=U.cabs;for(let i=0;i<18;i++){const b=a+i/18*2*Math.PI;O.position.set(Math.cos(b)*r,Math.sin(b)*r-1.1,0);O.updateMatrix();m.setMatrixAt(i,O.matrix)}m.instanceMatrix.needsUpdate=true}
