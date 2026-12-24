from paths import ROOT,WORK
import numpy as np,soundfile as sf,glob,random,os,subprocess,pyworld as pw
from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
from concurrent.futures import ProcessPoolExecutor as PP
FS=44100;O=WORK+'cw/';os.makedirs(O,exist_ok=True);G=ROOT+'assets/audio/'
def rd(f):
    a,r=sf.read(f,dtype='float32');a=a if a.ndim==1 else a.mean(1)
    if r!=FS:
        g=np.gcd(r,FS);a=resample_poly(a,FS//g,r//g)
    k=np.where(np.abs(a)>.02*np.abs(a).max()+1e-6)[0];a=a[k[0]:k[-1]+1] if len(k) else a
    return (a/(np.sqrt((a**2).mean())+1e-6)*.1).astype('float32')
def pitch(a,r):
    n=int(len(a)/r);return np.interp(np.arange(n)*r,np.arange(len(a)),a).astype('float32')
def lp(a,f,o=2):return sosfilt(butter(o,min(f,20000),fs=FS,output='sos'),a,axis=0).astype('float32')
def hp(a,f):return sosfilt(butter(2,f,'hp',fs=FS,output='sos'),a,axis=0).astype('float32')
def rev(x,t,wet,pre=.02,dark=4000):
    n=int(t*1.3*FS);r=np.random.default_rng(4);ir=r.standard_normal((n,2))*np.exp(-6.9*np.arange(n)/FS/t)[:,None];ir=lp(ir,dark);ir/=np.sqrt((ir**2).sum(0));p=int(pre*FS)
    w=np.stack([fftconvolve(x[:,c],ir[:,c]) for c in(0,1)],1);o=np.zeros((len(x)+p,2),'float32');o[:len(x)]+=x*(1-wet*.5);o[p:]+=w[:len(x)]*wet;return o[:len(x)]
def bed(clips,n,dur,rng,rate=(.88,1.14),near=1.,tenv=None,cut=(1500,9000)):
    N=int(dur*FS);x=np.zeros((N+FS*8,2),'float32')
    flt=[[lp(c,f) for f in cut] for c in clips]
    for i in range(n):
        c=flt[rng.integers(len(flt))][int(rng.random()<near)];a=pitch(c,rng.uniform(*rate));t=int(rng.random()*N) if tenv is None else int(tenv(rng)*N)
        p=rng.uniform(.1,.9);g=rng.uniform(.25,1)**1.5;x[t:t+len(a),0]+=a*g*np.cos(p*np.pi/2);x[t:t+len(a),1]+=a*g*np.sin(p*np.pi/2)
    x[:FS*8]+=x[N:N+FS*8] if tenv is None else 0;return x[:N]
def scream(f,rng):
    a,r=sf.read(f);a=a.astype(float);f0,t=pw.dio(a,r,f0_floor=70,f0_ceil=500);
    if (f0>0).sum()<10:return None
    sp=pw.cheaptrick(a,f0,t,r);ap=pw.d4c(a,f0,t,r);v=np.where(f0>0)[0];s,e=v[0],v[-1]+1;m=int((e-s)*rng.uniform(1.3,2.4));ix=np.linspace(s,e-1,m).astype(int);u=np.linspace(0,1,m)
    med=np.median(f0[v]);tgt=med*rng.uniform(1.5,2.1);F=tgt*(.8+.35*np.sin(np.pi*np.clip(u*1.15,0,1))**.7)*(1+.012*np.random.default_rng(1).standard_normal(m));A=np.clip(ap[ix]+rng.uniform(.05,.3),0,1)
    S=sp[ix]*(np.minimum(1,np.minimum(u*8,(1-u)*4))**2)[:,None];q=np.linspace(0,1,S.shape[1]);S=S*(1+6*q)[None,:]
    y=pw.synthesize(F,np.ascontiguousarray(S),np.ascontiguousarray(A),r);g=np.gcd(r,FS);y=resample_poly(np.nan_to_num(y),FS//g,r//g);return (y/(np.sqrt((y**2).mean())+1e-6)*.1).astype('float32')
def save(n,x,pk=.8,br='112k'):
    x=x/np.abs(x).max()*pk;x=np.tanh(x*1.1)/np.tanh(1.1*pk)*pk
    sf.write(O+n+'.wav',x,FS);subprocess.run(['ffmpeg','-v','error','-y','-i',O+n+'.wav','-b:a',br,G+n+'.mp3'],check=True);print(n,len(x)/FS,os.path.getsize(G+n+'.mp3'))
E_=WORK+'esc50/audio/'
def one(k):
    rng=np.random.default_rng(abs(hash(k))%2**31 if 0 else sum(map(ord,k)));V=WORK+'vo/'
    ch=lambda:[rd(f) for f in sorted(glob.glob(V+'c[hl]_*.wav'))]
    def sc():return [s for s in(scream(f,rng) for f in sorted(glob.glob(V+'vo_*.wav'))) if s is not None]
    kind,sz=k.split('_')
    esc=lambda *n:[rd(E_+x+'-22.wav') for x in n]
    if kind=='mur':
        c=ch();n,near,w,t,d={'s':(16,.8,.18,.5,7000),'p':(70,.45,.3,.9,5000),'m':(260,.15,.5,1.6,3500),'a':(700,.04,.7,2.6,2600),'b':(1300,.01,.8,3.6,2000)}[sz]
        x=bed(c,n,18,rng,near=near,cut=({'s':2500,'p':2000,'m':1500,'a':1200,'b':900}[sz],8000));x=rev(x,t,w,dark=d)
        if sz in 'sp':
            for i in range(9 if sz=='s' else 14): # glasses
                f=rng.uniform(2200,5200);m=int(.35*FS);T=np.arange(m)/FS;g=sum(np.sin(2*np.pi*f*q*T)*np.exp(-T*(14+9*q))/(q) for q in(1,1.47,2.09,2.56));o=rng.integers(len(x)-m);p=rng.random();x[o:o+m,0]+=g*.02*p*rng.uniform(.3,1);x[o:o+m,1]+=g*.02*(1-p)
        return save(k,x)
    if kind=='cheer':
        c=sc()+[rd(f) for f in sorted(glob.glob(V+'sh_*.wav'))[::4]]
        n,near,w,t,d,cl,du={'s':(24,.9,.2,.5,8000,1500,4),'p':(90,.6,.35,.9,6000,2500,5),'m':(420,.3,.55,1.7,4500,2200,7),'a':(1500,.08,.75,2.8,3400,1900,9),'b':(2800,.03,.85,3.8,2800,1600,11)}[sz]
        env=lambda r:min(.8,r.gamma(1.6,.13))
        x=bed(c,n,du,rng,near=near,tenv=env,cut=(cl*1.6,9000));x/=np.abs(x).max()
        real=esc('5-221567-A','5-221568-A') if 0 else [rd(E_+f) for f in('5-221567-A-22.wav','5-221568-A-22.wav')];N=len(x)
        r=np.zeros_like(x)
        for i in range({'s':1,'p':2,'m':4,'a':8,'b':12}[sz]):
            a=pitch(real[i%2],rng.uniform(.85,1.1));o=rng.integers(0,max(1,int(N*.35)));m=min(len(a),N-o);p=rng.uniform(.2,.8);r[o:o+m,0]+=a[:m]*p;r[o:o+m,1]+=a[:m]*(1-p)
        x+=lp(r,{'s':9000,'p':8000,'m':6000,'a':4500,'b':3600}[sz])/np.abs(r).max()*.7
        x=rev(x,t,w,dark=d);u=np.linspace(0,1,N);x*=(np.minimum(1,u*du/.35)*np.minimum(1,(1-u)/.35))[:,None];return save(k,x,.85)
    if kind=='app':
        fs={'s':['2-60900-A','5-221950-A','4-205738-A'],'p':['3-149465-A','4-189833-A','2-60900-A'],'m':['4-189828-A','4-189836-A','5-218494-A'],'a':['5-218494-A','4-189832-A','4-189838-A','5-249937-A'],'b':['5-218494-A','4-189832-A','4-189838-A','5-249937-A']}[sz]
        c=[rd(E_+f+'-22.wav') for f in fs];N=int(14*FS);x=np.zeros((N,2),'float32')
        for i in range({'s':8,'p':14,'m':26,'a':50,'b':70}[sz]):
            a=pitch(c[i%len(c)],rng.uniform(.88,1.12));h=FS//3;m=len(a);w=np.ones(m,'float32');w[:h]=np.linspace(0,1,h);w[-h:]=np.linspace(1,0,h);a=a*w;o=rng.integers(N);p=rng.uniform(.1,.9);ii=(o+np.arange(m))%N;x[ii,0]+=a*p;x[ii,1]+=a*(1-p)
        x=rev(lp(x,{'s':12000,'p':10000,'m':7000,'a':5000,'b':3800}[sz]),{'s':.4,'p':.8,'m':1.5,'a':2.6,'b':3.5}[sz],{'s':.12,'p':.25,'m':.45,'a':.65,'b':.75}[sz]);return save(k,x)
    if kind=='clap': # everyone clapping on the beat, one hit
        n,sp,t,w,d={'s':(12,.018,.4,.2,9000),'p':(45,.022,.8,.3,7000),'m':(250,.03,1.4,.5,5000),'a':(900,.045,2.2,.65,3800),'b':(1600,.06,2.8,.75,3000)}[sz];N=int(1.6*FS);x=np.zeros((N,2),'float32')
        for i in range(n):
            f=rng.uniform(700,2100);m=int(.05*FS);T=np.arange(m)/FS;b=rng.standard_normal(m)*np.exp(-T*rng.uniform(90,170));b=sosfilt(butter(1,[f*.6,f*1.7],'bp',fs=FS,output='sos'),b);o=int(max(0,.07+rng.normal(0,sp))*FS);p=rng.random();g=rng.uniform(.3,1);x[o:o+m,0]+=b*g*p;x[o:o+m,1]+=b*g*(1-p)
        return save(k,rev(lp(x,d*1.4),t,w,dark=d),.8,'96k')
    if kind=='hey':
        c=[rd(f) for f in sorted(glob.glob(V+'vo_*.wav')) if int(f[-6:-4])%6==3]
        n,sp,t,w,d={'m':(120,.03,1.4,.5,4500),'a':(500,.045,2.4,.7,3200),'b':(900,.06,3.2,.8,2600)}[sz];N=int(2*FS);x=np.zeros((N,2),'float32')
        for i in range(n):
            a=pitch(c[rng.integers(len(c))],rng.uniform(1.05,1.6));m=min(len(a),int(.33*FS));a=a[:m]*np.linspace(1,0,m)**.5;o=int(max(0,.1+rng.normal(0,sp))*FS);p=rng.random();x[o:o+m,0]+=a*p;x[o:o+m,1]+=a*(1-p)
        return save(k,rev(lp(x,d*1.3),t,w,dark=d),.8,'96k')
def shouts(_):
    n=0
    for i in range(60):
        f=WORK+f'vo/sh_{i:02d}.wav';a,r=sf.read(f);a=a.astype(float);f0,t=pw.harvest(a,r,f0_floor=70,f0_ceil=500);sp=pw.cheaptrick(a,f0,t,r);ap=pw.d4c(a,f0,t,r);q=np.linspace(0,1,sp.shape[1])
        y=pw.synthesize(np.minimum(f0*1.38,620),np.ascontiguousarray(sp*(1+7*q)[None,:]),np.clip(ap*1.05+.04,0,1),r);y=y/np.abs(y).max();y=np.tanh(y*2.2)*.7
        sf.write(O+f'sh_{i:02d}.wav',y,r);subprocess.run(['ffmpeg','-v','error','-y','-i',O+f'sh_{i:02d}.wav','-ac','1','-b:a','48k',G+f'shout_{i:02d}.mp3'],check=True);n+=1
    print('shouts',n)
if __name__=='__main__':
    ks=[f'{a}_{b}' for a in('mur','cheer','app','clap') for b in 'spmab']+['hey_m','hey_a','hey_b']
    with PP(4) as e:
        s=e.submit(shouts,0);list(e.map(one,ks));s.result()
