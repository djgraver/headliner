from paths import ROOT,WORK
# simplify, store the weights in half precision (as they were released), check the numbers
import onnx,numpy as np,time,collections,onnxruntime as ort,onnxsim
from onnx import helper,numpy_helper,TensorProto as TP
m=onnx.load(WORK+'six.onnx');m,ok=onnxsim.simplify(m);print('simplified',ok,len(m.graph.node))
print(collections.Counter(n.op_type for n in m.graph.node))
casts=[]
# the frequency embedding is the same at every moment: keep one column and let it spread; other big constants become weights
for n in list(m.graph.node):
    if n.op_type=='Constant' and n.attribute[0].name=='value':
        a=numpy_helper.to_array(n.attribute[0].t)
        if a.dtype==np.float32 and a.size>64:
            if a.shape==(1,48,512,336):assert (a==a[...,:1]).all();a=a[...,:1]
            m.graph.node.remove(n);m.graph.initializer.append(numpy_helper.from_array(np.ascontiguousarray(a),n.output[0]))
for t in list(m.graph.initializer):
    if t.data_type==TP.FLOAT and np.prod(t.dims)>64:
        a=numpy_helper.to_array(t);h=numpy_helper.from_array(a.astype(np.float16),t.name+'_h');nm=t.name;m.graph.initializer.remove(t);m.graph.initializer.append(h);casts.append(helper.make_node('Cast',[nm+'_h'],[nm],to=TP.FLOAT))
for c in reversed(casts):m.graph.node.insert(0,c)
del m.graph.value_info[:];onnx.checker.check_model(m);onnx.save(m,WORK+'six16.onnx')
r=np.load(WORK+'ref.npz');o=ort.SessionOptions();s=ort.InferenceSession(WORK+'six16.onnx',o,providers=['CPUExecutionProvider']);t=time.time();x,xt=s.run(None,{'mix':r['t'],'mag':r['mag']});print('run',time.time()-t,'s; shapes',x.shape,xt.shape,'max err',abs(x-r['x']).max(),'of',abs(r['x']).max(),abs(xt-r['xt']).max(),'of',abs(r['xt']).max())
# the page loads it in pieces
b=open(WORK+'six16.onnx','rb').read();S=24*2**20
for i in range(0,len(b),S):open(ROOT+f'split/six_{i//S}.bin','wb').write(b[i:i+S])
print('split into',-(-len(b)//S),'pieces,',len(b),'bytes; split/worker.js expects 58276732')
