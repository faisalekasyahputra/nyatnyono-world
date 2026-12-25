import {expression} from './expression.js'
import * as T from 'three'
import {potong} from './tokoh.js'

export function bone(parent,name,x=0,y=0,z=0){
 const b=new T.Bone()
 b.name=name;b.position.set(x,y,z);parent.add(b)
 return b
}
// Everyone's face: skin, sex, age (0 young, 1 adult, 2 old) and one or two personal marks.
export const kulit=['#c9976f','#b9845f','#d6a983','#a4714f','#c08c68']
export const rupa=[
 {k:0,u:1},{k:1,u:1,kumis:1},{k:2,u:0},{k:3,u:1,janggut:1},{k:4,u:2,kumis:2},{k:1,u:2,kaca:1,janggut:2},{k:0,u:0},{k:3,u:2},{k:4,u:1,kaca:1},
 {k:0,p:1,u:1},{k:2,p:1,u:0},{k:1,p:1,u:1},{k:4,p:1,u:2},{k:3,p:1,u:1,kaca:1},{k:2,p:1,u:2,kaca:1},{k:4,p:1,u:0},{k:0,p:1,u:1,kaca:1}
]
const cache=new Map(),W=96,H=45,PX=100,PY=50,KOLOM=7,BARIS=6,tau=2*Math.PI
const mix=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString()
// Tiles are painted in head metres: x right, y up. The lower half holds 24 mouths, the upper 18 pairs of eyes.
function lukis(style){
 const r=rupa[style],dasar=kulit[r.k],p=r.p,tua=r.u===2
 const gelap=mix(dasar,'#5a2a1c',.34),bayang=mix(dasar,'#6d3524',.17),terang=mix(dasar,'#ffd9b0',.30),pipi=mix(dasar,p?'#c4573f':'#a8452f',p?.30:.18)
 const rambut=tua?'#7d7671':'#241a18',bibir=mix(dasar,p?'#a83a35':'#8a3a2c',p?.62:.42)
 const atlas=document.createElement('canvas');atlas.width=KOLOM*PX;atlas.height=BARIS*PY
 const c=atlas.getContext('2d');c.fillStyle=dasar;c.fillRect(0,0,atlas.width,atlas.height)
 c.lineCap='round';c.lineJoin='round'
 const petak=(i,y0,draw)=>{
  c.save();c.beginPath();c.rect(i%KOLOM*PX,Math.floor(i/KOLOM)*PY,PX,PY);c.clip()
  c.translate(i%KOLOM*PX+2+W/2,Math.floor(i/KOLOM)*PY+2+H);c.scale(W/.30,-H/.14);c.translate(0,-y0);draw();c.restore()
 }
 const kabur=(x,y,a,b,color,alpha)=>{
  c.save();c.translate(x,y);c.scale(a,b);const g=c.createRadialGradient(0,0,0,0,0,1)
  const [R,G,B]=new T.Color(color).getStyle().match(/\d+/g);g.addColorStop(0,`rgba(${R},${G},${B},${alpha})`);g.addColorStop(1,`rgba(${R},${G},${B},0)`)
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 const garis=(color,w,...q)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(q[0],q[1]);q.length===4?c.lineTo(q[2],q[3]):c.quadraticCurveTo(q[2],q[3],q[4],q[5]);c.stroke()}
 for(let mood=0;mood<6;mood++)for(let lid=0;lid<3;lid++)petak(24+mood*3+lid,-.045,()=>{
  kabur(0,.062,.075,.045,terang,.38)
  for(const s of [-1,1]){
   const X=x=>s*x
   kabur(X(.047),.010,.040,.026,bayang,.85);kabur(X(.070),-.047,.040,.030,pipi,.75);kabur(X(.016),-.012,.012,.034,bayang,.6)
   // Brows carry most of the mood.
   const [dalam,luar]=[[.0365,.0355],[.040,.040],[.030,.038],[.049,.048],[.047,.034],[.034,.030]][mood]
   garis(rambut,p?.0052:.0088,X(.020),dalam,X(.047),Math.max(dalam,luar)+.008,X(.073),luar)
   if(!p)garis(rambut,.0062,X(.024),dalam-.001,X(.044),dalam+.007,X(.060),luar+.003)
   const buka=lid===2?0:(lid===1?.45:1)*[1,.80,.86,1.28,1,.62][mood],y=.005,h=.0175*buka
   if(buka){
    c.save();c.beginPath();c.moveTo(X(.0245),y-.002);c.quadraticCurveTo(X(.045),y+h*1.55,X(.071),y+.002);c.quadraticCurveTo(X(.049),y-h*.95-.002,X(.0245),y-.002);c.clip()
    c.fillStyle='#efe3d6';c.fillRect(X(.047)-.03,y-.03,.06,.06)
    c.fillStyle='#3b2118';c.beginPath();c.ellipse(X(.0465),y+.0015,.0108,.0124,0,0,tau);c.fill()
    c.fillStyle='#120b0a';c.beginPath();c.ellipse(X(.0465),y+.0015,.0050,.0060,0,0,tau);c.fill()
    c.fillStyle='rgba(60,30,24,.35)';c.fillRect(X(.047)-.03,y+h*.55,.06,.03)
    c.fillStyle='#fff';c.beginPath();c.ellipse(X(.0465)+.0035,y+.0055,.0024,.0026,0,0,tau);c.fill();c.restore()
    garis('#1d1212',p?.0050:.0040,X(.025),y-.002,X(.046),y+h*1.62,X(.071),y+(p?.005:.0025))
    garis(gelap,.0017,X(.030),y-.006,X(.049),y-h*.98-.004,X(.067),y-.001)
    garis(gelap,.0018,X(.029),y+.006,X(.047),y+h*1.55+.0085,X(.070),y+.007)
   }else{
    garis('#1d1212',p?.0052:.0042,X(.026),y-.001,X(.048),y-.010,X(.070),y+.001)
    garis(gelap,.0018,X(.030),y+.009,X(.047),y+.0135,X(.068),y+.008)
   }
   if(tua){for(const k of [-1,0,1])garis(gelap,.0015,X(.077),y+k*.004,X(.089),y+k*.008);garis(gelap,.0018,X(.032),y-.017,X(.047),y-.024,X(.062),y-.017)}
   if(r.kaca){
    c.strokeStyle='#2b2624';c.lineWidth=.0034;c.beginPath();c.ellipse(X(.047),.003,.0285,.0215,0,0,tau);c.stroke()
    c.fillStyle='rgba(235,245,250,.13)';c.fill();garis('#2b2624',.0034,X(.075),.007,X(.125),.010);garis('#2b2624',.0034,X(.0185),.006,0,.010)
   }
  }
  if(tua)for(const y of [.064,.074,.084])garis(bayang,.0020,-.048,y,0,y+.005,.048,y)
  if(mood===4||mood===2)for(const s of [-1,1])garis(gelap,.0020,s*.007,.028,s*.006,.042)
 })
 for(let mood=0;mood<6;mood++)for(let mulut=0;mulut<4;mulut++)petak(mood*4+mulut,-.185,()=>{
  const m=-.100,senyum=mood===1,sedih=mood===4||mood===5
  for(const s of [-1,1]){
   kabur(s*.070,-.047,.040,.030,pipi,.75)
   kabur(s*.0135,-.063,.012,.008,gelap,.75) // nostrils
   garis(tua||senyum?gelap:bayang,tua?.0026:.0020,s*.026,-.058,s*.041,-.074,s*.040,-.094)
  }
  kabur(0,-.055,.018,.013,terang,.45);kabur(0,-.126,.034,.010,bayang,.75);kabur(0,-.148,.030,.018,terang,.28)
  if(!p&&!r.janggut)kabur(0,-.140,.082,.046,'#4c3a35',.20)
  if(r.janggut){
   const j=r.janggut===2?'#8d8680':'#2a1f1c'
   c.fillStyle=j;c.beginPath();c.moveTo(-.036,-.128);c.quadraticCurveTo(0,-.118,.036,-.128);c.quadraticCurveTo(.044,-.160,.020,-.184);c.lineTo(-.020,-.184);c.quadraticCurveTo(-.044,-.160,-.036,-.128);c.fill()
  }
  if(r.kumis||r.janggut){
   c.fillStyle=r.kumis===2||r.janggut===2?'#8d8680':'#2a1f1c'
   c.beginPath();c.moveTo(0,-.075);c.quadraticCurveTo(.024,-.071,.041,-.089);c.quadraticCurveTo(.022,-.089,0,-.090);c.quadraticCurveTo(-.022,-.089,-.041,-.089);c.quadraticCurveTo(-.024,-.071,0,-.075);c.fill()
  }
  const lebar=.031+(senyum?.006:0),sudut=m+(senyum?.0065:sedih?-.0055:.0005)
  const buka=[0,.007,.018,.016][mulut||(mood===3?3:0)],bulat=mulut===3||(!mulut&&mood===3),w=bulat?.015:lebar
  c.fillStyle=bibir
  c.beginPath();c.moveTo(-w,sudut);c.quadraticCurveTo(-w*.4,m+.0095+buka*.4,0,m+.0065+buka*.4);c.quadraticCurveTo(w*.4,m+.0095+buka*.4,w,sudut)
  c.quadraticCurveTo(0,m-.021-buka*1.3-(senyum?.004:0),-w,sudut);c.fill()
  if(buka){
   c.fillStyle='#3a1514';c.beginPath();c.moveTo(-w*.86,sudut);c.quadraticCurveTo(0,m+.004+buka*.5,w*.86,sudut);c.quadraticCurveTo(0,m-.008-buka*1.5,-w*.86,sudut);c.fill()
   if(!bulat){c.save();c.clip();c.fillStyle='#f2e8dc';c.fillRect(-w*.62,m-.0005+buka*.05,w*1.24,.012);c.restore()}
  }else garis(mix(bibir,'#2a0f0d',.6),.0024,-w,sudut,0,m-.002-(senyum?.008:sedih?-.006:0),w,sudut)
  kabur(0,m-.010-buka,.013,.004,'#ffd8c0',.30)
 })
 return atlas
}
const rangkaTile=new Map()
// 72 frames (6 moods, 3 eyelids, 4 mouths) share one head; only the coordinates differ.
function kepala(p,q=1){
 const nama=p?'muka_wanita':'muka_pria',kunci=nama+q
 if(rangkaTile.has(kunci))return rangkaTile.get(kunci)
 const g=potong(nama,q),pos=new Float32Array(g.n*3),nor=new Float32Array(g.n*3),color=new Float32Array(g.n*3)
 for(let i=0;i<g.n;i++){
  pos.set([g.pos[i*3]/16384,g.pos[i*3+1]/16384-1.566,g.pos[i*3+2]/16384],i*3)
  nor.set([g.nor[i*3]/127,g.nor[i*3+1]/127,g.nor[i*3+2]/127],i*3);color.fill(g.shade[i]/255,i*3,i*3+3)
 }
 const position=new T.BufferAttribute(pos,3),normal=new T.BufferAttribute(nor,3),shade=new T.BufferAttribute(color,3),index=new T.BufferAttribute(g.index,1)
 const tiles=Array.from({length:72},(_,i)=>{
  const f=new T.BufferGeometry(),uv=new Float32Array(g.n*2),mood=Math.floor(i/12),lid=Math.floor(i%12/4),mouth=i%4
  for(let k=0;k<g.n;k++){
   const u=g.uv[k*2]/2048,v=g.uv[k*2+1]/2048,t=v>1.5?24+mood*3+lid:mood*4+mouth
   uv[k*2]=(t%KOLOM*PX+2+u*W)/(KOLOM*PX);uv[k*2+1]=1-(Math.floor(t/KOLOM)*PY+2+(1-(v>1.5?v-2:v))*H)/(BARIS*PY)
  }
  f.setIndex(index);f.setAttribute('position',position);f.setAttribute('normal',normal);f.setAttribute('color',shade);f.setAttribute('uv',new T.BufferAttribute(uv,2))
  return f
 })
 rangkaTile.set(kunci,tiles);return tiles
}
export function portrait(style=0){
 style=Math.abs(style)%rupa.length
 if(cache.has(style))return cache.get(style)
 const map=new T.CanvasTexture(lukis(style))
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const tiles=kepala(rupa[style].p),result={geo:tiles[0],mat:new T.MeshLambertMaterial({map,vertexColors:true}),tiles}
 cache.set(style,result)
 return result
}
export function face(head,style,size=1){
 const {geo,mat,tiles}=portrait(style)
 const m=new T.Mesh(geo,mat)
 const ganti=expression(m,tiles)
 // Beyond ten metres a lighter head makes the same faces.
 let dipakai=tiles
 const pasang=()=>{m.geometry=dipakai[m.userData.frame||0]}
 m.jarak=q=>{dipakai=q===2?kepala(rupa[Math.abs(style)%rupa.length].p,2):tiles;pasang()}
 head.express=(...a)=>{const r=ganti(...a);if(dipakai!==tiles)pasang();return r}
 m.name='Wajah · PSX';m.scale.setScalar(size);m.receiveShadow=true;head.add(m)
 return m
}
