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
E_=WORK+'esc50/audio/';FR=WORK+'free/'
S='spmab'
# finger whistles: a quick rise, a hold and a fall, no two alike
def whistle(rng):
    d=rng.uniform(.35,.9);n=int(d*FS);u=np.linspace(0,1,n);f0=rng.uniform(1900,3000);f=f0*(1+rng.uniform(.15,.5)*np.sin(np.pi*np.clip(u*1.3,0,1))**2+.01*np.sin(2*np.pi*rng.uniform(6,11)*u*d))
    if rng.random()<.4:f=f0*np.where(u<.4,.8+.9*u,1.35-.55*u)
    x=np.sin(2*np.pi*np.cumsum(f)/FS)+.12*np.sin(4*np.pi*np.cumsum(f)/FS)+.05*rng.standard_normal(n);return (x*np.minimum(1,np.minimum(u*14,(1-u)*7))*.07).astype('float32')
# lays recordings over one another round a loop, or from the start when `once` is set
def lay(clips,n,N,rng,rate=(.88,1.12),once=0,gain=(.5,1)):
    x=np.zeros((N,2),'float32')
    for i in range(n):
        a=pitch(clips[i%len(clips)],rng.uniform(*rate));h=min(FS//4,len(a)//3);w=np.ones(len(a),'float32');w[:h]=np.linspace(0,1,h);w[-h:]=np.linspace(1,0,h);a=a*w*rng.uniform(*gain);p=rng.uniform(.1,.9)
        if once:o=int(rng.integers(0,max(1,int(N*once))));m=min(len(a),N-o);ii=o+np.arange(m);a=a[:m]
        else:ii=(rng.integers(N)+np.arange(len(a)))%N
        np.add.at(x[:,0],ii,a*np.cos(p*np.pi/2));np.add.at(x[:,1],ii,a*np.sin(p*np.pi/2))
    return x/(np.sqrt((x**2).mean())+1e-9)*.1
# single hand claps, cut out of recordings of people clapping
def claps():
    L=[]
    for f in('2-76408-A','2-76408-B','2-76408-C','2-76408-D','1-104089-A','1-115920-A'):
        a,r=sf.read(E_+f+'-22.wav',dtype='float32');e=np.sqrt(np.convolve(a**2,np.ones(64)/64,'same'));t=0
        while t<len(a)-int(.12*FS):
            w=e[t:t+int(.15*FS)]
            if w.max()>.3*e.max():
                k=t+int(w.argmax());s=max(0,k-int(.004*FS));q=a[s:s+int(.11*FS)].copy();q*=np.exp(-np.maximum(0,np.arange(len(q))/FS-.012)*28);L.append((q/(np.abs(q).max()+1e-6)).astype('float32'));t=k+int(.16*FS)
            else:t+=int(.05*FS)
    return L
def one(k):
    rng=np.random.default_rng(sum(map(ord,k))+7);V=WORK+'vo/';kind,sz=k.split('_');i=S.index(sz)
    vo=lambda p,st=1:[rd(f) for f in sorted(glob.glob(V+p+'_*.wav'))[::st]]
    esc=lambda *n:[rd(E_+x+'-22.wav') for x in n]
    if kind=='mur': # talk before and between songs
        n,near,w,t,d,lo=[(16,.85,.14,.45,9000,3200),(80,.5,.24,.8,7500,3000),(280,.22,.38,1.4,6000,2600),(620,.1,.5,2.2,5000,2300),(900,.08,.4,1.6,5000,2300)][i];N=18*FS
        x=bed(vo('ch')+vo('cl'),n,18,rng,near=near,cut=(lo,11000));x/=np.sqrt((x**2).mean())/.1
        if i>1:x+=lay([lp(c,5000) for c in vo('sh',3)],[0,0,10,22,34][i],N,rng,gain=(.1,1))*[0,0,.25,.35,.5][i]
        if i>2:x+=lay(esc('4-189836-A','3-138114-A'),12,N,rng)*.12
        for _ in range([0,0,2,4,7][i]):
            q=whistle(rng);o=int(rng.integers(N-len(q)));p=rng.random();q=lp(q,6000)*rng.uniform(.1,.35);x[o:o+len(q),0]+=q*p;x[o:o+len(q),1]+=q*(1-p)
        x=rev(x,t,w,dark=d)
        if i<2:
            for _ in range(9 if i==0 else 14): # glasses
                f=rng.uniform(2200,5200);m=int(.35*FS);T=np.arange(m)/FS;g=sum(np.sin(2*np.pi*f*q*T)*np.exp(-T*(14+9*q))/(q) for q in(1,1.47,2.09,2.56));o=rng.integers(len(x)-m);p=rng.random();x[o:o+m,0]+=g*.03*p*rng.uniform(.3,1);x[o:o+m,1]+=g*.03*(1-p)
        return save(k,x)
    if kind=='cheer': # a burst of cheering: recorded crowds, with single voices and whistles on top
        n,near,w,t,d,cl,du,top=[(24,.95,.14,.45,10000,5000,4.5,13000),(80,.7,.24,.8,8500,4500,5.5,11000),(260,.4,.36,1.4,7000,3800,7,9500),(600,.2,.46,2.3,6000,3200,9,8000),(900,.16,.4,1.7,6000,3000,11,7500)][i];N=int(du*FS)
        voices=[s for s in(scream(f,rng) for f in sorted(glob.glob(V+'vo_*.wav'))) if s is not None]+vo('sh',4)
        x=bed(voices,n,du,rng,near=near,tenv=lambda r:min(.8,r.gamma(1.6,.13)),cut=(cl,14000));x*=.1/np.sqrt((x**2).mean())
        real=[rd(FR+'cheer1.ogg'),rd(FR+'sg_cheers.mp3')]+esc('5-221567-A','5-221568-A');clap=esc('4-205738-A','1-104089-A') if i<2 else esc('5-262957-A','5-249937-A')
        r=lay(real,[3,6,14,28,44][i],N,rng,once=.4);x=x*[1,.8,.55,.42,.36][i]+lp(r,top)*[.7,.9,1.1,1.2,1.25][i]+lp(lay(clap,[2,4,8,12,16][i],N,rng,once=.5),top)*[.5,.45,.4,.35,.3][i]
        for _ in range([1,3,6,9,12][i]):
            q=whistle(rng)*rng.uniform(.3,1.1)*[1.6,1.4,1.1,.9,.8][i];o=int(min(rng.gamma(2,.14),.8)*(N-len(q)));p=rng.random();x[o:o+len(q),0]+=q*p;x[o:o+len(q),1]+=q*(1-p)
        x=rev(x,t,w,dark=d);u=np.linspace(0,1,N);x*=(np.minimum(1,u*du/.25)*np.minimum(1,(1-u)/.4)**1.3)[:,None];return save(k,x,.85)
    if kind=='app': # steady applause after a song
        fs=[('1-104089-A','4-205738-A','3-130330-A'),('4-205738-A','3-130330-A','3-138114-A'),('4-189828-A','4-189832-A','5-249937-A','3-138114-A'),('5-262957-A','5-249937-A','4-189832-A','4-205738-A'),('5-262957-A','5-249937-A','4-189832-A','4-205738-A')][i];N=14*FS
        x=lp(lay(esc(*fs),[7,12,18,24,28][i],N,rng),[14000,12000,11000,9500,8500][i])
        if i:x+=lp(lay([rd(FR+'cheer1.ogg'),rd(FR+'sg_cheers.mp3')]+esc('5-221567-A','5-221568-A'),[0,4,8,16,26][i],N,rng),9000)*[0,.25,.4,.55,.75][i]
        for _ in range([0,1,3,6,9][i]):
            q=whistle(rng)*rng.uniform(.3,.9);o=int(rng.integers(N-len(q)));p=rng.random();x[o:o+len(q),0]+=q*p;x[o:o+len(q),1]+=q*(1-p)
        return save(k,rev(x,[.4,.8,1.4,2.2,1.6][i],[.08,.16,.28,.38,.34][i],dark=[10000,8500,7500,6500,6500][i]))
    if kind=='clap': # everyone clapping on the beat, one hit
        n,sp,t,w,d=[(12,.014,.4,.12,10000),(40,.017,.7,.2,9000),(180,.021,1.1,.3,7500),(420,.027,1.7,.36,6500),(600,.031,1.4,.34,6500)][i];N=int(1.4*FS);x=np.zeros((N,2),'float32');C=claps()
        for _ in range(n):
            q=pitch(C[rng.integers(len(C))],rng.uniform(.8,1.25));o=int(max(0,.075+rng.normal(0,sp))*FS);p=rng.random();g=rng.uniform(.3,1);x[o:o+len(q),0]+=q*g*p;x[o:o+len(q),1]+=q*g*(1-p)
        return save(k,rev(lp(hp(x,250),[15000,13000,11000,9500,9000][i]),t,w,dark=d),.8,'96k')
    if kind=='hey': # the whole room shouting "hey", one hit
        # plain voices with some bite added; bending them any further turns the crowd into a hiss
        c=[]
        for y in vo('hey'):
            z=hp(y+.6*hp(lp(y,5000),1200),160);c.append((z/np.sqrt((z**2).mean())*.1).astype('float32'))
        n,sp,t,w,d=[None,None,(90,.017,1.1,.24,8000),(220,.021,1.8,.32,7000),(320,.024,1.4,.3,7000)][i];N=int(1.7*FS);x=np.zeros((N,2),'float32')
        for _ in range(n):
            a=pitch(c[rng.integers(len(c))],rng.uniform(.95,1.14));o=int(max(0,.09+rng.normal(0,sp))*FS);p=rng.random();g=rng.uniform(.5,1)*(3 if rng.random()<.1 else 1);x[o:o+len(a),0]+=a*p*g;x[o:o+len(a),1]+=a*(1-p)*g
        return save(k,rev(lp(x,[0,0,9000,7500,7000][i]),t,w,dark=d),.8,'96k')
# the singer talking to the crowd between songs, close on the microphone
def says(_):
    for f in sorted(glob.glob(WORK+'vo/say_*.wav')):
        a=hp(rd(f),150);a=a+hp(a,2200)*1.6;a=np.tanh(a/np.abs(a).max()*2.2)*.75;n=os.path.basename(f)[:-4];sf.write(O+n+'.wav',a,FS);subprocess.run(['ffmpeg','-v','error','-y','-i',O+n+'.wav','-ac','1','-b:a','64k',G+n+'.mp3'],check=True)
def shouts(_):
    n=0
    for i in range(60):
        f=WORK+f'vo/sh_{i:02d}.wav';a,r=sf.read(f);a=a.astype(float);f0,t=pw.harvest(a,r,f0_floor=70,f0_ceil=500);sp=pw.cheaptrick(a,f0,t,r);ap=pw.d4c(a,f0,t,r);q=np.linspace(0,1,sp.shape[1])
        y=pw.synthesize(np.minimum(f0*1.38,620),np.ascontiguousarray(sp*(1+7*q)[None,:]),np.clip(ap*1.05+.04,0,1),r);y=y/np.abs(y).max();y=np.tanh(y*2.2)*.7
        sf.write(O+f'sh_{i:02d}.wav',y,r);subprocess.run(['ffmpeg','-v','error','-y','-i',O+f'sh_{i:02d}.wav','-ac','1','-b:a','48k',G+f'shout_{i:02d}.mp3'],check=True);n+=1
    print('shouts',n)
if __name__=='__main__':
    import sys
    ks=sys.argv[1:] or [f'{a}_{b}' for a in('mur','cheer','app','clap') for b in 'spmab']+['hey_m','hey_a','hey_b']
    with PP(4) as e:
        s=[e.submit(shouts,0),e.submit(says,0)];list(e.map(one,ks));[x.result() for x in s]
