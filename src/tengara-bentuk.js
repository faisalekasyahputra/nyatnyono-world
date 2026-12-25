import {T,V,C,group,box,pole,rod,blob,mesh,texture,Patch,PI} from './kit.js'
import {approachRoute} from './lintasan.js'
import {segments,project,lots,fromMiddle} from './tapak.js'
import {pernak} from './tengara.js'

// Walls, fences, signs and small stalls of tengara.js. Everything is made of
// shared boxes and poles, so ziarah.js can batch it with the rest of the road.
const cream=0xfff6df,metal=0xbdbfc2,iron=0x3b3a38,grey=0x9a9a96,coal=0x292a2c
// Where each named thing ended up. qa/tengara.mjs compares it with the record.
export const placed=[]
// One sheet carries every sign. Rows are 1024 x 128.
const rows=pernak.filter(p=>p.teks)
let sheet
function signs(){
 return sheet??=new T.MeshLambertMaterial({side:T.DoubleSide,map:texture(1024,128*rows.length,(c,w)=>{
  c.textAlign='center';c.textBaseline='middle'
  rows.forEach(({teks,bg,fg,w:W=2,h:H=.7},i)=>{
   // Letters are drawn as wide as the board makes them, never stretched.
   const y=i*128,k=128*W/H/w
   c.save();c.translate(0,y);c.fillStyle=bg;c.fillRect(0,0,w,128)
   c.scale(1/k,1);c.strokeStyle=c.fillStyle=fg;c.lineWidth=3;c.strokeRect(5,5,w*k-10,118)
   teks.forEach((t,j)=>{
    const h=104/teks.length
    c.font='900 '+h*.78+'px Arial';c.fillText(t,w*k/2,64+(j-(teks.length-1)/2)*h,w*k-26)
   })
   c.restore()
  })
 })})
}
function board(g,o,x,y,z,w,h){
 faces.push([group(g,x,y,z+.035),rows.indexOf(o),w/2,h/2])
 box(g,iron,x,y,z,w+.06,h+.06,.05)
}
// All sign faces together are one mesh, so the whole road costs one draw call.
const faces=[]
function print(root){
 const p=new Patch(),n=rows.length
 for(const [g,i,w,h] of faces.splice(0)){
  g.updateWorldMatrix(true,false)
  const at=(x,y)=>V(x,y,0).applyMatrix4(g.matrixWorld).toArray(),a=1-(i+.985)/n,b=1-(i+.015)/n
  p.quad(at(-w,-h),at(w,-h),at(w,h),at(-w,h),cream)
  p.uv.splice(-12,12,0,a,1,a,0,b,0,b,1,a,1,b)
 }
 p.build(root,signs(),false)
}
const tone=(c,k)=>C(c).multiplyScalar(k).getHex()

export function landmarks(root,H,{rock,stonewall,slate,wood,board:plank,kerb}){
 const road=approachRoute(H)
 // Local z points to the carriageway, x runs along it.
 function place(s,sisi,mundur,reach){
  const p=road.at(s,sisi*fromMiddle(s,mundur,reach)),a=road.at(s-1),b=road.at(s+1)
  return group(root,p.x,H(p.x,p.z),p.z,Math.atan2(b.x-a.x,b.z-a.z)+sisi*PI/2)
 }
 const clear=(g,w,d,least=.1)=>{
  g.updateMatrixWorld(true)
  for(let i=0;i<=4;i++)for(const k of [-.5,.5]){
   const p=V(w*(i/4-.5),0,d*k).applyMatrix4(g.matrixWorld)
   if(kerb(p.x,p.z)<least)return false
  }
  return true
 }
 // Puts a truck on its wheels: pitch and roll follow the ground.
 const settle=g=>{
  g.updateMatrixWorld(true)
  const at=(x,z)=>{const p=V(x,0,z).applyMatrix4(g.matrixWorld);return H(p.x,p.z)}
  const [a,b,c,d]=[at(-.86,1.95),at(.86,1.95),at(-.86,-2.5),at(.86,-2.5)],front=(a+b)/2,back=(c+d)/2
  g.position.y+=back+(front-back)*2.5/4.45-g.getWorldPosition(V()).y
  g.rotation.order='YXZ';g.rotation.x=Math.atan2(back-front,4.45);g.rotation.z=Math.atan2(b-a+d-c,3.44)
  return g
 }
 const wheel=(g,x,z,r,w=.2)=>{pole(g,coal,x,r,z,r,w).rotation.z=PI/2}
 // One bay of a fence or wall, w wide.
 const bay={
  baluster(g,w,{warna,alas,h=.5}){
   box(g,alas==='batu'?rock:alas??tone(warna,.9),0,h/2-.6,0,w,h+1.2,.26)
   const n=Math.round(w/.27)
   for(let i=0;i<n;i++)box(g,warna,w*((i+.5)/n-.5),h+.32,0,.1,.64,.1)
   box(g,warna,0,h+.05,0,w,.12,.3);box(g,warna,0,h+.68,0,w,.1,.22);box(g,warna,-w/2,h/2+.45,0,.26,h+.98,.28)
  },
  besi(g,w,{warna,alas=0xcfcabb,topi=0xe8c23d}){
   box(g,alas,0,-.3,0,w,1.3,.18);box(g,alas,-w/2,.75,0,.24,1.7,.26);box(g,topi,-w/2,1.64,0,.3,.1,.32)
   const n=Math.round(w/.2)
   for(let i=1;i<n;i++)box(g,warna,w*(i/n-.5),.92,0,.045,1.14,.045)
   for(const y of [.55,1.4])box(g,warna,0,y,0,w,.06,.06)
  },
  seng(g,w,{warna=0xb4bcbf}){
   box(g,warna,0,.85,0,w,2.1,.04)
   for(let i=0;i<w/.24;i++)box(g,tone(warna,i%5===2?.62:.84),.12+i*.24-w/2,.85,0,.08,2.12,.075)
  },
  batu(g,w,{h=1.4,tebal=.45,belang}){
   box(g,rock,0,h/2-.7,0,w+.04,h+1.4,tebal);box(g,grey,0,h+.03,0,w+.04,.09,tebal+.08)
   // Kerb stones along the top, painted black and white.
   if(belang)for(let i=0;i<4;i++)box(g,i%2?coal:cream,w*((i+.5)/4-.5),h+.13,tebal*.3,w/4,.16,.2)
  },
  tembok(g,w,{h=1.6,warna,alas,lampu}){
   box(g,warna,0,h/2-.5,0,w+.02,h+1,.18);box(g,alas,0,-.05,0,w+.02,1.1,.22);box(g,alas,0,h+.04,0,w+.02,.09,.28)
   if(lampu){box(g,warna,-w/2,h/2-.3,0,.34,h+1.1,.34);blob(g,cream,-w/2,h+.42,0,.17,.17,.17)}
  },
  // Clipped hedge.
  hidup(g,w){
   box(g,0x33572b,0,.3,0,w+.05,1.1,.85);box(g,0x47743a,0,.87,.02,w+.05,.12,.93)
  },
  motif(g,w,{warna}){
   box(g,stonewall,0,.05,0,w,1.6,.24);box(g,cream,0,.88,0,w,.07,.3)
   for(let i=0;i<w/.22;i++)box(g,warna,.11+i*.22-w/2,1.32,0,.05,.82,.05)
   box(g,warna,0,1.7,0,w,.06,.06);box(g,stonewall,-w/2,.6,0,.34,2.7,.34)
  },
  gerbang(g,w,{warna}){
   box(g,cream,-w/2+.08,.8,0,.34,2.7,.34)
   box(g,warna,0,.98,0,w-.3,1.75,.07)
   for(let i=0;i<w/.24;i++)box(g,tone(warna,.72),.12+i*.24-w/2,.98,.03,.05,1.72,.06)
  }
 }
 const draw={
  pagar(o){
   const [a,b]=o.s,n=Math.max(1,Math.round((b-a)/1.9)),w=(b-a)/n
   for(let i=0;i<n;i++){
    const s=a+(i+.5)*w,g=place(s,o.sisi,o.mundur)
    // The outer edge of a bend is longer than the centre line.
    const p=road.at(s-w/2,o.sisi*fromMiddle(s,o.mundur)),q=road.at(s+w/2,o.sisi*fromMiddle(s,o.mundur))
    if(clear(g,w,.4))bay[o.gaya](g,Math.max(.4,Math.hypot(q.x-p.x,q.z-p.z)),o)
   }
  },
  papan(o){
   if(o.lot){
    // Above the canopy of a mapped house.
    const r=lots.find(l=>l.id===o.lot),x=r.x+r.nx*(r.d/2+.3),z=r.z+r.nz*(r.d/2+.3)
    return board(group(root,x,H(r.x,r.z)+3.5,z,Math.atan2(r.nx,r.nz)),o,0,0,0,o.w,o.h)
   }
   const g=place(o.s,o.sisi,o.mundur,o.w*.29),{w,h}=o,y=1.15+h/2+(h<1?.75:.1)
   for(const k of [-1,1])pole(g,o.tiang??metal,k*(w/2-.06),y/2+h/4-.1,-.05,o.tiang?.06:.035,y+h/2+.2)
   // Read by people coming up the road.
   g.rotation.y+=o.sisi*.62
   board(g,o,0,y,0,w,h)
  },
  pos(o){
   const g=place(o.s,o.sisi,o.mundur+o.d/2,o.d/2+.76),{w,d,warna}=o,h=2.45
   box(g,slate,0,-.4,0,w+.12,1,d+.12)
   if(o.kios){
    box(g,warna,0,.62,0,w,1.1,d);box(g,tone(warna,.55),0,1.6,-.12,w-.16,.95,d-.3)
    for(const x of [-1,1])for(const z of [-1,1])box(g,warna,x*(w/2-.05),1.3,z*(d/2-.05),.1,2.4,.1)
    box(g,cream,0,1.2,d/2+.1,w,.06,.34)
    for(let i=-2;i<=2;i++)box(g,[0xe8b23c,0xc7402f,0x3f8f5b][Math.abs(i)],i*w*.17,1.36,d/2+.06,.2,.26,.2)
   }else{
    box(g,warna,0,h/2,0,w,h,d)
    box(g,o.pintu??0x5b4b45,-w*.2,1.08,d/2+.02,w>3?1.5:.8,2.02,.06)
    box(g,0x2c3a42,w*.27,1.45,d/2+.02,w>3?1.1:.55,.8,.06)
   }
   box(g,o.kios?tone(warna,.8):metal,0,h+.09,.28,w+.4,.08,d+.95).rotation.x=.09
   if(o.teks)board(g,o,0,h+.42,d/2+.42,w*.86,.62)
  },
  gerobak(o){
   const g=place(o.s,o.sisi,o.mundur+.45,.62)
   box(g,o.warna,0,.78,0,1.7,.72,.78);box(g,cream,0,1.17,0,1.82,.05,.9)
   box(g,0xcfe3e8,0,1.45,-.1,1.4,.5,.5)
   for(const x of [-1,1])for(const z of [-1,1])pole(g,metal,x*.78,1.55,z*.36,.024,.86)
   box(g,o.warna,0,2.02,0,2.1,.09,1.24)
   for(const x of [-.55,.55])pole(g,coal,x,.28,.36,.28,.07).rotation.x=PI/2
  },
  gardu(o){
   for(const k of [-1,1]){
    const g=place(o.s+k*1.35,o.sisi,o.mundur,.4);pole(g,grey,0,4.2,0,.14,9)
   }
   const g=place(o.s,o.sisi,o.mundur,.4)
   for(const y of [4.4,7.6])box(g,iron,0,y,0,3.1,.14,.16)
   box(g,0x7f8b90,0,5.2,0,1.05,1.35,.8);for(let i=-3;i<=3;i++)box(g,0x6b767b,i*.15,5.15,.43,.05,1,.12)
   for(const x of [-.35,0,.35])pole(g,0x6d3b2a,x,6.08,0,.05,.4)
   box(g,0xd9d3c0,0,1.55,.14,.62,.85,.3)
  },
  gerbang(o){
   // Frame across the mouth of the mapped side street, a few metres in.
   const side=mouth(o.jalan,o.sisi,o.masuk);if(!side)return null
   const {x,z,half,turn}=side,g=group(root,x,H(x,z),z,turn)
   for(const k of [-1,1]){
    for(let i=0;i<6;i++)box(g,o.selang&&i%2?o.selang:o.warna,k*(half+.32),i*.52+.1,0,.36,.52,.36)
   }
   box(g,o.warna,0,3.28,0,half*2+1.4,.34,.3)
   box(g,o.selang??metal,0,3.55,0,half*2+1.1,.12,.34)
   if(o.teks)board(g,o,0,3.98,.1,Math.min(3.4,half*2),.62)
   return g
  },
  tiang(o){
   const g=place(o.s,o.sisi,o.mundur,.32)
   box(g,o.warna,0,.9,0,.5,2.8,.5);box(g,cream,0,2.35,0,.64,.12,.64);blob(g,cream,0,2.56,0,.18,.18,.18)
  },
  tugu(o){
   // Village post: white, red foot and crown, a low arched wall behind it.
   const g=place(o.s,o.sisi,o.mundur+.4,.45),red=0xc23a26
   box(g,0xf4f2ea,0,1,0,.72,2.9,.72);box(g,red,0,.12,0,.82,.3,.82);box(g,red,0,2.42,0,.92,.16,.92)
   for(const x of [-1,1])for(const z of [-1,1])box(g,red,x*.4,2.56,z*.4,.12,.16,.12)
   box(g,red,0,2.62,0,.3,.34,.3)
   box(g,0xf4f2ea,0,.4,-1.5,.24,2.2,2.4);box(g,red,0,1.54,-1.5,.36,.12,2.4)
   for(let i=0;i<3;i++)box(g,0xa9a69c,0,.85,-.85-i*.65,.26,.8,.32)
   board(g,o,0,1.3,.37,o.w,o.h);board(group(g,0,0,0,o.sisi*PI/2),o,0,1.3,.37,o.w,o.h)
  },
  pot(o){
   for(let s=o.s[0];s<o.s[1];s+=1.15){
    const g=place(s,o.sisi,o.mundur,.28)
    if(!clear(g,.4,.4,.05))continue
    pole(g,0xa4552f,0,.17,0,.17,.36);blob(g,s%2>1?0x4d8a3b:0x6fa33f,0,.62,0,.28,.4,.28)
   }
  },
  ban(o){
   for(let i=0;i<9;i++){
    const g=place(o.s+(i%4)*.72,o.sisi,o.mundur+(i>7?.5:0),.34)
    pole(g,coal,0,.13+.23*(i>>2),0,.34,.22);pole(g,0x5a5b5c,0,.13+.23*(i>>2),0,.17,.235)
   }
  },
  mural(o){
   const [a,b]=o.s,g=place((a+b)/2,o.sisi,o.mundur),w=b-a
   box(g,0x8fc7dd,0,.55,0,w,2.7,.2);box(g,cream,0,1.95,0,w+.1,.1,.3);box(g,0x76b356,0,.18,.105,w,.6,.012)
   // Children at play, in flat shapes like the painted original.
   const shirts=[0xd9453a,0xf0c43c,0x3f6fc0,0xe88a3a,0x9a55b0]
   for(let i=0;i<5;i++){
    const x=w*((i+.5)/5-.5),y=.62+.1*(i%2),f=box.bind(null,g)
    f(0x8a5a3d,x-.09,y-.32,.112,.08,.36,.02);f(0x8a5a3d,x+.1,y-.3,.112,.08,.34,.02)
    f(shirts[i],x,y+.12,.114,.38,.5,.02);f(0x33425c,x,y-.17,.115,.36,.16,.02)
    rod(g,0xa87350,[x-.18,y+.3,.115],[x-.42,y+.52-.3*(i%2),.115],.035);rod(g,0xa87350,[x+.18,y+.3,.115],[x+.42,y+.4+.15*(i%2),.115],.035)
    blob(g,0xb98058,x,y+.55,.11,.15,.17,.03);blob(g,0x2a2320,x,y+.65,.108,.16,.1,.035)
   }
   blob(g,0xf7d23e,w*.42,1.6,.1,.24,.24,.025)
  },
  bangsal(o){
   // Open timber shed: posts, zinc roof, stacks of sawn wood below.
   const {w,d}=o,g=place(o.s,o.sisi,o.mundur+d/2,d/2+.65)
   for(const x of [-.5,-.17,.17,.5])for(const z of [-.5,.5])box(g,wood,x*(w-.3),1.5,z*(d-.3),.16,z<0?3.1:3.7,.16)
   for(const z of [-.5,.5])box(g,wood,0,z<0?3:3.3,z*(d-.3),w,.16,.14)
   box(g,0x9b8d80,0,3.3,0,w+.8,.07,d+1.3).rotation.x=-.05
   for(let i=-7;i<=7;i++)box(g,0x857468,i*(w+.6)/15,3.35,0,.1,.06,d+1.28).rotation.x=-.05
   for(let i=0;i<3;i++)for(let j=0;j<5;j++)for(let k=0;k<4;k++)
    box(g,(i+j+k)%3?plank:wood,(i-1)*w*.31+.04*((j*3+k)%3),.12+j*.2,-d*.2+k*.42,w*.27,.16,.34)
   for(let i=0;i<9;i++)rod(g,0xb98a57,[-w*.42+i*.22,.05,d*.34],[-w*.42+i*.22+.1,2.7,-d*.44],.05)
   box(g,0xc6a06b,w*.36,.4,d*.2,1.5,.12,1);for(const x of [-.6,.6])box(g,wood,w*.36+x,.15,d*.2,.1,.6,.8)
  },
  halaman(o){
   // Packed gravel where the tankers park. It follows the ground.
   const g=place(o.s,o.sisi,o.mundur+o.d/2),{w,d}=o,n=14,m=12,p=new Patch()
   g.updateMatrixWorld(true)
   const at=(i,j)=>{const x=w*(i/n-.5),z=d*(j/m-.5),v=V(x,0,z).applyMatrix4(g.matrixWorld);return [x,H(v.x,v.z)-g.position.y+.045,z]}
   for(let j=0;j<m;j++)for(let i=0;i<n;i++)p.quad(at(i,j+1),at(i+1,j+1),at(i+1,j),at(i,j),[0xa39a8b,0x9c9284,0xaaa08f][(i*5+j*3)%3])
   p.build(g,undefined,false)
   for(const [x,z,turn,c] of [[-7,-4,.12,0xdfe5e8],[-2.6,-4.6,.05,0x9aa6ad],[2.2,-4.2,-.06,0xdfe5e8],[7,3.4,1.5,0x9aa6ad]]){
    tanker(settle(group(g,x,0,z,turn)),c)
   }
  },
  truk(o){
   const g=place(o.s,o.sisi,o.mundur+1.1,1.1);g.rotation.y+=PI/2;settle(g)
   cab(g,o.warna);box(g,coal,0,.72,-1.1,1.9,.2,4.6)
   for(const k of [-1,1])box(g,o.warna,k*.98,1.35,-1.3,.08,1.1,4.2)
   box(g,o.warna,0,1.35,-3.4,2.04,1.1,.08);box(g,tone(o.warna,.7),0,.86,-1.3,1.96,.12,4.2)
  },
  jemuran(o){
   const g=place(o.s,o.sisi,o.mundur)
   for(const x of [-2,2])pole(g,metal,x,.9,0,.035,2)
   for(const z of [0,.05])rod(g,metal,[-2,1.75-z,z],[2,1.75-z,z],.012)
   ;[0xe2604f,0xf4efe2,0x4f82bf,0xf0c451,0x7fb08a,0xe9e4d8,0xb0628f].forEach((c,i)=>box(g,c,-1.6+i*.53,1.36-.05*(i%3),0,.42,.72+.1*(i%3),.02))
  },
  kerangka(o){
   const g=place(o.s,o.sisi,o.mundur)
   for(const k of [-1,1])pole(g,o.warna,k*1.6,2.1,0,.06,4.8)
   for(const y of [2.5,3.4,4.4])rod(g,o.warna,[-1.6,y,0],[1.6,y,0],.035)
   for(const x of [-.8,0,.8])rod(g,o.warna,[x,2.5,0],[x,4.4,0],.025)
  },
  kanopi(o){
   // Steel canopy of a food stall with red tables, benches and side banners.
   const {w,d}=o,g=place(o.s,o.sisi,o.mundur+d/2,d/2+.5)
   box(g,0xc9b7a0,0,-.38,0,w,.86,d)
   for(const x of [-.5,0,.5])for(const z of [-.5,.5])pole(g,o.warna,x*(w-.3),1.55,z*(d-.3),.045,3)
   box(g,o.warna,0,3.02,.1,w+.5,.07,d+.8).rotation.x=.07;box(g,tone(o.warna,1.3),0,2.86,d/2+.45,w+.5,.34,.04)
   for(const x of [-.27,.27]){
    box(g,0xc8372e,x*w,.78,0,1.7,.06,.7);for(const z of [-.6,.6])box(g,0xc8372e,x*w,.45,z,1.7,.05,.28)
    for(const k of [-.7,.7]){box(g,iron,x*w+k,.4,0,.06,.72,.5);for(const z of [-.6,.6])box(g,iron,x*w+k,.24,z,.05,.4,.2)}
   }
   for(const x of [-.5,.5])box(g,0x3f9a5e,x*(w-.3),1.2,d*.12,.03,1.5,1.7)
  },
  spanduk(o){
   const g=place(o.s,o.sisi,o.mundur)
   for(const k of [-1,1])pole(g,metal,k*.9,1.35,0,.025,2.9)
   box(g,o.warna,0,2.1,0,1.8,.8,.03);box(g,cream,0,2.1,.018,1.3,.16,.012);box(g,cream,0,1.86,.018,.9,.09,.012)
  }
 }
 function cab(g,c){
  box(g,c,0,1.45,1.9,2,1.75,1.45);box(g,0x263540,0,1.82,2.64,1.76,.72,.04)
  for(const k of [-1,1]){box(g,0x263540,k*1.01,1.8,2,.03,.62,.86);box(g,cream,k*.72,.98,2.65,.3,.2,.04)}
  box(g,coal,0,.62,2.66,2.02,.26,.12)
  for(const z of [1.95,-2,-2.95])for(const k of [-1,1])wheel(g,k*.86,z,.47,.32)
 }
 function tanker(g,c){
  cab(g,c);box(g,coal,0,.8,-1.4,1.7,.24,5)
  pole(g,c,0,1.95,-1.35,1.02,4.7).rotation.x=PI/2
  // The box inside the barrel carries the collision outline.
  box(g,c,0,1.75,-1.35,1.5,1.3,4.6)
  for(const z of [.6,-1.35,-3.3])pole(g,tone(c,.75),0,1.95,z,1.045,.1).rotation.x=PI/2
  box(g,metal,0,2.99,-1.35,.62,.14,.62)
 }
 function mouth(s,sisi,deep){
  const p=road.at(s),out=road.at(s,sisi*fromMiddle(s,deep))
  let best=null
  for(const q of segments){
   if(q.wet||q.type==='tertiary')continue
   const f=project(q,out.x,out.z)
   // Runs away from the main road rather than along it.
   if(f.d<9&&Math.abs(q.dx*(out.x-p.x)+q.dz*(out.z-p.z))/fromMiddle(s,deep)>.5&&(!best||f.d<best.d))best={...f,half:q.half,turn:Math.atan2(q.dx,q.dz)}
  }
  if(best&&Math.cos(best.turn)*(p.z-best.z)+Math.sin(best.turn)*(p.x-best.x)<0)best.turn+=PI
  return best
 }
 for(const o of pernak){
  const before=root.children.length
  draw[o.jenis](o)
  const made=root.children.slice(before)
  if(!o.nama||!made.length)continue
  const mid=made[made.length>>1].position
  placed.push({nama:o.nama,n:o.n,x:mid.x,z:mid.z})
 }
 print(root)
}
