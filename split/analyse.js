// Finds tempo, beats, drum hits and loud/quiet sections.
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,h=l>>1;for(let k=0;k<h;k++){const c=Math.cos(a*k),s=Math.sin(a*k);for(let i=k;i<n;i+=l){const u=i+h,x=re[u]*c-im[u]*s,y=re[u]*s+im[u]*c;re[u]=re[i]-x;im[u]=im[i]-y;re[i]+=x;im[i]+=y}}}}
export function analyse(drums,bass,vox,mix){
 const N=1024,H=512,SR=44100,n=Math.floor((drums[0].length-N)/H),fps=SR/H,win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(i/N*6.2832));
 const B=[[1,3],[4,9],[10,70],[70,160],[160,400]],band=B.map(()=>new Float32Array(n)),re=new Float32Array(N),im=new Float32Array(N),rms=new Float32Array(n);
 for(let i=0;i<n;i++){let e=0;for(let k=0;k<N;k++){const q=i*H+k;re[k]=(drums[0][q]+drums[1][q])*.5*win[k];im[k]=0;const m=(mix[0][q]+mix[1][q])*.5;e+=m*m}rms[i]=Math.sqrt(e/N);fft(re,im);B.forEach(([a,b],j)=>{let s=0;for(let k=a;k<b;k++)s+=Math.hypot(re[k],im[k]);band[j][i]=Math.log1p(s*3)})}
 const flux=band.map(b=>{const f=new Float32Array(n);for(let i=2;i<n;i++)f[i]=Math.max(0,b[i]-Math.max(b[i-1],b[i-2])*.5-Math.min(b[i-1],b[i-2])*.5);return f});
 const on=new Float32Array(n);for(let i=0;i<n;i++)on[i]=flux[0][i]*1.2+flux[1][i]+flux[2][i]+flux[3][i]*.6+flux[4][i]*.6;
 // take away the local average
 const W=Math.round(fps*.5),o2=new Float32Array(n);let s=0;for(let i=0;i<n;i++){s+=on[i];if(i>=W)s-=on[i-W];o2[i]=Math.max(0,on[i]-s/Math.min(i+1,W))}
 const gs=new Float32Array(n);for(let i=2;i<n-2;i++)gs[i]=o2[i-2]*.1+o2[i-1]*.5+o2[i]+o2[i+1]*.5+o2[i+2]*.1;
 const ac=lag=>{const a=Math.floor(lag),f=lag-a;let x=0;for(let i=0;i+a+1<n;i++)x+=gs[i]*(gs[i+a]*(1-f)+gs[i+a+1]*f);return x/n};
 let best=0,per=fps*.5;for(let bpm=62;bpm<=190;bpm+=.5){const l=fps*60/bpm;const v=(ac(l)+.5*ac(l*2)+.25*ac(l*4))*Math.exp(-.5*(Math.log2(bpm/118)/.55)**2);if(v>best){best=v;per=l}}
 for(let d=1;d>.01;d/=2)for(const q of[per-d*.2,per+d*.2])if(ac(q)+ac(q*4)*.5>ac(per)+ac(per*4)*.5)per=q;
 {const ks=new Float32Array(n);for(let i=1;i<n-1;i++){const q=i=>flux[0][i]*1.3+flux[2][i]*(flux[3][i]>.2?1:.3);ks[i]=Math.max(0,(q(i-1)+q(i)*2+q(i+1))/4-.12)}const kc=l=>{let x=0;const a=Math.round(l);for(let i=a+1;i<n;i++)x+=ks[i]*Math.max(ks[i-a],ks[i-a-1],ks[i-a+1]);return x};const r=kc(per)/kc(per*2);if(globalThis.DBG)console.log('ratio',r.toFixed(2));if(fps*60/per>128&&r<.55)per*=2}
 // follow the beat through the song (dynamic programming)
 let sd=0;for(let i=0;i<n;i++)sd+=gs[i]*gs[i];sd=Math.sqrt(sd/n)||1;const sc=new Float32Array(n),bk=new Int32Array(n).fill(-1);const a=Math.round(per*.5),b=Math.round(per*2);
 for(let i=0;i<n;i++){let m=0,k=-1;for(let j=Math.max(0,i-b);j<=i-a;j++){const l=Math.log((i-j)/per),v=sc[j]-130*l*l;if(v>m||k<0&&v>0){m=v;k=j}}sc[i]=gs[i]/sd+(k>=0?m:0);bk[i]=k}
 let e=n-1;for(let i=Math.max(0,n-b);i<n;i++)if(sc[i]>sc[e])e=i;let bt=[];for(let i=e;i>=0;i=bk[i]){bt.push(i);if(bk[i]<0)break}bt.reverse();
 let beats=bt.map(i=>(i*H+N/2)/SR-.012);const sp=per/fps;while(beats.length&&beats[0]>sp)beats.unshift(beats[0]-sp);const dur=drums[0].length/SR;while(beats.at(-1)<dur)beats.push(beats.at(-1)+sp);
 // even out the small wobble of frame-sized steps: each beat moves onto the straight line through its neighbours
 {const K=4,raw=beats.slice();beats=raw.map((_,i)=>{let c=0,sx=0,sy=0,xx=0,xy=0;for(let k=Math.max(0,i-K);k<=Math.min(raw.length-1,i+K);k++){const x=k-i;c++;sx+=x;sy+=raw[k];xx+=x*x;xy+=x*raw[k]}const m=(c*xy-sx*sy)/(c*xx-sx*sx||1),y=(sy-m*sx)/c;return Math.abs(y-raw[i])<.045?y:raw[i]})}
 // bar line: where the kicks land hardest
 const at=(f,t)=>{const i=Math.round((t*SR-N/2)/H);let m=0;for(let q=i-2;q<=i+2;q++)m=Math.max(m,f[q]||0);return m};let bp=0,bv=-1;for(let p=0;p<4;p++){let v=0;for(let i=p;i<beats.length;i+=4)v+=at(flux[0],beats[i])-.7*at(flux[2],beats[i])+(i%16==p?0:0)+1.2*Math.max(0,at(flux[4],beats[i])-.8);for(let i=p+1;i<beats.length;i+=2)v+=.4*at(flux[2],beats[i]);if(v>bv){bv=v;bp=p}}
 beats=beats.slice(bp);
 // drum hits
 const pk=(f,thr,gap)=>{let m=0;for(const x of f)m+=x;m/=n;let v=0;for(const x of f)v+=(x-m)**2;v=Math.sqrt(v/n);const r=[];let l=-99;for(let i=3;i<n-3;i++)if(f[i]>m+thr*v&&f[i]>=f[i-1]&&f[i]>=f[i+1]&&f[i]>=f[i-2]&&f[i]>f[i+2]&&i-l>gap){r.push([i,Math.min(1,f[i]/(m+thr*3*v))]);l=i}return r};
 const T=i=>+((i*H+N/2)/SR).toFixed(3),hits=[];const sn=pk(flux[2],2.4,9).filter(([i])=>Math.max(flux[3][i-1],flux[3][i],flux[3][i+1])>.25);for(const[i,v]of pk(flux[0],1.9,9))hits.push([T(i),'k',+v.toFixed(2)]);for(const[i,v]of sn)hits.push([T(i),'s',+v.toFixed(2)]);for(const[i,v]of pk(flux[4],.8,6))hits.push([T(i),v>.97?'c':'h',+(v*.8).toFixed(2)]);
 hits.sort((x,y)=>x[0]-y[0]);let lc=-9;for(const h of hits)if(h[1]=='c'){if(h[0]-lc<3)h[1]='h';else lc=h[0]}
 // loudness per bar gives the sections
 const bars=[];for(let i=0;i+4<beats.length;i+=4){const x=Math.max(0,Math.floor(beats[i]*fps)),y=Math.min(n,Math.floor(beats[i+4]*fps));let m=0;for(let k=x;k<y;k++)m+=rms[k];bars.push({t:beats[i],v:m/Math.max(1,y-x)})}
 const so=bars.map(x=>x.v).sort((x,y)=>x-y),lo=so[Math.floor(so.length*.05)]||0,hi=so[Math.floor(so.length*.95)]||1;bars.forEach(x=>x.e=Math.min(1,Math.max(0,(x.v-lo*.7)/(hi-lo*.7||1))));
 const secs=[];for(let i=0;i<bars.length;i+=4){const g=bars.slice(i,i+4),e=g.reduce((p,q)=>p+q.e,0)/g.length;const l=secs.at(-1);if(l&&Math.abs(l.e-e)<.12)l.e=(l.e*3+e)/4;else secs.push({t:+g[0].t.toFixed(2),e})}
 secs.forEach((x,i)=>{x.e=+Math.min(1,.15+x.e*.88).toFixed(2);x.name=i==0?'intro':i==secs.length-1?'outro':x.e>.8?'big':x.e<.35?'quiet':'verse'});if(!secs.length)secs.push({t:0,e:.6,name:'verse'});
 let f=0,l=n-1;while(f<n&&rms[f]<hi*.03)f++;while(l>0&&rms[l]<hi*.05)l--;
 return{bpm:Math.round(fps*60/per),beats:beats.map(x=>+x.toFixed(3)),hits,secs,start:f/fps,end:l/fps,dur}}
