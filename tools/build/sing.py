from paths import ROOT,WORK
import json,numpy as np,pyworld as pw,sherpa_onnx as so,soundfile as sf,random,re,sys
from scipy.signal import resample_poly
D=WORK+'tts/vits-piper-en_GB-vctk-medium/'
tts=None
def init():
    global tts
    tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=D+'en_GB-vctk-medium.onnx',tokens=D+'tokens.txt',data_dir=D+'espeak-ng-data',noise_scale=.3,noise_scale_w=.3),num_threads=1)))
FS=22050;cache={}
def word(w):
    if w in cache:return cache[w]
    a=tts.generate(w+'.',sid=SID,speed=.75);x=np.array(a.samples,dtype=np.float64)
    if a.sample_rate!=FS:x=resample_poly(x,FS,a.sample_rate)
    f0,t=pw.harvest(x,FS,f0_floor=90,f0_ceil=500,frame_period=5);sp=pw.cheaptrick(x,f0,t,FS);ap=pw.d4c(x,f0,t,FS)
    e=np.log(sp.mean(1)+1e-12);k=np.where(e>e.max()-9)[0];a0,b0=k[0],k[-1]+1
    cache[w]=(f0[a0:b0],sp[a0:b0],ap[a0:b0]);return cache[w]
def sing(w,midi,dur,prev):
    f0,sp,ap=word(w);n=len(f0);m=max(20,int(dur/.005));v=np.where(f0>0)[0]
    a,b=(v[0],v[-1]) if len(v) else (0,n-1)
    en=sp.mean(1);core=a+int(np.argmax(np.convolve(en[a:b+1],np.ones(9)/9,'same')))
    lo,hi=max(a,core-6),min(b,core+8)
    pre=min(lo,int(m*.35));post=min(n-1-hi,int(m*.3));pi=np.linspace(0,lo,pre+1)[:-1] if pre else np.array([]);po=np.linspace(hi,n-1,post) if post else np.array([])
    mid=m-len(pi)-len(po);u=np.linspace(0,1,max(mid,1));wob=lo+(hi-lo)*(.5-.5*np.cos(u*np.pi)) 
    ix=np.concatenate([pi,wob,po]);i0=np.floor(ix).astype(int).clip(0,n-1);i1=(i0+1).clip(0,n-1);fr=(ix-i0)[:,None]
    S=np.exp(np.log(sp[i0])*(1-fr)+np.log(sp[i1])*fr);A=ap[i0]*(1-fr)+ap[i1]*fr;vo=f0[i0]>0;vo[len(pi):len(pi)+mid]=True
    T=np.arange(len(ix))*.005;note=np.full(len(ix),float(midi));
    if prev:note+= (prev-midi)*np.exp(-T/.035)
    else:note-=1.2*np.exp(-T/.06)
    vib=np.clip((T-.25)/.3,0,1)*.28*np.sin(2*np.pi*5.4*T);F=440*2**((note+vib-69)/12)
    env=np.ones(len(ix));q=min(12,len(ix)//4);env[-q:]=np.linspace(1,.05,q);S=S*(env[:,None]**2)
    S/= (S.mean(1).max()+1e-12);S*=1e-5
    return pw.synthesize(np.where(vo,F,0.),np.ascontiguousarray(S),np.ascontiguousarray(A),FS,5.)
L={'last-orders':dict(sid=12,base=57,verse=["Well the lights are low and the floor is worn","And I sang this song since the day I was born","So pour one more and turn it up loud","I got six old strings and a Fri day crowd","It's last call now but we won't go home","No we won't go home till the band is gone"],bars=2),
'long-way-home':dict(sid=12,base=64,verse=["I left my keys on the kit chen side","And I drove all night with the coast as my guide","There's a dash board light and a song I know","And a hun dred miles of the road to go"],chorus=["It's a long way home","And I don't feel a lone","Turn the ra di o on","Till the dark is gone"],bars=2),
'lighthouse':dict(sid=12,base=62,verse=["When the rain comes in","And the sea turns grey","I will leave a light on","So you find your way"],chorus=["Shine on me","Shine on me","I'll be your light house","When you can't see"],bars=2)}
fix={'Fri':'fry','kit':'kit','chen':'chin','hun':'hun','dred':'dread','ra':'ray','di':'dee','o':'oh','a':'uh','lone':'lone',"It's":"its"}
pent={'last-orders':[57,60,62,64,67,69,72],'long-way-home':[59,62,64,67,69,71,74],'lighthouse':[62,64,66,69,71,74]}
def song(id):
    global SID;init();c=L[id];SID=c['sid'];J=json.load(open(f'songs/{id}.json'));spb=60/J['bpm'];out=np.zeros(int((J['dur']+5)*FS));rnd=random.Random(5);words=[];ends=J['secs'][1:]+[dict(t=J['end']+4*spb)]
    for s,nx in zip(J['secs'],ends):
        ly=c.get(s['name'])
        if not ly:continue
        bars=round((nx['t']-s['t'])/(4*spb));rn=random.Random(s['name']) # same melody each verse
        for p in range(bars//2):
            ws=ly[p%len(ly)].split();B=s['t']+p*8*spb;chd=[x for x in J['chords'] if x[0]<=B+.01][-1][1]
            n=len(ws);span=6.0 if s['name']=='verse' else 6.5;st=span/n;st=max(.5,min(1.0 if s['name']=='verse' else 1.5,round(st*2)/2));
            if n*st>7.5:st=7.5/n
            P=pent[id];hi=s['name']=='chorus';k=rn.choice([2,3]) + (2 if hi else 0);prev=None;t=.0 if hi else .5
            for i,w in enumerate(ws):
                k=max(0,min(len(P)-1,k+rn.choice([-1,0,0,1,1] if i<n/2 else [-1,-1,0,1])))
                d=st*spb if i<n-1 else min(2.2*spb,(8-t)*spb*.9)
                b=t
                if J['id']=='last-orders' and abs(b%1-.5)<.01:b=int(b)+2/3
                a=sing(fix.get(w,w),P[k],d*.97,prev);o=int((B+b*spb-.03)*FS);out[o:o+len(a)]+=a*(.8 if s['e']<.4 else 1);prev=P[k];words.append([round(B+b*spb,2),round(d,2)]);t+=st
    out/=np.abs(out).max()/.7;sf.write(f'songs/{id}_vocals.wav',out,FS);J['words']=words;json.dump(J,open(f'songs/{id}.json','w'));print(id,len(words))
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as P
    with P(3) as e:list(e.map(song,L))
