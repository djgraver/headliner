from paths import ROOT,WORK
import sherpa_onnx as so,soundfile as sf,numpy as np,os,concurrent.futures as cf,sys
D=WORK+'tts/'
O=WORK+'vo/';os.makedirs(O,exist_ok=True)
def mk(d,f):
    p=D+d+'/'
    return so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=p+f,tokens=p+'tokens.txt',data_dir=p+'espeak-ng-data',noise_scale=.8,noise_scale_w=.9),num_threads=1)))
SH=["Come on!","Yeah!","Woo!","Turn it up!","Let's go!","Play it louder!","One more song!","Encore!","I love this one!","Oh my god, I love this song!","Best band ever!","Go on, mate!","That's it!","Give us a solo!","Guitar!","Oi oi oi!","Legend!","You rock!","Louder!","Whoa, yeah!","This is my song!","Hey! Hey! Hey!","Nice one!","Sick!","Unreal!","Yes! Yes! Yes!","Play another one!","Whoo hoo!","Check out the guitarist!","Rock and roll!"]
CH=["Do you want another drink? I'm heading to the bar.","I saw them last year, they were so good.","Is this the first band or the second one?","Yeah, no, he's running late, he'll be here soon.","Who's got the next round then?","The sound in here is really good tonight.","I can't believe we got this close.","Have you seen Sam anywhere?","That guitar player is really good.","We should do this more often, you know.","Hang on, let me just grab my jacket.","Two pints and a lemonade, thanks.","What did you think of the new album?","I'm going to be so tired tomorrow.","Did you get a photo? Send it to me.","My brother used to play the drums in a band like this.","It's packed in here tonight, isn't it?","Wait, wait, I know this one.","They said it was sold out weeks ago.","Can you hear me? I'll tell you later."]
VO=["Aaaaaah!","Woooooo!","Yeaaaaah!","Heeeeey!","Whoooa!","Waaaaah!"]
HEY=["Hey!","Hey!","Hey!","Hey!","Oi!","Hey!"]
# what the singer says between songs, in the voice that sings them
SAY=["Thank you!","Thank you so much!","Cheers! You lot are brilliant!","How are we all doing tonight?","Are you ready for another one?","Make some noise for the drummer!","On guitar, everybody!","This next one is for you!","Thank you! Good night!","You have been amazing! Good night!"]
jobs=[]
for i in range(60):jobs.append(('v',SH[i%30],(i*7+3)%109,f'sh_{i:02d}',1.05))
for i in range(80):jobs.append(('v',CH[i%20],(i*11+5)%109,f'ch_{i:02d}',1.05))
for i in range(80):jobs.append(('l',CH[(i*3)%20],(i*37+11)%904,f'cl_{i:02d}',1.0))
for i in range(72):jobs.append(('vl'[i%2],VO[i%6],(i*13+1)%109,f'vo_{i:02d}',.55))
for i in range(60):jobs.append(('vl'[i%3==2],HEY[i%6],(i*17+4)%109,f'hey_{i:02d}',1.0))
for i,t in enumerate(SAY):jobs.append(('v',t,99,f'say_{i:02d}',.95))
def run(k):
    import numpy as np
    m={'v':mk('vits-piper-en_GB-vctk-medium','en_GB-vctk-medium.onnx'),'l':mk('vits-piper-en_US-libritts_r-medium','en_US-libritts_r-medium.onnx')}
    for t,s,sid,n,sp in jobs[k::4]:
        if os.path.exists(O+n+'.wav'):continue
        a=m[t].generate(s,sid=sid,speed=sp);sf.write(O+n+'.wav',np.array(a.samples),a.sample_rate)
if __name__=='__main__':
    with cf.ProcessPoolExecutor(4) as e:list(e.map(run,range(4)))
    print(len(os.listdir(O)))
