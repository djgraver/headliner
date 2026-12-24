from paths import ROOT,WORK
from PIL import Image;import glob,os,concurrent.futures as cf
R=WORK+'rocketbox/Assets/Avatars/Adults/';O=ROOT+'assets/people/'
band=['Female_Party_02','Male_Adult_09','Male_Adult_04','Male_Adult_20']
def go(d):
    id=os.path.basename(d);b=id in band
    for f in glob.glob(d+'/Textures/*.tga'):
        k=os.path.basename(f)[:-4].split('_',1)[1]
        p,t=k.split('_')[:2]
        if t!='color' and not b: continue
        im=Image.open(f)
        if p=='opacity':
            if t=='color': im.convert('RGBA').resize((1024,512) if b else (512,256),Image.LANCZOS).save(O+f'{id}_opacity.webp',quality=82)
            continue
        s=(2048 if t!='specular' else 1024) if b else (1024 if p=='body' else 512)
        if t=='normal': s=1024
        im.convert('RGB').resize((s,s),Image.LANCZOS).save(O+f'{id}_{p}_{t}.jpg',quality=84 if b else 80)
with cf.ProcessPoolExecutor(4) as e:list(e.map(go,[d for d in glob.glob(R+'*') if os.path.isdir(d+'/Textures')]))
