from paths import ROOT,WORK
import mido,random,json,subprocess,os,sys
W=WORK+'songs/';os.makedirs(W,exist_ok=True)
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
N={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def root(c):
    r=c[:2] if len(c)>1 and c[1]=='#' else c[:1];return N[r],c[len(r):]
def tones(c):
    r,q=root(c);t=[0,3,7] if q.startswith('m') else [0,4,7]
    if '7' in q:t.append(10)
    return [r+x for x in t]
# sections: name, energy 0..1, chords one per bar
S={}
bl=['A7','A7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7']
S['last-orders']=dict(title='Last Orders',key='A blues',bpm=116,style='shuffle',secs=[
 ('intro',.45,['A7','A7','E7','E7']),('verse',.55,bl),('verse',.62,bl),('solo',.95,bl),('verse',.6,bl),('breakdown',.25,['A7']*8),('solo',1.0,bl),('outro',.8,['D7','D7','A7','A7','E7','D7','A7','A7'])])
v=['Em','C','G','D'];ch=['G','D','Em','C']
S['long-way-home']=dict(title='Long Way Home',key='E minor / G major',bpm=138,style='rock',secs=[
 ('intro',.6,v*2),('verse',.45,v*4),('chorus',.95,ch*4),('verse',.55,v*4),('chorus',1.0,ch*4),('breakdown',.2,['Em','Em','C','C','G','G','D','D']),('solo',.9,v*4),('chorus',1.0,ch*4),('outro',.85,['G','D','Em','C','G'])])
v2=['D','A','Bm','G'];c2=['G','A','D','Bm']
S['lighthouse']=dict(title='Lighthouse',key='D major',bpm=76,style='ballad',secs=[
 ('intro',.15,v2),('verse',.25,v2*2),('chorus',.6,c2*2),('verse',.35,v2*2),('chorus',.75,c2*2),('solo',.95,v2*2),('chorus',1.0,c2*2),('outro',.3,['D','A','Bm','G','D'])])
def build(id,s):
    rnd=random.Random(id);bpm=s['bpm'];sw=s['style']=='shuffle';T=480;spb=60/bpm
    tr={k:[] for k in('drums','bass','keys','guitar')};hits=[];beats=[];secs=[];chords=[];mel=[]
    def pos(b): # swing eighths
        i=int(b);f=b-i
        if sw and abs(f-.5)<.01:f=2/3
        return i+f
    def nt(k,b,d,n,vel,hum=.006):
        b0=pos(b)+rnd.gauss(0,hum/spb*.6);tr[k].append((max(0,b0),d,int(n),max(1,min(127,int(vel+rnd.gauss(0,4))))))
    lead=4 # count-in beats
    def dr(b,n,vel):
        nt('drums',b,.12,n,vel,.004);ty={36:'k',38:'s',37:'s',42:'h',46:'h',51:'r',49:'c',57:'c',45:'t',47:'t',50:'t',43:'t',75:'x'}[n];hits.append([round(pos(b)*spb,3),ty,round(vel/127,2)])
    for i in range(4):dr(i,75,100)
    b=lead;st=s['style'];ns=len(s['secs'])
    for si,(nm,e,cs) in enumerate(s['secs']):
        secs.append(dict(t=round(b*spb,3),name=nm,e=e))
        for bi,c in enumerate(cs):
            last=bi==len(cs)-1;end=last and si==ns-1
            r,q=root(c);tn=tones(c);br=28+((r-4)%12);chords.append([round(b*spb,3),c])
            if end:
                dr(b,49,120);dr(b,57,115);dr(b,36,120);nt('bass',b,4,br,110)
                for x in tn:nt('keys',b,4,60+(x%12),80);nt('guitar',b,4,52+((x-4)%12),105)
                b+=4;continue
            v=60+e*60
            # drums
            if bi==0 and e>.4:dr(b,49,v)
            quiet=e<.3;fill=last and not quiet
            if st=='shuffle':
                for i in range(4):
                    if not quiet:
                        dr(b+i,51 if e>.8 else 42,v*.8);dr(b+i+.5,51 if e>.8 else 42,v*.55)
                    else:dr(b+i,42,55)
                dr(b,36,v);dr(b+2,36,v*.95)
                if e>.5:dr(b+2.5,36,v*.7)
                if not fill:dr(b+1,38 if not quiet else 37,v);dr(b+3,38 if not quiet else 37,v)
            elif st=='rock':
                for i in range(8):
                    if quiet and i%2:continue
                    if e>.85:
                        if i%2==0:dr(b+i/2,46 if nm!='solo' else 51,v*.8)
                    else:dr(b+i/2,42,v*(.8 if i%2==0 else .5))
                dr(b,36,v)
                if not quiet:
                    dr(b+1.5,36,v*.8);dr(b+2,36,v*.95)
                    if bi%2:dr(b+2.5,36,v*.8)
                    if not fill:dr(b+1,38,v);dr(b+3,38,v)
            else:
                for i in range(8):
                    if e<.2:
                        if i%4==0:dr(b+i/2,42,45)
                    else:dr(b+i/2,51 if e>.7 else 42,v*(.75 if i%2==0 else .45))
                if e>=.2:
                    dr(b,36,v)
                    dr(b+2.5,36,v*.75)
                    if not fill:dr(b+2,38 if e>.4 else 37,v)
            if fill:
                if st=='ballad':seq=[(2,38),(2.5,38),(3,50),(3.25,47),(3.5,45),(3.75,43)]
                elif sw:seq=[(1,38),(2,38),(2.5,38),(3,47),(3.5,43)]
                else:seq=[(1,38),(2,38),(2.25,38),(2.5,38),(2.75,50),(3,50),(3.25,47),(3.5,45),(3.75,43)]
                for x,n in seq:dr(b+x,n,v*(.75+.08*x))
            # bass
            bv=70+e*40
            if st=='shuffle':
                w=[0,4,7,9] if bi%2==0 else [12,9,7,4]
                if quiet:nt('bass',b,.5,br,bv);nt('bass',b+1.5,.4,br,bv*.8)
                else:
                    for i,x in enumerate(w):nt('bass',b+i,.6,br+x,bv);(rnd.random()<.35 and nt('bass',b+i+.5,.25,br+x,bv*.75))
            elif st=='rock':
                if quiet:nt('bass',b,3.8,br,bv)
                else:
                    for i in range(8):nt('bass',b+i/2,.42,br+(7 if (i==7 and bi%2) else 0),bv*(1 if i%2==0 else .86))
            else:
                if e<.2:nt('bass',b,3.8,br,bv*.8)
                else:nt('bass',b,1.4,br,bv);nt('bass',b+1.5,.4,br,bv*.8);nt('bass',b+2,1.4,br+7 if e>.5 else br,bv);nt('bass',b+3.5,.4,br+(12 if e>.5 else 0),bv*.8)
            # keys
            kv=42+e*22;vo=sorted(57+((x-9)%12) for x in tn)
            if st=='ballad':
                for i in range(8):nt('keys',b+i/2,.9,vo[[0,1,2,1,2,1,0,1][i]%len(vo)]+(12 if i in(2,4) else 0),kv)
                if e>.5:
                    for x in vo:nt('keys',b,3.9,x,kv*.9)
            elif st=='shuffle':
                for x in vo:nt('keys',b+.5,.3,x,kv);nt('keys',b+2.5,.3,x,kv)
            else:
                for x in vo:nt('keys',b,3.9,x,kv*.85)
            # guide guitar
            gv=70+e*40;g=40+((r-4)%12)
            if nm=='solo':
                pent={'last-orders':[69,72,74,75,76,79,81],'long-way-home':[64,67,69,71,74,76,79],'lighthouse':[62,64,66,69,71,74,76]}[id]
                p=rnd.randrange(3);k=0
                while k<4:
                    d=rnd.choice([.5,.5,.5,1,1,1.5]) if st!='rock' else rnd.choice([.5,.5,1]);d=min(d,4-k)
                    p=max(0,min(6,p+rnd.choice([-2,-1,-1,1,1,2])));
                    if rnd.random()>.1:nt('guitar',b+k,d*.95,pent[p],gv)
                    k+=d
            elif st=='shuffle':
                for i in range(4):
                    for o in([0,7],[0,9])[i%2]:nt('guitar',b+i,.55,g+o,gv);nt('guitar',b+i+.5,.25,g+o,gv*.8)
            elif quiet or (st=='ballad' and e<.5):
                for i in range(8):nt('guitar',b+i/2,1.2,g+12+[0,7,12,7,16 if q!='m' and not q.startswith('m') else 15,12,7,12][i]-12,gv*.8)
            elif e<.7 and st=='rock':
                for i in range(8):
                    for o in(0,7):nt('guitar',b+i/2,.25,g+o,gv*(1 if i%2==0 else .8))
            else:
                for x,d in((0,1.4),(1.5,.45),(2,1.9)):
                    for o in(0,7,12):nt('guitar',b+x,d,g+o,gv)
            b+=4
    beats=[round(i*spb,4) for i in range(b+1)]
    prog={'drums':None,'bass':33 if st!='ballad' else 33,'keys':{'shuffle':16,'rock':18,'ballad':4}[st],'guitar':29 if st!='rock' else 30}
    for k,ev in tr.items():
        m=mido.MidiFile(ticks_per_beat=T);t=mido.MidiTrack();m.tracks.append(t);t.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
        c=9 if k=='drums' else 0
        if prog[k] is not None:t.append(mido.Message('program_change',program=prog[k],channel=c))
        x=[]
        for bb,d,n,vv in ev:x+=[(int(bb*T),1,n,vv),(int((bb+d)*T),0,n,0)]
        x.sort();p=0
        for tt,on,n,vv in x:t.append(mido.Message('note_on' if on else 'note_off',note=n,velocity=vv,channel=c,time=tt-p));p=tt
        t.append(mido.MetaMessage('end_of_track',time=T*6));m.save(W+f'{id}_{k}.mid')
        subprocess.run(['fluidsynth','-ni','-q','-g','0.7','-r','44100','-o','synth.reverb.level=0.25','-F',W+f'{id}_{k}.wav',SF,W+f'{id}_{k}.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    J=dict(id=id,title=s['title'],key=s['key'],bpm=bpm,dur=round(b*spb+3,2),start=round(lead*spb,3),end=round((b-4)*spb,3),beats=beats,secs=secs,hits=sorted(hits),chords=chords)
    json.dump(J,open(W+id+'.json','w'));print(id,J['dur'],len(hits))
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as P
    with P(4) as e:list(e.map(build,S.keys(),S.values()))
