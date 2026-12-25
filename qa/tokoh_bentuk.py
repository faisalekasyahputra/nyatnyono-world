# The shapes of the village cast, as surfaces S(u,t). Used by tokoh-blender.py.
# u runs once around a limb or body (0 and 1 are the seam at the back), t runs along it in
# key units: t=2.5 lies halfway between the third and fourth key ring.
import numpy as np
from math import pi,tau
bagian={}
TULANG=['Pelvis','Spine','Neck','Head','UpperArm.R','Forearm.R','Hand.R','UpperArm.L','Forearm.L','Hand.L',
 'Thigh.R','Shin.R','Foot.R','Thigh.L','Shin.L','Foot.L','KainDepan','KainDepan2','KainBelakang','KainBelakang2']
NO={n:i for i,n in enumerate(TULANG)}
CERMIN=np.array([NO[n[:-1]+{'R':'L','L':'R'}[n[-1]]] if n[-2:] in('.R','.L') else i for i,n in enumerate(TULANG)])
# Joint heights of villager.js at rest. Head-local shapes are written relative to KEPALA.
KEPALA,LEHER,PINGGUL,LUTUT=1.578,1.435,.85,.46

def halus(a,b,x):
 t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def pow_(v,p):return np.sign(v)*np.abs(v)**p
def gauss(x,s):return np.exp(-(x/s)**2)

# Monotone cubic through key rings, so a sleeve never bulges between two keys.
def kurva(keys,lurus=False):
 K=np.array(keys,float);d=np.diff(K,axis=0);m=np.zeros_like(K)
 if len(K)>2:
  a,b=d[:-1],d[1:];ok=a*b>0
  m[1:-1]=np.where(ok,2*a*b/np.where(ok,a+b,1),0)
 m[0],m[-1]=d[0],d[-1]
 def f(t):
  t=np.clip(t,0,len(K)-1);i=np.minimum(t.astype(int),len(K)-2);x=(t-i)[...,None]
  p,q=K[i],K[i+1]
  if lurus:return p+(q-p)*x
  return p*(1+2*x)*(1-x)**2+m[i]*x*(1-x)**2+q*x*x*(3-2*x)+m[i+1]*x*x*(x-1)
 return f
# A stack of horizontal rings: y,cx,cz,rx,front radius,back radius,squareness.
def tabung(keys,hias=None,lurus=False,miring=0):
 f=kurva([list(k)+[2.2]*(7-len(k)) for k in keys],lurus)
 def S(u,t):
  k=f(t);a=tau*u;s,c=np.sin(a),-np.cos(a);e=2/k[...,6]
  r=1+(hias(u,t,s,c,k[...,0]) if hias else 0)
  x=k[...,3]*pow_(s,e)*r;z=np.where(c>0,k[...,4],k[...,5])*pow_(c,e)*r
  return np.stack([k[...,1]+x,k[...,0]+miring*z,k[...,2]+z],-1)
 return S
# A tube along a path: x,y,z,half thickness across the path,half thickness along ref.
def selang(keys,ref=(0,0,1),hias=None,lurus=False):
 f=kurva([list(k)+[2]*(6-len(k)) for k in keys],lurus);top=len(keys)-1;ref=np.array(ref,float)
 def S(u,t):
  k=f(t);d=f(np.minimum(t+.05,top))[...,:3]-f(np.maximum(t-.05,0))[...,:3]
  d=d/np.maximum(1e-9,np.linalg.norm(d,axis=-1,keepdims=True))
  b=ref-d*(d@ref)[...,None];b=b/np.linalg.norm(b,axis=-1,keepdims=True);a=np.cross(b,d)
  w=tau*u;e=2/k[...,5];r=1+(hias(u,t,np.sin(w),-np.cos(w),k[...,1]) if hias else 0)
  return k[...,:3]+a*(k[...,3]*pow_(-np.cos(w),e)*r)[...,None]+b*(k[...,4]*pow_(np.sin(w),e)*r)[...,None]
 return S
# A strip lying on another surface, for plackets, pockets, straps and hems.
def tempel(S,u0,u1,t0,t1,tebal=.004,arah=1):
 def T(u,t):
  # Five columns: wall, face, wall. u beyond 0..1 folds down to the cloth below.
  h=np.clip(np.minimum(u,1-u)/.08,0,1);U=u0+(u1-u0)*np.clip((u-.08)/.84,0,1);W=t0+(t1-t0)*t
  e=2e-3;n=np.cross(S(U+e,W)-S(U-e,W),S(U,W+e)-S(U,W-e))*arah
  n=n/np.maximum(1e-12,np.linalg.norm(n,axis=-1,keepdims=True))
  return S(U,W)+n*(tebal*(h*1.5-.5))[...,None]
 return T

# A small shield, for badges on surfaces whose rows run the other way.
def perisai(S,w,t0,t1,tebal,lebar):
 def T(u,t):b=w*np.interp(t,[0,.5,1],lebar);return tempel(S,.5-b,.5+b,t0,t1,tebal,-1)(u,t)
 return T
PERISAI={1:(np.array([0,.09,.5,.91,1]),[0,.5,1]),2:(np.array([.09,.91]),[0,1])}

# Sample a surface. A row written ('|',t) gets a hard edge, ('=',t) splits without one.
def kisi(S,us,ts,balik=None,terbuka=False):
 us=np.array(us,float);rows=[];pisah=set()
 for t in ts:
  if isinstance(t,tuple):
   pisah.add(len(rows))
   rows+= [(t[1],-1),(t[1],1)] if t[0]=='|' else [(t[1],0),(t[1],0)]
  else:rows.append((float(t),0))
 T=np.array([r[0] for r in rows]);sisi=np.array([r[1] for r in rows])
 U,V=np.meshgrid(us,T);P=S(U,V);e=.004;h=.012
 lo=V-np.where(sisi[:,None]==1,0,h);hi=V+np.where(sisi[:,None]==-1,0,h)
 top=max(T);lo=np.clip(lo,0,top);hi=np.clip(hi,0,top)
 du=S(U+e,V)-S(U-e,V)
 if terbuka:du=S(np.clip(U+e,0,1),V)-S(np.clip(U-e,0,1),V)
 N=np.cross(du,S(U,hi)-S(U,lo))
 l=np.linalg.norm(N,axis=-1,keepdims=True);bad=l[...,0]<1e-12;N=N/np.maximum(l,1e-12)
 # Poles take the average direction of their neighbours.
 for j in range(len(T)):
  if bad[j].any() or np.ptp(P[j],axis=0).max()<1e-6:
   k=j+1 if j+1<len(T) and not np.ptp(P[j+1],axis=0).max()<1e-6 else j-1
   m=N[k].mean(0);N[j]=m/max(1e-9,np.linalg.norm(m))
 if balik is None:balik=((P-P.mean(1,keepdims=True))*N).sum()<0
 if balik:N=-N
 lebar=np.linalg.norm(np.diff(P,axis=1),axis=-1).sum(1).mean()
 panjang=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=-1).mean(1))])
 UV=np.stack([U*lebar,np.broadcast_to(panjang[:,None],U.shape)],-1)
 m=len(us);F=[]
 for j in range(len(T)-1):
  if j in pisah:continue
  for i in range(m-1):
   a,b,c,d=j*m+i,j*m+i+1,(j+1)*m+i,(j+1)*m+i+1
   F+= [[a,b,c],[b,d,c]] if (i+j)%2 else [[a,b,d],[a,d,c]]
 F=np.array(F);p=P.reshape(-1,3)
 F=F[np.linalg.norm(np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]),axis=1)>1e-8]
 if balik:F=F[:,::-1]
 return dict(p=p,n=N.reshape(-1,3),uv=UV.reshape(-1,2),f=F,u=U.ravel(),t=V.ravel())

def keping(S,lod,bobot,cermin=False,bayang=None,balik=None,uv=None,terbuka=False):
 return dict(S=S,lod=lod,bobot=bobot,cermin=cermin,bayang=bayang,balik=balik,uv=uv,terbuka=terbuka)
# One part is one colour slot made of pieces; mirrored pieces appear on both sides.
PEMAIN={'leher','rambut_topi','rambut_pendek','tangan','genggam','celana','sepatu','kemeja','kerah_kemeja','plaket_kemeja','plaket_kemeja_kancing','saku','lengan_pendek','lengan_bawah','helm','helm_kaca','ransel','ransel_tali','ransel_saku'}
# Coarse levels cut corners, so thin layers over a shirt stand off a little further there.
LAPIS={'celemek','sorban','ransel_tali','dasi','plaket_koko','plaket_kemeja','plaket_wanita','sabuk','selempang','selempang_kerudung'}
def tambah(nama,slot,pieces,tetangga=(),ciri=None):
 lods={}
 for q in range(0 if nama in PEMAIN else 1,4):
  A=[]
  for k in pieces:
   if q not in k['lod']:continue
   us,ts=k['lod'][q];us=np.linspace(0,1,us+1) if isinstance(us,int) else us
   g=kisi(k['S'],us,ts,k['balik'],k['terbuka'])
   if nama in LAPIS and q>1:g['p']=g['p']+g['n']*[.009,.016][q-2]
   W=k['bobot'](g['p'],g['u'],g['t'])
   s=np.ones(len(g['p'])) if k['bayang'] is None else k['bayang'](g['p'],g['u'],g['t'])
   uv=g['uv'] if k['uv'] is None else k['uv'](g['p'],g['u'],g['t'],g['uv'])
   A.append((g['p'],g['n'],uv,g['f'],W,s))
   if k['cermin']:
    M=np.array([-1,1,1]);A.append((g['p']*M,g['n']*M,uv,g['f'][:,::-1],W[:,CERMIN],s))
  if not A:continue
  n=np.cumsum([0]+[len(a[0]) for a in A[:-1]]);W=np.concatenate([a[4] for a in A])
  j=np.argsort(-W,axis=1,kind='stable')[:,:4];w=np.take_along_axis(W,j,1);j=np.where(w>1e-3,j,0);w=np.where(w>1e-3,w,0)
  lods[q]=dict(p=np.concatenate([a[0] for a in A]),n=np.concatenate([a[1] for a in A]),uv=np.concatenate([a[2] for a in A]),
   f=np.concatenate([a[3]+k for a,k in zip(A,n)]),j=j,w=w,s=np.concatenate([a[5] for a in A]))
 bagian[nama]=dict(slot=slot,lod=lods,tetangga=list(tetangga),ciri=ciri)

# ---- Skin weights ----
def W(n,**k):
 w=np.zeros((n,len(TULANG)))
 for key,v in k.items():w[:,NO[key.replace('_','.')]]+=v
 return w
def kaku(nama):return lambda p,u,t:W(len(p),**{nama:1})
def bobot_badan(p,u,t):
 x,y,z=p.T;a=np.abs(x)
 dada=halus(.86,1.04,y);bahu=.5*halus(.12,.215,a)*halus(1.17,1.33,y)
 # The hem bends like the trousers in front, or a raised thigh cuts through the shirt; the tail stays above the seat.
 ekor=(1-halus(.74,.90,y))*(.25+.75*halus(-.07,.07,z));kiri=halus(-.05,.05,x)
 w=W(len(p),Pelvis=(1-dada)*(1-ekor),Spine=dada*(1-bahu),Thigh_L=(1-dada)*ekor*kiri,Thigh_R=(1-dada)*ekor*(1-kiri))
 w[:,NO['UpperArm.L']]=dada*bahu*(x>0);w[:,NO['UpperArm.R']]=dada*bahu*(x<=0);return w
def bobot_gamis(p,u,t):
 y=p[:,1];w=bobot_badan(p,u,t);k=bobot_kain(p,u,t);m=(y<.88)[:,None]
 return np.where(m,k,w)
def bobot_lengan(p,u,t):
 x,y,z=p.T
 spine=(1-halus(.12,.215,x))*halus(1.17,1.28,y);siku=halus(1.075,.965,y);tangan=halus(.835,.79,y)*.6
 return W(len(p),Spine=spine,UpperArm_L=(1-spine)*(1-siku),Forearm_L=(1-spine)*siku*(1-tangan),Hand_L=(1-spine)*siku*tangan)
def bobot_kain(p,u,t):
 x,y,z=p.T
 depan=halus(-.085,.085,z);bawah=halus(.54,.38,y);atas=halus(.70,.86,y)
 return W(len(p),Pelvis=atas,KainDepan=(1-atas)*depan*(1-bawah),KainDepan2=(1-atas)*depan*bawah,
  KainBelakang=(1-atas)*(1-depan)*(1-bawah),KainBelakang2=(1-atas)*(1-depan)*bawah)
def bobot_celana(p,u,t):
 x,y,z=p.T
 atas=np.maximum(halus(.74,.90,y),.8*halus(.70,.74,y)*halus(.10,.02,np.abs(x))*halus(.02,-.08,z));lutut=halus(.53,.39,y);kiri=halus(-.05,.05,x)
 return W(len(p),Pelvis=atas,Thigh_L=(1-atas)*(1-lutut)*kiri,Thigh_R=(1-atas)*(1-lutut)*(1-kiri),Shin_L=(1-atas)*lutut)
# A free surface through rings of eight points; rows list the five of the left half, front to back.
def jala(rows):
 K=np.array([[*r,*[(-x,y,z) for x,y,z in r[3:0:-1]]] for r in rows],float);f=kurva(K.reshape(len(rows),24))
 def S(u,t):
  k=f(t).reshape(*np.shape(t),8,3);a=((.5-u)%1)*8;i=np.floor(a).astype(int);x=(a-i)[...,None]
  P=[np.take_along_axis(k,((i+d)%8)[...,None,None],-2)[...,0,:] for d in (-1,0,1,2)]
  return .5*((2*P[1])+(P[2]-P[0])*x+(2*P[0]-5*P[1]+4*P[2]-P[3])*x*x+(3*P[1]-P[0]-3*P[2]+P[3])*x**3)
 return S

# ---- Head ----
def bentuk_kepala(wanita=False):
 k=.955 if wanita else 1
 rows=[ # y,cz,rx,rz,squareness
  (-.168,.062,.022,.026,2),(-.159,.050,.052*k,.058,2),(-.138,.032,.080*k,.092,2.1),(-.112,.014,.099*k,.117,2.15),(-.078,.003,.112*k,.132,2.2),
  (-.045,-.004,.119,.141,2.2),(-.010,-.010,.126,.148,2.2),(.030,-.014,.131,.153,2.2),(.080,-.018,.129,.151,2.2),(.125,-.021,.111,.133,2.1),(.158,-.021,.076,.094,2),(.176,-.021,.030,.040,2),(.179,-.021,0,0,2)]
 f=kurva(rows)
 def S(u,t):
  r=f(t);a=tau*u;s,c=np.sin(a),-np.cos(a);e=2/r[...,4]
  x=r[...,2]*pow_(s,e);z=r[...,1]+r[...,3]*pow_(c,e);y=r[...,0]
  d=np.where(c>0,1,0)
  hidung=(.026 if wanita else .031)*gauss(x,.0165)*np.where(y<-.043,halus(-.066,-.043,y),1-halus(-.040,.030,y)*.94)*halus(-.07,-.043,y)
  soket=-.0075*(gauss(np.abs(x)-.047,.027))*gauss(y-.006,.020)
  alis=.0045*gauss(np.abs(x)-.045,.040)*gauss(y-.042,.017)
  pipi=.005*gauss(np.abs(x)-.066,.030)*gauss(y+.040,.030)
  bibir=.006*gauss(x,.030)*gauss(y+.099,.014)-.0035*gauss(x,.034)*gauss(y+.124,.009)
  dagu=.005*gauss(x,.032)*gauss(y+.150,.014)
  z=z+d*(hidung+soket+alis+pipi+bibir+dagu)
  return np.stack([x,y+KEPALA,z],-1)
 return S
Y0,YS,Y1=-.185,-.045,.095
def uv_muka(p,u,t,uv):
 x,y,z=p[:,0],p[:,1]-KEPALA,p[:,2]
 U=np.clip(.5+x/.30,.03,.97);blk=(np.abs(u-.5)>.27);U=np.where(blk,np.where(x>=0,.97,.03),U)
 # 0..1 is the mouth half, 2..3 the eye half. Rows on the split belong to the half they were made for.
 atas=t>=BELAH;dup=np.isclose(t,BELAH)
 if dup.any():
  i=np.where(dup)[0];atas=atas.copy();atas[i[:len(i)//2]]=False
 return np.stack([U,np.where(atas,2+np.clip((y-YS)/(Y1-YS),0,1),np.clip((y-Y0)/(YS-Y0),0,1))],1)
BELAH=5.0
def telinga():
 # A flattened cup standing slightly away from the skull.
 return selang([(.118,KEPALA-.050,-.012,.004,.006),(.128,KEPALA-.036,-.014,.010,.014),(.134,KEPALA-.006,-.018,.011,.021),(.136,KEPALA+.018,-.020,.010,.018),(.128,KEPALA+.030,-.020,.003,.006)])
def uv_kulit(p,u,t,uv):return np.tile([.97,.9],(len(p),1))
KOL=np.array([0,.09,.18,.25,.31,.36,.405,.44,.468,.5,.532,.56,.595,.64,.69,.75,.82,.91,1])
def kepala():
 for nama,w in (('muka_pria',False),('muka_wanita',True)):
  baris=[0,1,2,2.7,3.2,4,4.6,('=',BELAH),5.5,6.2,7.1,8,9,10,12]
  tambah(nama,'kulit',[keping(bentuk_kepala(w),{1:(KOL,baris),2:(KOL[[0,2,4,6,9,12,14,16,18]],[0,2,3.2,('=',BELAH),6.2,8,10,12])},kaku('Head'),uv=uv_muka),
   keping(telinga(),{1:(5,[0,1,2.4,4]),2:(3,[0,2.4,4])},kaku('Head'),cermin=True,uv=uv_kulit)],['leher'])
 # Far away the head is part of the body mesh; a dark band stands in for brows and eyes.
 S=bentuk_kepala()
 tambah('kepala_jauh','kulit',[keping(S,{3:(np.array([0,.18,.34,.5,.66,.82,1]),[0,2.5,6.4,9.4,12])},kaku('Head'),bayang=lambda p,u,t:np.where((np.abs(u-.5)<.2)&(np.abs(t-6.4)<.1),.62,1))])
 S=tabung([(1.472,0,-.022,.058,.060,.060),(1.44,0,-.018,.060,.058,.062),(1.40,0,-.010,.064,.058,.064),(1.355,0,-.004,.082,.066,.074)])
 tambah('leher','kulit',[keping(S,{0:(16,[0,1,2,3]),1:(10,[0,1.5,3]),2:(6,[0,3])},lambda p,u,t:W(len(p),Head=.7*halus(1.41,1.47,p[:,1]),Neck=1-.7*halus(1.41,1.47,p[:,1])-halus(1.41,1.365,p[:,1]),Spine=halus(1.41,1.365,p[:,1])))],['muka_pria'])

def rambut():
 # Under a cap only the sides and the nape show. The front dives inside the forehead.
 k=lambda y,cz,rx,rf,rb,n=2.2:(KEPALA+y,0,cz,rx,rf,rb,n)
 S=tabung([k(-.078,-.030,.098,.030,.112),k(-.062,-.030,.117,.050,.128),k(-.020,-.028,.131,.078,.142),k(.035,-.026,.137,.098,.146),k(.095,-.024,.134,.118,.142)])
 u=np.array([0,.07,.14,.20,.25,.29,.33,.37]);u=np.concatenate([u,1-u[::-1]])
 lod={0:(np.concatenate([np.linspace(0,.37,12),1-np.linspace(0,.37,12)[::-1]]),[0,.5,1,2,3,4]),1:(u,[0,.6,1.6,3,4]),2:(np.array([0,.14,.25,.36,.64,.75,.86,1]),[0,1.6,4])}
 def buang(p,u,t):return kaku('Head')(p,u,t)
 tambah('rambut_topi','rambut',[keping(S,lod,buang)],['muka_pria','leher'])
 # A full head of short hair with a side parting and a little lift at the front.
 def ikal(u,t,s,c,y):
  belah=.045*gauss(s-.35,.10)*halus(1.5,3.5,t)*(t<6)
  return .028*np.sin(9*tau*u+2.2*t)*halus(.2,1.5,t)*halus(6.6,5,t)*.5-belah
 S=tabung([k(-.082,-.030,.096,.030,.112),k(-.060,-.030,.118,.050,.130),k(-.015,-.028,.133,.080,.146),k(.045,-.026,.140,.108,.152),k(.092,-.022,.141,.132,.153),k(.128,-.016,.136,.154,.148),k(.166,-.014,.112,.142,.126),k(.192,-.018,.066,.086,.080),k(.200,-.022,0,0,0)],ikal)
 tambah('rambut_pendek','rambut',[keping(S,{0:(28,[0,.5,1,2,3,3.6,4.2,5,5.6,6.2,7,8]),1:(18,[0,1,2.2,3.5,4.3,5.2,6.2,7,8]),2:(9,[0,1.6,4,5.4,6.6,8]),3:(6,[0,3,5.6,8])},kaku('Head'))],['muka_pria','leher'])
 # Thin hair of an old man: the crown is bare.
 S=tabung([k(-.076,-.030,.094,.030,.110),k(-.050,-.030,.120,.050,.132),k(.000,-.028,.134,.070,.146),k(.050,-.026,.137,.080,.150),k(.088,-.028,.128,.070,.140)])
 tambah('rambut_tua','rambut',[keping(S,{1:(u,[0,1,2,3,4]),2:(np.array([0,.14,.25,.36,.64,.75,.86,1]),[0,2,4])},kaku('Head'))],['muka_pria','leher'])

def tutup_kepala():
 k=lambda y,rx,rz,cz=-.017,n=2.15:(KEPALA+y,0,cz,rx,rz,rz,n)
 # Peci: a snug oval, slightly narrower at the top, with a shallow fold across the crown.
 S=tabung([k(.092,.120,.139),k(.076,.1345,.1555),k(.078,.1375,.1585),k(.130,.1365,.1575),k(.186,.1315,.1525),k(.192,.127,.148),k(.194,.085,.112),k(.193,0,0)],
  lambda u,t,s,c,y:0,lurus=True,miring=.10)
 tambah('peci','tutup',[keping(S,{0:(28,[0,('|',1.5),3,('|',4.4),6,7]),1:(16,[0,('|',1.5),('|',4.4),7]),2:(9,[1.5,('|',4.4),7]),3:(6,[1.5,('|',4.4),7])},kaku('Head'),
  bayang=lambda p,u,t:np.where(t>5.9,.8,1))],['muka_pria','leher'])

# ---- Upper body ----
def lipat_badan(kuat=1,fase=0.):
 # Cloth hangs from the chest: folds start at the ribs and open towards the hem.
 def f(u,t,s,c,y):
  a=halus(1.20,.76,y)*kuat
  return a*(.030*np.cos(tau*5*u+.8+fase)+.022*np.cos(tau*8*u+2.1-fase)+.012*np.cos(tau*13*u))+.016*kuat*np.sin(38*y+9*np.abs(s))*gauss(y-.99,.10)*np.abs(s)**2
 return f
BADAN=[(1.414,0,-.008,.064,.056,.064,2),(1.388,0,-.006,.092,.070,.080,2.1),(1.366,0,-.004,.134,.084,.092,2.3),(1.338,0,-.002,.172,.097,.103,2.45),(1.290,0,0,.193,.111,.112,2.55),
 (1.210,0,0,.190,.124,.116,2.5),(1.120,0,0,.181,.122,.108,2.45),(1.000,0,0,.177,.121,.109,2.4),(.880,0,0,.189,.133,.128,2.4)]
def lengan(nama,slot,akhir,lebar=1.,lipat=1.,tet=(),manset=None):
 # akhir: wrist height of the sleeve. The cap starts inside the shoulder like a set-in sleeve.
 K=[(.112,1.292,0,.050,.058),(.160,1.287,0,.055,.070),(.193,1.266,0,.060,.077),(.212,1.222,0,.0595,.073),(.217,1.150,0,.0575,.067),(.219,1.060,0,.0555,.063),(.219,1.015,-.002,.0555,.063),(.219,.955,0,.053,.058),(.219,.870,0,.049,.052),(.218,.800,0,.047,.049)]
 K=[(x,y,z,a*(1 if y>1.24 else lebar),b*(1 if y>1.24 else lebar)) for x,y,z,a,b in K if y>akhir+.02]
 ka=np.interp(akhir,[.80,.87,.955,1.06,1.15,1.24],[.047,.049,.053,.0555,.0575,.060])*lebar;kb=np.interp(akhir,[.80,.87,.955,1.06,1.15,1.24],[.049,.052,.058,.063,.067,.073])*lebar
 K+= [(.219,akhir,0,ka,kb),(.219,akhir-.003,0,ka-.005,kb-.005),(.219,akhir+.035,0,ka-.014,kb-.014)];n=len(K)-1
 def h(u,t,s,c,y):
  return lipat*(.055*np.sin(95*(y-1.02)+2.2*np.cos(tau*u))*gauss(y-1.02,.055)*halus(-.6,.9,s)+.035*np.sin(70*(y-1.2)+5*u*tau)*gauss(y-1.19,.06)*.7+.022*np.cos(tau*3*u+12*y)*halus(1.25,1.1,y))
 S=selang(K,hias=h);H=n-1.5
 r=lambda m:list(np.linspace(0,H-.6,m))
 lod={0:(16,r(12)+[('|',H),n]),1:(10,r(9)+[('|',H),n]),2:(6,[0,2,H*.62,H]),3:(4,[1,H])}
 P=[keping(S,lod,bobot_lengan,cermin=True)]
 tambah(nama,slot,P,tet,ciri={'akhir':akhir})
 if not manset:return S
 g=lambda y,m:(.219,y,0,np.interp(y,[.80,.87,.955,1.06,1.15,1.24],[.047,.049,.053,.0555,.0575,.060])*lebar+m,np.interp(y,[.80,.87,.955,1.06,1.15,1.24],[.049,.052,.058,.063,.067,.073])*lebar+m)
 S=selang([g(akhir+manset,0),g(akhir+manset,.0035),g(akhir-.002,.0035),g(akhir-.002,-.006)],lurus=True)
 tambah(nama+'_manset','aksen',[keping(S,{0:(16,[('|',1),('|',2),3]),1:(10,[('|',1),2]),2:(6,[1,2])},bobot_lengan,cermin=True)],tet)
def tangan():
 # The palm faces the thigh, the thumb points forward.
 S=tabung([(.822,.219,0,.027,.029,.029,2),(.790,.218,.001,.0255,.029,.028,2),(.765,.217,.002,.0245,.034,.032,2.3),(.735,.214,.004,.0225,.041,.037,2.6),(.705,.211,.003,.0185,.041,.037,2.6),(.692,.209,.003,.008,.034,.030,2.2)])
 def jari(z,panjang,tekuk,r=.0108):
  x,y=.2115,.708;K=[(x,y+.012,z,r,r)];a=.12
  for i,l in enumerate((.42,.33,.25)):
   a+=tekuk[i];x-=np.sin(a)*l*panjang;y-=np.cos(a)*l*panjang;K.append((x,y,z*(1-.05*(i+1)),r*(.97-.09*i),r*(.97-.09*i)))
  K.append((x-np.sin(a)*.006,y-np.cos(a)*.006,z*.85,r*.35,r*.35));return selang(K)
 Z=[(.0305,.074),(.0105,.083),(-.0095,.078),(-.0285,.062)]
 w=lambda p,u,t:W(len(p),Hand_L=halus(.835,.79,p[:,1])*.6+.4*halus(.79,.765,p[:,1]),Forearm_L=1-halus(.835,.79,p[:,1])*.6-.4*halus(.79,.765,p[:,1]))
 for nama,tekuk,ibu in (('tangan',(.18,.32,.30),[(.214,.768,.020,.013,.013),(.205,.738,.043,.0125,.0125),(.199,.712,.050,.0105,.0105),(.196,.697,.050,.005,.005)]),
  ('genggam',(1.25,1.45,1.05),[(.214,.768,.020,.013,.013),(.200,.742,.040,.0125,.0125),(.182,.726,.040,.0105,.0105),(.170,.722,.036,.005,.005)])):
  P=[keping(S,{0:(12,[0,1,2,3,4,5]),1:(7,[0,2,3.4,5]),2:(5,[0,3,5])},w,cermin=True)]
  if nama=='tangan':P[0]['lod'][3]=(3,[0,5])
  for z,l in Z:P.append(keping(jari(z,l,tekuk),{0:(6,[0,1,1.6,2.2,3,4]),1:(4,[0,1.2,2.4,4])},kaku('Hand.L'),cermin=True))
  P.append(keping(selang(ibu,ref=(1,0,0)),{0:(6,[0,1,2,3]),1:(4,[0,1,3])},kaku('Hand.L'),cermin=True))
  # At a distance the fingers become one tapered shape.
  x0=.2085 if nama=='tangan' else .198
  P.append(keping(tabung([(.712,.211,.002,.016,.037,.034,2.6),(.672,x0,.002,.014,.034,.031,2.6),(.634 if nama=='tangan' else .668,x0-.010,.002,.007,.022,.020,2.2)]),{2:(5,[0,1,2]),3:(3,[0,2])},kaku('Hand.L'),cermin=True))
  tambah(nama,'kulit',P,[])

def koko():
 K=BADAN+[(.742,0,0,.212,.151,.149,2.4),(.738,0,0,.207,.146,.144,2.4),(.775,0,0,.186,.122,.118,2.4)]
 S=tabung(K,lipat_badan())
 col={0:30,1:18,2:10,3:7}
 tet=['leher','lengan_koko','sarung','tangan']
 tambah('koko','baju',[keping(S,{0:(col[0],[0,.6,1.2,2,2.6,3.2,4,4.6,5.3,6,6.6,7.2,7.8,8.4,('|',9.5),11]),1:(col[1],[0,1,2,2.8,3.6,4.6,5.7,6.8,7.9,('|',9.5),11]),2:(col[2],[0,1.8,3.2,5,7,9.3]),3:(col[3],[0,3,6,9.3])},bobot_badan)],tet)
 lengan('lengan_koko','baju',.812,tet=['koko','tangan'],manset=.034)
 # Stand-up collar and an embroidered placket: the two marks of a baju koko.
 C=tabung([(1.378,0,-.006,.088,.074,.081,2),(1.396,0,-.008,.0755,.0665,.0735,2),(1.432,0,-.012,.0695,.0620,.0705,2),(1.432,0,-.012,.064,.056,.065,2),(1.41,0,-.010,.062,.054,.063,2)],lurus=True)
 tambah('kerah_koko','aksen',[keping(C,{0:(24,[0,1,('|',2),('|',3),4]),1:(14,[0,1,('|',2),4]),2:(8,[0,2,3])},bobot_leher)],['leher','koko','muka_pria'])
 plaket('plaket_koko','aksen',S,.464,.536,.5,5.7,.0045,['koko','kerah_koko'],5)
def bobot_leher(p,u,t):
 a=.35*halus(1.40,1.44,p[:,1]);return W(len(p),Spine=1-a,Neck=a)
def plaket(nama,slot,S,u0,u1,t0,t1,tebal,tet,kancing=0,kancing_slot=None):
 T=tempel(S,u0,u1,t0,t1,tebal)
 P=[keping(T,{0:(np.array([0,.09,.5,.91,1]),list(np.linspace(0,1,9))),1:(np.array([0,.09,.5,.91,1]),list(np.linspace(0,1,6))),2:(np.array([.09,.91]),[0,.5,1])},bobot_badan,balik=False,terbuka=True,uv=lambda p,u,t,uv:np.stack([(u-.09)/.82*.075,uv[:,1]],1))]
 tambah(nama,slot,P,tet)
 if kancing:
  Q=[]
  for i in range(kancing):
   t=np.array([t0+(t1-t0)*(.10+.84*i/(kancing-1))]);c=T(np.array([.5]),(t-t0)/(t1-t0))[0]
   def but(u,t,c=c):
    r=np.interp(t,[0,1,2],[.0068,.0058,0]);z=np.interp(t,[0,1,2],[.0010,.0060,.0068])
    return np.stack([c[0]+r*np.sin(tau*u),c[1]+r*np.cos(tau*u),c[2]+z],-1)
   Q.append((but,c))
  tambah(nama+'_kancing','logam',[keping(b,{0:(8,[0,1,2]),1:(5,[0,2])},bobot_badan,balik=True) for b,c in Q],[])

# ---- Lower body ----
def lipat_kain(wiron=.10,kuat=1.,n=(4,7,11),fase=.3):
 # The lap of the cloth: a sharp vertical edge on the wearer's left, fading round the body.
 def f(u,t,s,c,y):
  a=halus(.86,.12,y)*kuat;d=((u-.565)%1)
  lap=.075*wiron/.10*np.where(d<.5,np.exp(-d*9),0)*halus(.76,.52,y)
  return a*(.034*np.cos(tau*n[0]*u+fase)+.026*np.cos(tau*n[1]*u+1.4)+.014*np.cos(tau*n[2]*u+.5))+lap-.010*halus(.7,.2,y)
 return f
def kolom_kain(n,lap=.565):
 u=np.linspace(0,1,n+1)
 i=np.argmin(abs(u-lap));u[i]=lap-.004;return np.sort(np.concatenate([u,[lap+.004]]))
def sarung():
 K=[(.93,0,0,.170,.112,.106,2.4),(.86,0,0,.181,.122,.120,2.4),(.74,0,0,.194,.134,.134,2.4),(.60,0,0,.200,.141,.141,2.35),(.46,0,0,.204,.146,.146,2.3),(.32,0,0,.208,.151,.150,2.3),(.19,0,.001,.212,.156,.153,2.3),(.112,0,.002,.215,.159,.155,2.3),(.108,0,.002,.209,.153,.149,2.3),(.17,0,.002,.186,.130,.126,2.3)]
 S=tabung(K,lipat_kain())
 tambah('sarung','bawah',[keping(S,{0:(kolom_kain(32),[0,1,2,2.7,3.4,4,4.6,5.3,6,('|',7.5),9]),1:(kolom_kain(22),[1,2,3,3.7,4.4,5.2,6.2,('|',7.5),9]),2:(kolom_kain(11),[1,2.6,4,5.4,7.4]),3:(8,[1.6,4,7.4])},bobot_kain)],['koko','kaki_sandal','kaki_kulit'])
def kaki():
 X=.105
 w=lambda p,u,t:W(len(p),Foot_L=1)
 # Foot in a leather sandal: sole, instep band, ankle.
 F=selang([(X,.045,-.082,.001,.001),(X,.046,-.062,.030,.031),(X,.050,-.010,.034,.040),(X+.002,.046,.055,.037,.031),(X+.005,.037,.110,.041,.020),(X+.006,.031,.150,.038,.013),(X+.005,.027,.178,.012,.005)],ref=(0,1,0))
 A=tabung([(.185,X,-.012,.039,.041,.044),(.140,X,-.010,.036,.038,.040),(.085,X,-.010,.034,.037,.040),(.045,X,-.010,.033,.040,.040)])
 tambah('kaki_kulit','kulit',[keping(F,{0:(12,[0,1,2,3,4,5,6]),1:(8,[0,1,2.4,4,5.2,6]),2:(5,[0,1.5,4,6]),3:(3,[0,3,6])},w,cermin=True)],['kaki_sandal'])
 tambah('pergelangan','kulit',[keping(A,{1:(8,[0,1.4,3]),2:(5,[0,2.4])},w,cermin=True)],['kaki_kulit'])
 K=lambda y,a:(y,X+.003,.048,.047+a,.139+a,.134+a,2.9)
 L=tabung([K(.026,-.012),K(.024,0),K(.004,0),K(0,-.004),(0,X+.003,.048,.0,.0,.0,2.9)],lurus=True)
 B=selang([(X+.003,.040,.052,.0425,.0385),(X+.004,.040,.056,.0455,.0405),(X+.006,.036,.098,.0475,.031),(X+.006,.034,.102,.044,.027)],ref=(0,1,0),lurus=True)
 u=np.linspace(.02,.48,7)
 tambah('kaki_sandal','alas',[keping(L,{0:(18,[0,('|',1),2.5]),1:(12,[0,('|',1),2.5]),2:(7,[1,2.5]),3:(4,[0,2])},w,cermin=True),
  keping(B,{0:(u,[('|',1),('|',2),3]),1:(np.linspace(.02,.48,6),[1,2]),2:(np.linspace(.02,.48,4),[1,2])},w,cermin=True,terbuka=True)],['kaki_kulit','sarung'])

# ---- Women ----
def kerudung():
 # Rings run around the face opening; rows go from its rim over the head and shoulders to the hem.
 R=[[(0,-.160,.055),(.074,-.120,.055),(.108,-.030,.030),(.088,.058,.070),(0,.096,.105)],
    [(0,-.174,.083),(.077,-.128,.089),(.114,-.030,.064),(.092,.064,.107),(0,.103,.137)],
    [(0,-.187,.095),(.091,-.139,.090),(.129,-.032,.066),(.104,.078,.107),(0,.121,.138)],
    [(0,-.214,.108),(.110,-.168,.076),(.149,-.040,.028),(.124,.110,.072),(0,.171,.099)],
    [(0,-.255,.128),(.130,-.216,.072),(.156,-.058,-.032),(.130,.124,.000),(0,.204,.018)],
    [(0,-.300,.160),(.170,-.262,.088),(.153,-.112,-.062),(.130,.104,-.092),(0,.196,-.078)],
    [(0,-.350,.181),(.216,-.294,.114),(.178,-.184,-.040),(.121,.022,-.152),(0,.120,-.168)],
    [(0,-.400,.190),(.240,-.344,.128),(.240,-.246,-.010),(.116,-.090,-.158),(0,-.010,-.202)],
    [(0,-.445,.194),(.250,-.396,.133),(.284,-.300,-.004),(.158,-.212,-.140),(0,-.150,-.176)],
    [(0,-.480,.194),(.246,-.434,.130),(.300,-.342,.000),(.200,-.312,-.142),(0,-.270,-.170)],
    [(0,-.506,.188),(.240,-.460,.130),(.304,-.368,.000),(.206,-.386,-.150),(0,-.382,-.182)],
    [(0,-.506,.181),(.234,-.460,.124),(.297,-.368,.000),(.200,-.386,-.143),(0,-.382,-.175)],
    [(0,-.450,.168),(.206,-.410,.098),(.270,-.320,-.008),(.186,-.330,-.130),(0,-.330,-.162)]]
 B=jala(R)
 def S(u,t):
  p=B(u,t).copy();r=t/10;d=(u-.5)
  # Folds gather under the chin and fan out; the left side is laid across the right.
  kipas=halus(.28,.62,r)*halus(.40,.24,np.abs(d))
  lipat=.0062*np.cos(tau*9*d+.6)+.0042*np.cos(tau*14*d-.8)+.0125*np.exp(-np.maximum(0,d-.028)*16)*(d>.028)*halus(.25,.45,r)
  belakang=.0055*np.cos(tau*7*u)*halus(.62,.9,r)*halus(.24,.40,np.abs(d))
  n=p*np.array([1,0,1]);n=n/np.maximum(1e-6,np.linalg.norm(n,axis=-1,keepdims=True))
  p=p+n*(kipas*lipat+belakang)[...,None];p[...,1]+=KEPALA;return p
 def w(p,u,t):
  y=p[:,1]-KEPALA;r=t/10;a=np.abs(p[:,0])
  leher=halus(.30,.48,r)*halus(-.10,-.20,y);bawah=halus(-.17,-.28,y)*halus(.3,.5,r)
  bahu=.88*halus(.13,.25,a)*bawah
  k=W(len(p),Head=(1-leher),Neck=leher*(1-bawah),Spine=leher*bawah*(1-bahu/np.maximum(bawah,1e-6)*bawah))
  sisa=1-k.sum(1);k[:,NO['UpperArm.L']]=sisa*(p[:,0]>0);k[:,NO['UpperArm.R']]=sisa*(p[:,0]<=0);return k
 tambah('kerudung','kerudung',[keping(S,{1:(20,[0,1,2,3,4,5,6,7,8,9,('|',10),12]),2:(10,[.8,2.2,4,5.6,7.4,9.9]),3:(7,[1.4,3.6,6,9.9])},w,balik=False)],['muka_wanita','gamis','lengan_gamis'])
 # Reflective band of a guard, just above the hem of the veil.
 pita=lambda u,t:S(u,8.1+.95*t)*np.array([1.035,1,1.035])
 tambah('selempang_kerudung','aksen',[keping(pita,{1:(20,[0,1]),2:(10,[0,1]),3:(7,[0,1])},lambda p,u,t:w(p,u,8.1+.95*t),balik=False,terbuka=True)],['kerudung'])
WANITA=[(1.414,0,-.008,.062,.054,.062,2),(1.388,0,-.006,.090,.070,.078,2.1),(1.366,0,-.004,.130,.086,.090,2.3),(1.338,0,-.002,.166,.102,.100,2.4),(1.290,0,0,.186,.122,.108,2.4),
 (1.210,0,0,.182,.140,.112,2.3),(1.120,0,0,.172,.133,.106,2.25),(1.020,0,0,.163,.120,.106,2.2)]
def lipat_rok(n=(6,9),kuat=1.,mulai=.92):
 def f(u,t,s,c,y):return halus(mulai,.10,y)*kuat*(.052*np.cos(tau*n[0]*u+.5)+.030*np.cos(tau*n[1]*u+1.9))
 return f
def gamis():
 K=WANITA+[(.900,0,0,.188,.135,.134,2.3),(.760,0,0,.206,.152,.154,2.2),(.560,0,0,.222,.170,.170,2.1),(.340,0,0,.240,.188,.186,2.1),(.082,0,.002,.262,.206,.200,2.1),(.078,0,.002,.255,.199,.193,2.1),(.16,0,.002,.225,.170,.165,2.1)]
 S=tabung(K,lipat_rok())
 tambah('gamis','baju',[keping(S,{1:(20,[0,1.4,2.6,3.6,4.8,6,7,8,9,10,11,('|',12.5),14]),2:(11,[2,4,6,8,9.6,11,12.4]),3:(7,[2,5,7.4,12.4])},bobot_gamis)],['kerudung','lengan_gamis','sepatu'])
 lengan('lengan_gamis','baju',.790,lebar=1.14,tet=['gamis','tangan'],manset=.022)
 # Skirt under a tunic, and the tunic itself.
 K=[(.95,0,0,.158,.112,.108,2.3),(.88,0,0,.172,.120,.122,2.3),(.74,0,0,.190,.134,.138,2.2),(.56,0,0,.206,.150,.152,2.15),(.34,0,0,.222,.166,.166,2.1),(.082,0,.002,.240,.184,.178,2.1),(.078,0,.002,.234,.178,.172,2.1),(.16,0,.002,.208,.152,.147,2.1)]
 tambah('rok','bawah',[keping(tabung(K,lipat_rok((6,9),.9)),{1:(20,[1,2,3,3.6,4.2,4.8,('|',5.5),7]),2:(11,[1,2.6,4,5.4]),3:(7,[1.6,5.4])},bobot_kain)],['tunik','sepatu'])
 for nama,akhir,melar in (('tunik',.560,1.),('kebaya',.800,0.)):
  B=[(.900,0,0,.187,.134,.136,2.3)]+([(.760,0,0,.206,.153,.158,2.25)] if melar else [])
  rx,rf,rb=(.224,.171,.173) if melar else (.202,.148,.152)
  K=WANITA+B+[(akhir,0,0,rx,rf,rb,2.2),(akhir-.004,0,0,rx-.006,rf-.006,rb-.006,2.2),(akhir+.05,0,0,rx-.022,rf-.024,rb-.024,2.2)];n=len(K)
  S=tabung(K,lipat_rok((5,8),.55*melar+.15));t0=[0,1.4,2.6,3.6,4.8,6,7]+([8,9] if melar else [8])+[('|',n-2.5),n-1]
  tambah(nama,'baju',[keping(S,{1:(20,t0),2:(11,[2,4,6,8,n-2.6]),3:(7,[2,5,7.4,n-2.6])},bobot_badan)],['kerudung','lengan_gamis','rok'])
 plaket('plaket_wanita','aksen',S,.468,.532,1.2,8.6,.010,['kebaya'],0)
 # Low knot of an elderly woman in kebaya.
 k=lambda y,cz,rx,rf,rb,n=2.2:(KEPALA+y,0,cz,rx,rf,rb,n)
 S=tabung([k(-.080,-.032,.092,.030,.108),k(-.050,-.030,.120,.050,.134),k(.000,-.028,.136,.076,.150),k(.055,-.026,.140,.108,.153),k(.100,-.022,.139,.136,.152),k(.138,-.018,.126,.148,.140),k(.170,-.018,.098,.124,.112),k(.190,-.020,.055,.072,.066),k(.195,-.022,0,0,0)])
 G=tabung([k(-.085,-.195,0,0,0),k(-.075,-.195,.040,.030,.034),k(-.040,-.200,.062,.040,.050),k(-.002,-.195,.050,.036,.040),k(.012,-.190,0,0,0)])
 tambah('sanggul','rambut',[keping(S,{1:(18,[0,1,2.2,3.5,4.6,5.6,6.6,8]),2:(9,[0,1.8,4,5.6,8]),3:(6,[0,3,5,8])},kaku('Head')),keping(G,{1:(10,[0,1,2,3,4]),2:(6,[0,2,4])},kaku('Head'))],['muka_wanita','leher'])

# ---- Everyday clothes ----
def di_badan(K,longgar=0.):
 # Radius of a torso profile at a given height, for collars, straps and aprons.
 A=np.array([list(k)+[2.2]*(7-len(k)) for k in K],float);A=A[np.argsort(A[:,0])];return lambda y:[np.interp(y,A[:,0],A[:,i])+(longgar if i in(3,4,5) else 0) for i in range(1,7)]
def selubung(K,longgar,y0,y1):
 # The same profile as a surface with t=0..1 running straight down from y0 to y1.
 g=di_badan(K,longgar)
 def S(u,t):
  y=y0+(y1-y0)*t;cx,cz,rx,rf,rb,n=g(y);a=tau*u;s,c=np.sin(a),-np.cos(a);e=2/n
  return np.stack([cx+rx*pow_(s,e),y,cz+np.where(c>0,rf,rb)*pow_(c,e)],-1)
 return S
def kemeja():
 K=BADAN+[(.782,0,0,.203,.143,.142,2.4),(.778,0,0,.197,.137,.136,2.4),(.82,0,0,.180,.118,.116,2.4)]
 S=tabung(K,lipat_badan())
 tambah('kemeja','baju',[keping(S,{0:(30,[0,.6,1.2,2,2.6,3.2,4,4.6,5.3,6,6.6,7.2,7.8,8.4,('|',9.5),11]),1:(18,[0,1,2,2.8,3.6,4.6,5.7,6.8,7.9,('|',9.5),11]),2:(10,[0,1.8,3.2,5,7,9.3]),3:(7,[0,3,6,9.3])},bobot_badan)],['leher','lengan_pendek','celana','kerah_kemeja'])
 g=di_badan(BADAN)
 def leaf(u,t):
  d=np.abs(u-.5);L=.046*halus(.012,.040,d)+.034*gauss(d-.062,.030)+.004
  y=1.428-L*np.clip(t,0,1);cx,cz,rx,rf,rb,n=g(y);k=np.clip(t,0,1);a=tau*u;s,c=np.sin(a),-np.cos(a)
  R=lambda r,r0:r0*(1-k)+(r+.010)*k
  x=R(rx,.071)*s;z=cz+np.where(c>0,R(rf,.064),R(rb,.071))*c;m=np.where(t<0,.93,1)
  return np.stack([x*m,y+np.where(t<0,t*.03,0),(z-cz)*m+cz],-1)
 leafS=lambda u,t:leaf(u,t-1)
 u1=np.array([0,.1,.2,.29,.36,.42,.455,.48,.4999,.52,.545,.58,.64,.71,.8,.9,1])
 tambah('kerah_kemeja','baju',[keping(leafS,{0:(np.sort(np.concatenate([u1,(u1[1:]+u1[:-1])/2])),[0,('|',1),1.35,1.7,2]),1:(u1,[0,('|',1),1.5,2]),2:(np.array([0,.2,.36,.44,.4999,.56,.64,.8,1]),[1,2])},bobot_leher,balik=False)],['leher','kemeja'])
 plaket('plaket_kemeja','baju',S,.483,.517,1.0,9.2,.003,['kemeja'],6)
 P=tempel(S,.585,.665,4.25,5.35,.006)
 tambah('saku','baju',[keping(P,{0:(np.array([0,.09,.5,.91,1]),[0,.02,.5,1]),1:(np.array([0,.09,.5,.91,1]),[0,.02,.5,1])},bobot_badan,balik=False,terbuka=True)],['kemeja'])
 pendek=lengan('lengan_pendek','baju',1.055,lebar=1.13,tet=['kemeja','lengan_bawah'])
 lengan('lengan_panjang','baju',.812,tet=['kemeja','tangan'],manset=.040)
 def otot(u,t,s,c,y):return .03*gauss(y-.95,.05)*np.clip(c,0,1)
 A=selang([(.219,1.135,0,.044,.048),(.219,1.060,0,.0425,.045),(.219,1.018,-.003,.041,.0435),(.219,.965,0,.041,.043),(.219,.890,0,.035,.037),(.219,.822,0,.0285,.030),(.219,.795,0,.027,.029)],hias=otot)
 tambah('lengan_bawah','kulit',[keping(A,{0:(14,[0,1,1.6,2.2,3,4,5,6]),1:(8,[.4,1.5,2.3,3.4,4.6,6]),2:(5,[.8,2,4,6]),3:(3,[.9,5.8])},bobot_lengan,cermin=True)],['lengan_pendek','tangan'])
 # Name plate, badge and shoulder boards of a village official.
 Q=[keping(tempel(S,a,b,c,d,.006),{1:(np.array([0,.09,.91,1]),[0,1])},bobot_badan,balik=False,terbuka=True) for a,b,c,d in ((.350,.425,4.12,4.32),(.590,.665,4.12,4.32),(.596,.622,3.55,3.98))]
 tambah('lencana','logam',Q,['kemeja'])
 # Village guard (Linmas): flapped pockets, belt, sleeve patches and a whistle on a cord.
 datar=np.array([0,.09,.91,1]);kiri_kanan=((.585,.665),(.335,.415))
 lembar=lambda P,lod:keping(P,lod,bobot_badan,balik=False,terbuka=True)
 tambah('saku_tutup','baju',[lembar(tempel(S,a,b,4.30,5.40,.006),{1:(datar,[0,.5,1])}) for a,b in kiri_kanan]+[lembar(tempel(S,a-.004,b+.004,4.16,4.66,.013),{1:(datar,[0,1]),2:(datar[1:3],[0,1])}) for a,b in kiri_kanan],['kemeja'])
 cincin=lambda y,m:(y,*[v+(m if i in(2,3,4) else 0) for i,v in enumerate(g(y))])
 tambah('sabuk','tali',[keping(tabung([cincin(.992,.001),cincin(.990,.014),cincin(.946,.014),cincin(.944,.001)],lurus=True),{1:(14,[0,('|',1),('|',2),3]),2:(10,[1,2]),3:(7,[1,2])},bobot_badan)],['kemeja'])
 tambah('gesper','logam',[lembar(tempel(selubung(BADAN,.015,.994,.942),.470,.530,0,1,.005),{1:(datar,[0,1]),2:(datar[1:3],[0,1])})],[])
 tambah('emblem','logam',[keping(perisai(pendek,.085,3.2,4.35,.006,[.8,1,.25]),PERISAI,bobot_lengan,cermin=True,balik=True,terbuka=True)],['lengan_pendek'])
 # Thin reflective sash: a tilted ring from one shoulder to the other hip.
 def selempang(u,t):
  y=1.200-.192*np.sin(tau*u)+.046*(1+.65*np.cos(tau*u)**2)*(.5-t);return selubung(BADAN,.013,1.45,.95)(u,(1.45-y)/.50)
 tambah('selempang','aksen',[keping(selempang,{1:(24,[0,1]),2:(12,[0,1]),3:(8,[0,1])},bobot_badan,balik=False,terbuka=True)],['kemeja'])
 def dada(x,y,m):
  cx,cz,rx,rf,rb,n=g(y);return (x,y,cz+(rf+m)*(1-min(1,abs(x)/(rx+m))**n)**(1/n))
 def peluit(nama,x,y,z,bobot,tali):
  R=lambda dy,dz,r,q:(x,y+dy,z+dz,r,q)
  tambah(nama,'logam',[keping(selang([R(.004,0,.001,.001),R(.003,0,.0075,.0055),R(-.020,.002,.0085,.0060),R(-.030,.007,.0105,.0125),R(-.044,.008,.0100,.0120),R(-.050,.008,.001,.001)] if nama=='peluit' else
   [(x,y,z,.001,.001),(x,y,z+.001,.0075,.0055),(x,y,z+.024,.0085,.0060),(x,y-.006,z+.034,.0105,.0125),(x,y-.006,z+.048,.0100,.0120),(x,y-.006,z+.054,.001,.001)],ref=(0,0,1) if nama=='peluit' else (0,1,0)),{1:(6,[0,1,3,4,5])},bobot)],[])
  tambah(nama+'_tali','tali',[keping(selang([(*p,.0032,.0032) for p in tali(s)]),{1:(3,list(range(len(tali(s)))))},bobot) for s in(-1,1)],[])
 x,y,z=dada(.034,1.205,.012)
 peluit('peluit',x,y,z,bobot_badan,lambda s:[dada(s*.088+(x-s*.088)*k,1.392+(y-1.392)*k,.012) for k in(0,.25,.5,.75,1)])
 # In the mouth the same cord hangs from the lips to the chest and back up to the collar.
 naik=lambda p,u,t:W(len(p),Head=halus(1.36,1.46,p[:,1]),Spine=1-halus(1.36,1.46,p[:,1]))
 mulut=(0,KEPALA-.103,.116)
 peluit('peluit_mulut',*mulut,naik,lambda s:[dada(s*.088,1.392,.012),dada(s*.070,1.300,.012),dada(s*.030,1.275,.016),(s*.014,1.36,.165),(s*.004,mulut[1]-.004,mulut[2]+.040)])
 # Tie of a school uniform.
 D=selubung(BADAN,.010,1.405,1.06);w=lambda t:np.interp(t,[0,.07,.12,.85,1],[.012,.014,.009,.019,.001])
 def tie(u,t):
  p=D(.5+(np.clip(u,.1,.9)-.5)/.8*w(t),t);p[...,2]+=np.where((u<.05)|(u>.95),-.012,.004);return p
 tambah('dasi','aksen',[keping(tie,{1:(np.array([0,.1,.5,.9,1]),[0,.07,('|',.12),.5,.85,1]),2:(np.array([.1,.9]),[0,.12,.85,1])},bobot_badan,balik=False,terbuka=True)],['kemeja'])

def celana():
 def otot(u,t,s,c,y):return .035*gauss(y-.47,.035)*np.sin(150*(y-.47))*.6+.018*np.cos(tau*3*u+9*y)+.045*gauss(y-.115,.03)*np.sin(120*(y-.115))
 def kaki_(nama,slot,akhir,ka,kb,tet):
  L=[(.092,.875,0,.080,.096),(.097,.800,0,.086,.103),(.102,.700,.002,.082,.096),(.105,.580,.004,.072,.081),(.105,.500,.004,.066,.074),(.105,.455,.003,.064,.073),(.105,.400,-.002,.063,.073),(.105,.280,-.006,.060,.070)]
  L=[k for k in L if k[1]>akhir+.04]+[(.105,akhir,-.004,ka,kb),(.105,akhir-.004,-.004,ka-.005,kb-.005),(.105,akhir+.04,-.004,ka-.014,kb-.014)];n=len(L)-1
  P=[keping(selang(L,hias=otot),{0:(16,[0,.6,1.2,2,2.7,3.3,3.8,4.2,4.6,5,5.4,6]+([6.6,7.2] if n>9 else [])+[('|',n-1.5),n]),1:(10,[0,1,2,3,3.9,4.6,5.3]+([6.4,7.4] if n>9 else [])+[('|',n-1.5),n]),2:(6,[.4,2,4,5]+([7] if n>9 else [])+[n-1.6]),3:(4,[1,4.5,n-1.6])},bobot_celana,cermin=True)]
  H=tabung([(.965,0,0,.150,.104,.100,2.3),(.900,0,0,.166,.114,.118,2.35),(.830,0,0,.181,.120,.130,2.4),(.780,0,0,.180,.112,.124,2.4),(.747,0,0,.130,.078,.090,2.3),(.736,0,0,0,0,0,2.2)])
  P.append(keping(H,{0:(24,[0,1,2,3,4,5]),1:(14,[0,1.4,2.7,4,5]),2:(9,[0,2.4,5]),3:(6,[0,2.4,5])},bobot_celana))
  tambah(nama,slot,P,tet)
 kaki_('celana','bawah',.082,.063,.074,['kemeja','sepatu'])
 kaki_('celana_gulung','bawah',.300,.066,.076,['kemeja','betis'])
 B=selang([(.105,.360,-.004,.046,.052),(.105,.270,-.010,.047,.053),(.105,.180,-.012,.038,.042),(.105,.110,-.012,.034,.038),(.105,.055,-.010,.034,.040)])
 tambah('betis','kulit',[keping(B,{1:(8,[0,1,2,3,4]),2:(5,[0,2,4]),3:(3,[0,4])},lambda p,u,t:W(len(p),Shin_L=halus(.06,.16,p[:,1]),Foot_L=1-halus(.06,.16,p[:,1])),cermin=True)],['celana_gulung','kaki_sandal'])
def sepatu():
 X=.105;w=lambda p,u,t:W(len(p),Foot_L=1)
 # The ankle of the shoe stays inside the trouser leg when the foot tips.
 mata=lambda p,u,t:W(len(p),Shin_L=halus(.07,.115,p[:,1]),Foot_L=1-halus(.07,.115,p[:,1]))
 F=selang([(X,.066,-.092,.001,.001),(X,.066,-.070,.036,.044),(X,.074,-.020,.040,.052),(X+.001,.064,.040,.042,.043),(X+.004,.050,.095,.045,.031),(X+.005,.043,.142,.042,.024),(X+.004,.038,.172,.028,.015),(X+.004,.036,.184,.006,.004)],ref=(0,1,0))
 A=tabung([(.150,X,-.012,.036,.038,.040),(.105,X,-.012,.037,.040,.042),(.070,X,-.012,.036,.040,.042)])
 K=lambda y,a:(y,X+.003,.046,.049+a,.143+a,.138+a,2.8)
 L=tabung([K(.040,-.018),K(.036,-.002),K(.004,.002),K(0,-.004),(0,X+.003,.046,0,0,0,2.8)],lurus=True)
 tambah('sepatu','alas',[keping(F,{0:(14,[0,1,2,3,4,5,6,7]),1:(9,[0,1,2.2,3.6,5,6.2,7]),2:(6,[0,1.4,3.6,5.4,7]),3:(4,[0,2,7])},w,cermin=True),keping(A,{0:(12,[0,1,2]),1:(8,[0,2]),2:(5,[0,2])},mata,cermin=True)],['celana'])
 tambah('sol','sol',[keping(L,{1:(13,[0,('|',1),2.5]),2:(7,[1,2.5]),3:(4,[0,2])},w,cermin=True)],['sepatu'])

def tutup_lain():
 k=lambda y,cz,rx,rf,rb,n=2.1:(KEPALA+y,0,cz,rx,rf,rb,n)
 # Caping: woven cone, open below with a dark inside.
 S=tabung([k(.092,-.01,.10,.10,.10),k(.064,-.01,.275,.275,.275),k(.060,-.01,.290,.290,.290),k(.066,-.01,.293,.293,.293),k(.110,-.01,.205,.205,.205),k(.170,-.01,.100,.100,.100),k(.222,-.01,.022,.022,.022),k(.228,-.01,0,0,0)],lurus=True)
 tambah('caping','tutup',[keping(S,{1:(20,[0,('|',2),3,4,5,6,7]),2:(11,[0,('|',2),3,5,7]),3:(8,[0,('|',2),3,7])},kaku('Head'),bayang=lambda p,u,t:np.where(t<1.9,.55,1))],['muka_pria','leher'])
 # Baseball cap of drivers: six soft panels and a curved bill.
 S=tabung([k(.066,-.022,.134,.156,.150),k(.068,-.022,.140,.163,.157),k(.110,-.022,.141,.164,.157),k(.158,-.022,.123,.142,.138),k(.194,-.022,.080,.090,.092),k(.208,-.022,.030,.034,.034),k(.210,-.022,0,0,0)],lambda u,t,s,c,y:-.012*np.abs(np.cos(tau*3*u))**12*halus(.0,2,t))
 def lidah(u,t):
  a=(u-.5)*2*1.12
  q=np.where(t<=1,t,np.maximum(0,2-t))
  x=np.sin(a)*(.139+.012*q);z=-.022+np.cos(a)*.162+q*.085*np.cos(a)**.6
  return np.stack([x,KEPALA+.076-.022*q-.055*x*x/.02*q*.5-np.where(t>1,.006,0),z],-1)
 tambah('topi','tutup',[keping(S,{1:(16,[0,('|',1),2,3,4,5,6]),2:(9,[1,3,4,6]),3:(6,[1,3.4,6])},kaku('Head')),keping(lidah,{1:(8,[0,.5,('|',1),2]),2:(5,[0,1]),3:(3,[0,1])},kaku('Head'),balik=False,terbuka=True)],['muka_pria'])
 tambah('emblem_topi','logam',[keping(perisai(S,.030,1.35,2.55,.005,[.3,1,.8]),PERISAI,kaku('Head'),balik=True,terbuka=True)],['topi'])
 # Blangkon: pleated batik cap with the knot at the back.
 def mondol(u,t,s,c,y):return .26*gauss(((u+.5)%1)-.5,.055)*gauss(y-(KEPALA+.050),.030)+.010*np.cos(tau*15*u)*halus(.13,.07,y-KEPALA)
 S=tabung([k(.040,-.020,.128,.120,.150),k(.034,-.020,.137,.138,.160),k(.075,-.020,.140,.158,.162),k(.120,-.020,.137,.156,.158),k(.165,-.020,.112,.130,.128),k(.188,-.020,.058,.070,.066),k(.192,-.020,0,0,0)],mondol)
 def miring(u,t):
  p=S(u,t).copy();p[...,1]+=.040*np.clip((p[...,2]+.02)/.16,-.4,1)*halus(3.4,1,t);return p
 tambah('blangkon','tutup',[keping(miring,{1:(22,[0,1,1.6,2.3,3,4,5,6]),2:(10,[1,2,3,4.4,6]),3:(6,[1,3,6])},kaku('Head'))],['muka_pria','leher'])
 # Open-face helmet. The shell ends high over the brow and low behind the ears.
 def helm(lebar,awal=0.,akhir=None):
  def S(u,t):
   a=tau*u;d=np.abs(u-.5);ujung=(akhir or (1.24+1.02*halus(.15,.27,d)));q=np.clip(t,0,1);psi=awal+(ujung-awal)*q if akhir is None else awal+(akhir-awal)*q
   m=lebar*(1-.10*np.clip(t-1,0,1));x=.158*m*np.sin(psi)*np.sin(a);z=-.018-.184*m*np.sin(psi)*np.cos(a);y=.030+.186*m*np.cos(psi)
   return np.stack([x,KEPALA+y,z],-1)
  return S
 tambah('helm','helm',[keping(helm(1.),{0:(28,[0,.12,.25,.4,.55,.7,.85,('|',1),2]),1:(18,[0,.2,.4,.6,.8,('|',1),2]),2:(10,[0,.35,.7,1]),3:(6,[0,.5,1])},kaku('Head'))],['muka_pria'])
 V=helm(1.045,.80,1.42);v=lambda u,t:V(.29+.42*u,t)
 tambah('helm_kaca','kaca',[keping(v,{0:(14,[0,.33,.66,('|',1),2]),1:(8,[0,.5,1]),2:(5,[0,1])},kaku('Head'),balik=False,terbuka=True)],['helm'])

def bawaan():
 # Apron: bib, skirt panel, straps and the band around the waist.
 K=WANITA+[(.900,0,0,.192,.140,.140,2.3),(.760,0,0,.212,.160,.160,2.2),(.560,0,0,.230,.180,.178,2.1)]
 D=selubung(K,.007,1.235,.585)
 lebar=lambda t:np.interp(t,[0,.30,.40,1],[.088,.100,.205,.190])
 def celemek(u,t):
  h=np.clip(np.minimum(u,1-u)/.06,0,1);v=np.clip((u-.06)/.88,0,1);p=D(.5+(v-.5)*2*lebar(t),t);n=p*np.array([1,0,1]);n/=np.linalg.norm(n,axis=-1,keepdims=True)
  return p+n*((h-1)*.012+.004*np.cos(tau*3*v)*halus(.4,1,t))[...,None]
 B=selubung(K,.013,1.030,.998);T1=selubung(BADAN,.012,1.245,1.392)
 tali=lambda s:(lambda u,t:T1(.5+s*(.086+.030*t+(np.clip(u,0,1)-.5)*.022),t))
 tambah('celemek','celemek',[keping(celemek,{1:(np.array([0,.06,.22,.4,.6,.78,.94,1]),[0,.15,.3,.36,.42,.6,.8,1]),2:(np.array([.06,.28,.5,.72,.94]),[0,.3,.42,.7,1]),3:(np.array([.06,.5,.94]),[0,.38,1])},bobot_badan,balik=False,terbuka=True),
  keping(B,{1:(18,[0,1]),2:(10,[0,1])},bobot_badan),*[keping(tali(q),{1:(2,[0,.35,.7,1])},bobot_badan,balik=q<0,terbuka=True) for q in (-1,1)]],['gamis','kerudung'])
 # Shawl worn round the neck, both ends down the chest.
 D=selubung(BADAN,.014,1.400,1.03)
 def ujung(s):return lambda u,t:D(.5+s*(.072+.012*t+(np.clip(u,0,1)-.5)*(.060+.016*t)),t)+np.stack([0*u,0*u,np.where((u<.04)|(u>.96),-.010,.006*np.cos(u*15))],-1)
 C=tabung([(1.360,0,-.004,.130,.092,.100,2.2),(1.392,0,-.006,.104,.086,.100,2.1),(1.418,0,-.010,.086,.074,.092,2),(1.420,0,-.010,.070,.062,.074,2),(1.39,0,-.010,.062,.054,.066,2)],lambda u,t,s,c,y:.045*np.cos(tau*7*u))
 us=np.array([0,.05,.35,.65,.95,1])
 tambah('sorban','sorban',[keping(C,{1:(16,[0,1,2,3,4]),2:(9,[0,1.5,3]),3:(6,[0,2.6])},bobot_leher),*[keping(ujung(q),{1:(us,[0,.3,.6,1]),2:(np.array([.05,.95]),[0,.2,.45,.7,1]),3:(np.array([.05,.95]),[.1,1])},bobot_badan,balik=q<0,terbuka=True) for q in (-1,1)]],['koko','leher'])
 # Backpack of the visitor.
 def kotak(x0,x1,y0,y1,z0,z1,n=4.):
  cx,cz,rx,rz=(x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2;h=y1-y0
  return tabung([(y0,cx,cz,0,0,0,n),(y0+.002,cx,cz,rx*.80,rz*.70,rz*.70,n),(y0+h*.10,cx,cz,rx*.97,rz*.95,rz*.95,n),(y0+h*.45,cx,cz,rx,rz,rz,n),(y0+h*.80,cx,cz,rx*.97,rz*.94,rz*.94,n),(y1-.012,cx,cz,rx*.78,rz*.72,rz*.72,n),(y1,cx,cz,0,0,0,n)])
 spine=lambda p,u,t:W(len(p),Spine=halus(.90,1.02,p[:,1]),Pelvis=1-halus(.90,1.02,p[:,1]))
 tambah('ransel','ransel',[keping(kotak(-.150,.150,.945,1.375,-.262,-.098),{0:(20,[0,1,2,3,4,5,6]),1:(12,[0,1.4,3,4.4,6]),2:(8,[0,1.6,4.4,6]),3:(4,[0,2,4,6])},spine)],['kemeja'])
 tambah('ransel_saku','aksen',[keping(kotak(-.112,.112,.965,1.165,-.306,-.232),{0:(16,[0,1,2,3,4,5,6]),1:(10,[0,1.4,3,4.4,6]),2:(6,[0,2,4,6])},spine)],['ransel'])
 D=selubung(BADAN,.012,1.375,1.06)
 tl=lambda s:(lambda u,t:D(.5+s*(.105+.045*halus(.35,1,t)+(np.clip(u,0,1)-.5)*.036),t)+np.stack([0*u,.022*halus(.30,0,t),np.where((u<.04)|(u>.96),-.010,0)],-1))
 atas=lambda s:selang([(s*.098,1.392,.075,.024,.007),(s*.100,1.402,.020,.024,.007),(s*.100,1.392,-.045,.024,.007),(s*.100,1.350,-.115,.024,.007)],ref=(0,.3,1))
 tambah('ransel_tali','tali',[p for q in (-1,1) for p in (keping(tl(q),{0:(np.array([0,.05,.5,.95,1]),[0,.2,.4,.6,.8,1]),1:(np.array([0,.05,.95,1]),[0,.3,.65,1]),2:(np.array([.05,.95]),[0,.25,.5,.75,1])},bobot_badan,balik=q<0,terbuka=True),keping(atas(q),{0:(8,[0,1,2,3]),1:(6,[0,1.5,3])},bobot_badan))],['kemeja','ransel'])

def bangun_semua():
 kepala();rambut();tutup_kepala();tangan();koko();sarung();kaki()
 kerudung();gamis();kemeja();celana();sepatu();tutup_lain();bawaan()
