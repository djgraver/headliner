# turns the raw parts from songs.py and sing.py into the levelled MP3 parts the game plays
from paths import ROOT,WORK
import re
import subprocess,json,shutil
W=WORK+'songs/';G=ROOT+'songs/'
A={'drums':'volume=5.0,equalizer=f=70:t=q:w=1:g=3,equalizer=f=8000:t=q:w=1:g=3,acompressor=threshold=0.25:ratio=3:attack=8:release=90:makeup=1.6,aecho=0.8:0.35:23|37:0.18|0.12,alimiter=limit=0.8',
'bass':'volume=2.6,asoftclip=type=tanh,equalizer=f=90:t=q:w=1:g=2,equalizer=f=900:t=q:w=1:g=3,acompressor=threshold=0.2:ratio=4:attack=10:release=120:makeup=1.5,alimiter=limit=0.6',
'keys':'volume=2.6,highpass=f=160,aecho=0.8:0.5:41|67:0.2|0.14,alimiter=limit=0.55',
'guitar':'volume=1.0,highpass=f=90,alimiter=limit=0.6',
'vocals':'aresample=44100,highpass=f=140,equalizer=f=3000:t=q:w=1.2:g=5,treble=g=4:f=7000,acompressor=threshold=0.12:ratio=4:attack=5:release=120:makeup=2.6,aecho=0.8:0.5:110|230|61:0.16|0.1|0.2,alimiter=limit=0.7'}
# how loud each part should sit, in dB
TG={'drums':-20,'bass':-20,'keys':-27,'guitar':-21,'vocals':-20.5}
from concurrent.futures import ThreadPoolExecutor as P
for s in('last-orders','long-way-home','lighthouse'):json.dump(json.load(open(W+s+'.json')),open(ROOT+f'songs/{s}.json','w'),separators=(',',':'))
def go(x):
    s,k=x;f=re.sub(r'alimiter=limit=([\d.]+)',r'alimiter=limit=\1:level=0',A[k]);i=['ffmpeg','-y','-i',W+f'{s}_{k}.wav'];J=json.load(open(W+s+'.json'));st=k in('drums','keys')
    e=subprocess.run(i+['-af',f+',silenceremove=stop_periods=-1:stop_threshold=-45dB:stop_duration=0.4,volumedetect','-f','null','-'],capture_output=True,text=True).stderr
    mv=float(re.search(r'mean_volume: (-?[\d.]+)',e)[1]);g=TG[k]-mv
    subprocess.run(i+['-v','error','-t',str(J['dur']),'-af',f+f",volume={g:.2f}dB,alimiter=limit=0.89:level=0,apad=whole_dur={J['dur']}",'-ar','44100','-ac','2' if st else '1','-b:a','112k' if st else '64k',G+f'{s}_{k}.mp3'],check=True);return x,round(g,1)
with P(4) as p:print(list(p.map(go,[(s,k) for s in('last-orders','long-way-home','lighthouse') for k in A])))
