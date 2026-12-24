from paths import ROOT,WORK
import sys,torch,fractions,warnings,time,numpy as np
warnings.filterwarnings('ignore');sys.path.insert(0,WORK+'demucs')
from demucs.htdemucs import HTDemucs
torch.backends.mha.set_fastpath_enabled(False);torch.serialization.add_safe_globals([HTDemucs,fractions.Fraction])
k=torch.load(WORK+'5c90dfd2-34c22ccb.th',map_location='cpu',weights_only=True)
m=HTDemucs(*k['args'],**k['kwargs']);m.load_state_dict({a:b.float() for a,b in k['state'].items()});m.eval()
N=int(m.segment*m.samplerate);print(m.sources,N,flush=True)
class W(torch.nn.Module):
    def __init__(s,m):super().__init__();s.m=m
    def forward(s,mix,mag):
        cap={}
        m=s.m;m._spec=lambda x:None;m._magnitude=lambda z:mag;m._mask=lambda z,x:cap.setdefault('x',x);m._ispec=lambda z,l:torch.zeros(1)
        y=m(mix);x=cap['x'];f=lambda a:torch.cat([a[:,0:2],a[:,3:5],a[:,2:3]+a[:,5:6]],1)  # drums, bass, vocals, guitar, keys (piano and everything else together)
        return f(x),f(y)
t=torch.randn(1,2,N)*.2;z=m._spec(t);mag=m._magnitude(z);print(mag.shape)
with torch.no_grad():
    s=time.time();ref=m(t);print('torch s',time.time()-s)
    mk,sp=m._mask,m._ispec;w=W(m);x,xt=w(t,mag);print(x.shape,xt.shape)
    torch.onnx.export(w,(t,mag),WORK+'six.onnx',input_names=['mix','mag'],output_names=['x','xt'],opset_version=17,dynamo=False,do_constant_folding=True)
np.savez(WORK+'ref.npz',t=t.numpy(),mag=mag.numpy(),x=x.numpy(),xt=xt.numpy())
