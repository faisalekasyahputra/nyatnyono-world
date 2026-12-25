# Builds every body part and garment of the village cast.
#   blender -b --factory-startup --python qa/tokoh-blender.py [-- --blend out.blend]
# Writes src/tokoh.bin and src/tokoh.json. Nothing is modelled by hand: each part is a
# surface S(u,v) sampled at four densities, so all levels of detail share one shape.
# Coordinates are the game's: +Y up, the character faces +Z, .L is +x.
import json,sys,os,hashlib,pickle,tempfile
import numpy as np
from math import pi,tau
sys.dont_write_bytecode=True;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tokoh_bentuk import bagian,bangun_semua   # the shapes themselves
try:
 import bpy
 from mathutils.bvhtree import BVHTree
 from mathutils import Vector
except ImportError:
 sys.exit('Jalankan lewat Blender')

root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bangun_semua()

# Ambient occlusion. Every part names the neighbours it is normally worn with.
def arah(n):
 i=np.arange(n)+.5
 r=np.sqrt(i/n);a=pi*(1+5**.5)*i
 return np.stack([r*np.cos(a),r*np.sin(a),np.sqrt(np.maximum(0,1-r*r))],1)
DIR=arah(56)
def pohon(names):
 V=[];F=[];n=0
 for name in names:
  p=bagian[name]['lod']
  g=p.get(1) or p.get(0) or p[min(p)]
  V.append(g['p']);F.append(g['f']+n);n+=len(g['p'])
 return BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(F).tolist())
pohonku={}
# Shade is slow to trace, so unchanged parts reuse the last run's result.
simpanan=os.path.join(tempfile.gettempdir(),'nyatnyono-tokoh-ao.pickle')
lama=pickle.load(open(simpanan,'rb')) if os.path.exists(simpanan) else {}
kini={}
for name,b in bagian.items():
 key=tuple(sorted({name,*b['tetangga']}))
 sidik=hashlib.sha1()
 for k in (name,*key):
  for g in bagian[k]['lod'].values():sidik.update(g['p'].tobytes()+g['f'].tobytes())
 sidik=sidik.hexdigest()
 kini[sidik]=hasil=lama.get(sidik) or {}
 for q,g in b['lod'].items():
  if q not in hasil:
   if key not in pohonku:pohonku[key]=pohon(key)
   bvh=pohonku[key];ao=np.ones(len(g['p']))
   for i,(p,n) in enumerate(zip(g['p'],g['n'])):
    n=n/np.linalg.norm(n)
    t=np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0]);t/=np.linalg.norm(t);s=np.cross(n,t)
    o=p+n*.006;tot=0
    for d in DIR:
     w=d[0]*t+d[1]*s+d[2]*n
     hit=bvh.ray_cast(Vector(o),Vector(w),.3)
     tot+=1 if hit[0] is None else min(1,hit[3]/.3)**.7
    ao[i]=tot/len(DIR)
   hasil[q]=ao
  ao=hasil[q]
  # A floor keeps the folds readable: cloth lets light through.
  g['s']=np.clip((.42+.58*ao**.9)*g['s'],0,1)
pickle.dump(kini,open(simpanan,'wb'))

# Interleaved per attribute, little endian. Positions in 1/16384 m, cloth coordinates in 1/2048 m.
out=bytearray();index={}
def put(a):
 while len(out)%4:out.append(0)
 at=len(out);out.extend(a.tobytes());return at
total={}
for name,b in bagian.items():
 row={'slot':b['slot']}
 if b.get('ciri'):row['ciri']=b['ciri']
 lods={}
 for q,g in sorted(b['lod'].items()):
  p=np.round(g['p']*16384);assert abs(p).max()<32767,name
  n=np.round(g['n']/np.linalg.norm(g['n'],axis=1,keepdims=True)*127)
  uv=np.round(g['uv']*2048);assert abs(uv).max()<32767,(name,abs(g['uv']).max())
  w=g['w']/g['w'].sum(1,keepdims=True);w=np.round(w*255).astype(int);w[:,0]+=255-w.sum(1)
  assert w.min()>=0 and g['f'].max()<65536
  lods[q]=[len(p),len(g['f'])*3,put(p.astype('<i2')),put(n.astype('i1')),put(uv.astype('<i2')),put(g['j'].astype('u1')),put(w.astype('u1')),put(np.round(g['s']*255).astype('u1')),put(g['f'].astype('<u2'))]
  total[q]=total.get(q,0)+len(g['f'])
 row['lod']=lods;index[name]=row
open(root+'/src/tokoh.bin','wb').write(out)
json.dump(index,open(root+'/src/tokoh.json','w'),separators=(',',':'))
print('TOKOH',len(index),'bagian',len(out),'byte; segitiga per tingkat',total)
for name,row in index.items():print('  %-18s'%name,{q:v[1]//3 for q,v in row['lod'].items()})

if '--blend' in sys.argv:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 for name,b in bagian.items():
  g=b['lod'].get(1) or b['lod'][min(b['lod'])]
  m=bpy.data.meshes.new(name);m.from_pydata([(x,-z,y) for x,y,z in g['p']],[],g['f'].tolist())
  bpy.context.collection.objects.link(bpy.data.objects.new(name,m))
 bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index('--blend')+1])
