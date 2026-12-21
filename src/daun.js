import {T} from './kit.js'

// Painted leaf sheet and plant models, in the manner of 2004 console games:
// a few alpha-cut cards per crown, soft round shading and a textured trunk.
const {sin,cos,PI,min,max,sqrt,floor,hypot}=Math
let state=90210
const rnd=(a=0,b=1)=>a+(b-a)*((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
export const reseed=n=>{state=n}
const SHEET=1024,CELL=256

function mix(a,b,t){
 const f=k=>Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)
 return 'rgb('+f(16)+','+f(8)+','+f(0)+')'
}
function leaf(c,x,y,length,width,angle,fill,light,vein){
 c.save();c.translate(x,y);c.rotate(angle)
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(length*.4,-width,length,0);c.quadraticCurveTo(length*.4,width,0,0)
 c.fillStyle=fill;c.fill()
 c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(length*.4,-width,length,0);c.closePath()
 c.fillStyle=light;c.fill()
 if(vein){c.strokeStyle=vein;c.lineWidth=max(.7,width*.12);c.beginPath();c.moveTo(0,0);c.lineTo(length*.93,0);c.stroke()}
 c.restore()
}
// Four passes from the shaded inside of the crown to the sunlit tips.
function cluster(c,{dark,light,tip=light,length,width,count,radius=106,squash=1,fruit}){
 for(let layer=0;layer<4;layer++)for(let i=0;i<count;i++){
  const a=rnd(0,2*PI),r=radius*sqrt(rnd())*(1-.055*layer),x=cos(a)*r*.82,y=sin(a)*r*.82*squash
  const t=min(1,max(0,.1+layer*.24-y/radius*.24+rnd(-.1,.1)))
  const angle=a+rnd(-.85,.85)
  leaf(c,x,y,length*rnd(.75,1.2),width*rnd(.8,1.15),angle,mix(dark,layer===3&&rnd()<.4?tip:light,t),mix(dark,layer===3&&rnd()<.4?tip:light,min(1,t+.16)),layer>1&&width>5?mix(dark,light,min(1,t+.32)):null)
 }
 if(fruit)for(let i=0;i<fruit[1];i++){
  const a=rnd(0,2*PI),r=radius*rnd(.2,.72),x=cos(a)*r,y=sin(a)*r+8
  c.fillStyle=mix(fruit[0],0,.25);c.beginPath();c.ellipse(x,y,fruit[2],fruit[2]*1.2,.2,0,7);c.fill()
  c.fillStyle=mix(fruit[0],0xffffff,.12);c.beginPath();c.ellipse(x-1.4,y-2,fruit[2]*.62,fruit[2]*.74,.2,0,7);c.fill()
 }
}
const painters=[
 // 0 mango
 c=>cluster(c,{dark:0x15301b,light:0x4f7d33,tip:0x7ea544,length:35,width:7.6,count:84,fruit:[0xb9a63a,5,5]}),
 // 1 rambutan and avocado
 c=>cluster(c,{dark:0x203d1b,light:0x6f9a3a,tip:0xa6c357,length:27,width:8.4,count:104,fruit:[0xc04a2c,13,4.2]}),
 // 2 sengon, feathered leaves on fine twigs
 c=>{
  for(let layer=0;layer<3;layer++)for(let i=0;i<30;i++){
   const a=rnd(0,2*PI),r=92*sqrt(rnd()),x=cos(a)*r*.8,y=sin(a)*r*.62,angle=a+rnd(-.7,.7),L=rnd(38,58)
   const t=.16+layer*.3-y/300
   c.save();c.translate(x,y);c.rotate(angle)
   c.strokeStyle=mix(0x2e4220,0x7d9b46,t);c.lineWidth=1.3;c.beginPath();c.moveTo(0,0);c.lineTo(L,0);c.stroke()
   for(let k=3;k<L;k+=4.2){
    const l=11*sin(PI*min(1,(k+5)/(L+9)))+3
    for(const s of [-1,1])leaf(c,k,0,l,2.1,s*1.15,mix(0x27451f,0x86a94c,t),mix(0x27451f,0x9cbd5a,t))
   }
   c.restore()
  }
 },
 // 3 pine needles in drooping tufts
 c=>{
  for(let layer=0;layer<3;layer++)for(let i=0;i<34;i++){
   const x=rnd(-100,96),y=rnd(-46,46)*(1-Math.abs(x)/150),t=.12+layer*.3
   for(let k=0;k<15;k++){
    const a=PI/2+rnd(-1.35,1.35),l=rnd(15,29)
    c.strokeStyle=mix(0x12301f,0x5d8a4d,min(1,t+rnd(0,.18)));c.lineWidth=1.7
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+cos(a)*l*.6,y+sin(a)*l*.35,x+cos(a)*l,y+sin(a)*l);c.stroke()
   }
  }
  c.strokeStyle='#4d3a28';c.lineWidth=4;c.beginPath();c.moveTo(-118,-8);c.lineTo(94,2);c.stroke()
 },
 // 4 coconut frond, stem at the left edge
 c=>{
  for(let k=0;k<62;k++){
   const x=-124+k*3.95,l=62*sin(PI*min(1,(k+9)/74))**.6
   for(const s of [-1,1]){
    const t=.24+.5*rnd()*(s<0?1:.6)
    leaf(c,x,0,l*rnd(.88,1.05),3.1,s*(1.12-.45*k/62),mix(0x24441c,0x86a63c,t),mix(0x2c5120,0xa3bd4c,t))
   }
  }
  c.strokeStyle='#a8a354';c.lineWidth=5;c.beginPath();c.moveTo(-128,0);c.lineTo(112,0);c.stroke()
 },
 // 5 banana leaf with split edges
 c=>{
  const edge=k=>58*sin(PI*min(1,max(0,(k+.06)/1.07)))**.62
  for(const s of [-1,1])for(let k=0;k<1;k+=.0155){
   const x=-122+k*244,h=edge(k),gap=rnd()<.13?2.4:0
   c.fillStyle=mix(s<0?0x4f7f2a:0x3c6a24,s<0?0x9cc04a:0x7ba43c,.25+.6*rnd())
   c.beginPath();c.moveTo(x,0);c.lineTo(x+13,s*h);c.lineTo(x+18-gap,s*h*.99);c.lineTo(x+4.6-gap*.3,0);c.fill()
  }
  c.strokeStyle='#c9d07c';c.lineWidth=6;c.beginPath();c.moveTo(-128,0);c.lineTo(108,0);c.stroke()
 },
 // 6 bamboo spray
 c=>{
  for(let layer=0;layer<3;layer++)for(let i=0;i<48;i++){
   const a=rnd(0,2*PI),r=94*sqrt(rnd()),x=cos(a)*r*.85,y=sin(a)*r*.85,t=.14+layer*.3-y/420
   for(let k=0;k<5;k++)leaf(c,x,y,rnd(24,38),3.5,PI/2+rnd(-1.15,1.15),mix(0x2e4c20,0x93ad4c,t),mix(0x34561f,0xb1c463,t))
  }
 },
 // 7 teak, large oval leaves
 c=>cluster(c,{dark:0x24421f,light:0x769343,tip:0xa8a950,length:46,width:18,count:36}),
 // 8 red-tipped syzygium
 c=>{
  cluster(c,{dark:0x18391e,light:0x4c7a32,length:19,width:5,count:150,radius:112})
  for(let i=0;i<120;i++){
   const a=rnd(0,2*PI),r=108*sqrt(rnd(.12,1)),y=sin(a)*r*.86,t=rnd()
   leaf(c,cos(a)*r*.86,y,rnd(13,20),4.4,a+rnd(-.7,.7),mix(0x8f2f1c,0xd9632f,t),mix(0xb0402a,0xf08a4a,t))
  }
 },
 // 9 dense clove and mast tree foliage
 c=>cluster(c,{dark:0x122c1a,light:0x3f6d30,tip:0x71963c,length:22,width:5.4,count:165,radius:114}),
 // 10 clipped hedge, fills the cell
 c=>{
  c.fillStyle='#20401f';c.fillRect(-128,-128,256,256)
  for(let layer=0;layer<4;layer++)for(let i=0;i<330;i++){
   const x=rnd(-134,134),y=rnd(-134,134),t=min(1,max(0,.12+layer*.23-y/900+rnd(-.08,.08)))
   leaf(c,x,y,rnd(12,19),4.6,rnd(0,7),mix(0x1b3a1c,0x6f9a3c,t),mix(0x1f431f,0x90b551,t))
  }
 },
 // 11 grass tuft, rooted at the lower edge
 c=>{
  for(let i=0;i<190;i++){
   const x=rnd(-92,92),h=rnd(60,196)*(1-Math.abs(x)/190),b=rnd(-46,46),t=rnd()
   c.fillStyle=mix(0x4a6c28,0xa6bd55,t);c.beginPath();c.moveTo(x-3.4,128);c.quadraticCurveTo(x+b*.3,128-h*.6,x+b,128-h);c.quadraticCurveTo(x+b*.3+5,128-h*.5,x+3.4,128);c.fill()
  }
 },
 // 12 furrowed bark, fills the cell
 c=>{
  c.fillStyle='#63503b';c.fillRect(-128,-128,256,256)
  for(let i=0;i<620;i++){
   const x=rnd(-130,130),y=rnd(-140,120),l=rnd(18,74),t=rnd()
   c.strokeStyle=mix(0x352a1f,0x9a8163,t);c.lineWidth=rnd(1.4,5);c.globalAlpha=.55
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+rnd(-7,7),y+l*.5,x+rnd(-4,4),y+l);c.stroke()
  }
  c.globalAlpha=1
 },
 // 13 ringed palm trunk, fills the cell
 c=>{
  c.fillStyle='#8a7a62';c.fillRect(-128,-128,256,256)
  for(let y=-128;y<128;y+=16){
   c.fillStyle=mix(0x5b4d3b,0x7d6d55,rnd());c.fillRect(-128,y,256,5)
   c.fillStyle=mix(0xa3937a,0xb9aa8f,rnd());c.fillRect(-128,y+5,256,3)
  }
  for(let i=0;i<260;i++){c.fillStyle=rnd()<.5?'#4b3f3044':'#c4b69a3a';c.fillRect(rnd(-128,128),rnd(-128,128),rnd(2,6),rnd(3,16))}
 },
 // 14 bamboo culm, fills the cell
 c=>{
  const g=c.createLinearGradient(-128,0,128,0)
  g.addColorStop(0,'#5d7030');g.addColorStop(.45,'#b3ba5f');g.addColorStop(1,'#6b7a36')
  c.fillStyle=g;c.fillRect(-128,-128,256,256)
  for(let y=-128;y<128;y+=64){c.fillStyle='#e0dc9c';c.fillRect(-128,y,256,5);c.fillStyle='#4d5a28';c.fillRect(-128,y+5,256,5)}
 },
 // 15 bougainvillea
 c=>{
  cluster(c,{dark:0x1f4020,light:0x5f8c38,length:21,width:7,count:80,radius:108})
  for(let i=0;i<150;i++){
   const a=rnd(0,2*PI),r=106*sqrt(rnd()),t=rnd()
   for(let k=0;k<3;k++)leaf(c,cos(a)*r*.86,sin(a)*r*.8,rnd(11,16),6,k*2.1+t*6,mix(0xa8266a,0xef6fa8,t),mix(0xc23a7c,0xff9cc4,t))
  }
 }
]
// Colours spread under the transparent rim and every smaller copy keeps the
// same share of leaf, so crowns stay full at a distance instead of thinning.
function cutout(canvas){
 const w=canvas.width,h=canvas.height,src=canvas.getContext('2d').getImageData(0,0,w,h).data
 const base=new Uint8Array(src.length)
 for(let y=0;y<h;y++)base.set(src.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4)
 return cutoutData(base,w,h)
}
export function cutoutData(base,w,h,cells=4,lines=4){
 const size=w/cells
 for(let cy=0;cy<lines;cy++)for(let cx=0;cx<cells;cx++){
  let r=0,g=0,b=0,n=0
  for(let y=cy*size;y<(cy+1)*size;y+=2)for(let x=cx*size;x<(cx+1)*size;x+=2){
   const k=(y*w+x)*4
   if(base[k+3]>200){r+=base[k];g+=base[k+1];b+=base[k+2];n++}
  }
  if(!n)continue
  r/=n;g/=n;b/=n
  for(let y=cy*size;y<(cy+1)*size;y++)for(let x=cx*size;x<(cx+1)*size;x++){
   const k=(y*w+x)*4,a=base[k+3]/255
   if(a<1){base[k]=base[k]*a+r*(1-a);base[k+1]=base[k+1]*a+g*(1-a);base[k+2]=base[k+2]*a+b*(1-a)}
  }
 }
 const share=(d,n)=>{let k=0;for(let i=3;i<d.length;i+=4)if(d[i]>127)k++;return k/n}
 const mipmaps=[{data:base,width:w,height:h}],wanted=share(base,w*h)
 for(let W=w,H=h,last=base;W>1||H>1;){
  const U=max(1,W>>1),V=max(1,H>>1),d=new Uint8Array(U*V*4)
  for(let y=0;y<V;y++)for(let x=0;x<U;x++)for(let c=0;c<4;c++){
   const x2=min(W-1,2*x+1),y2=min(H-1,2*y+1)
   d[(y*U+x)*4+c]=(last[(2*y*W+2*x)*4+c]+last[(2*y*W+x2)*4+c]+last[(y2*W+2*x)*4+c]+last[(y2*W+x2)*4+c])>>2
  }
  last=d;W=U;H=V
  const alpha=new Uint32Array(256)
  for(let i=3;i<d.length;i+=4)alpha[d[i]]++
  let cut=255,sum=0
  while(cut>1&&(sum+=alpha[cut])<wanted*U*V)cut--
  const f=min(3,128/max(1,cut)),out=d.slice()
  for(let i=3;i<d.length;i+=4)out[i]=min(255,d[i]*f)
  mipmaps.push({data:out,width:U,height:V})
 }
 const t=new T.DataTexture(base,w,h,T.RGBAFormat)
 t.mipmaps=mipmaps;t.generateMipmaps=false
 t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.anisotropy=4;t.needsUpdate=true
 return t
}
let sheet
export function leafSheet(){
 if(sheet)return sheet
 const canvas=document.createElement('canvas');canvas.width=canvas.height=SHEET
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.lineCap=c.lineJoin='round'
 painters.forEach((draw,i)=>{
  reseed(1200+i*77)
  c.save()
  c.beginPath();c.rect(i%4*CELL,(i>>2)*CELL,CELL,CELL);c.clip()
  c.translate((i%4+.5)*CELL,((i>>2)+.5)*CELL)
  draw(c);c.restore()
 })
 return sheet=cutout(canvas)
}

// ---------------------------------------------------------------- geometry
class Plant{
 pos=[];nor=[];uv=[];col=[];idx=[]
 vertex(p,n,tile,u,v,c){
  const l=hypot(...n)||1
  this.pos.push(...p);this.nor.push(n[0]/l,n[1]/l,n[2]/l);this.col.push(c*.98,c,c*.95)
  this.uv.push((tile%4+.006+u*.988)/4,(3-(tile>>2)+.006+v*.988)/4)
  return this.pos.length/3-1
 }
 // Card given by its centre and two half axes. Normals point away from the
 // heart of the crown, which shades the whole tree as one soft volume.
 card(tile,o,right,up,heart,shade=[.62,1.08]){
  const id=[]
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const p=[0,1,2].map(k=>o[k]+right[k]*(u*2-1)+up[k]*(v*2-1))
   const n=[0,1,2].map(k=>p[k]-heart[k])
   n[1]+=heart[3]*.55
   const t=min(1,max(0,(p[1]-heart[1])/heart[3]*.5+.5))
   id.push(this.vertex(p,n,tile,u,v,shade[0]+(shade[1]-shade[0])*t))
  }
  this.idx.push(id[0],id[1],id[2],id[0],id[2],id[3])
 }
 tube(tile,points,radii,sides=6,repeat=.5,tint=1,from=0){
  let length=0
  const rings=points.map((p,i)=>{
   if(i)length+=hypot(p[0]-points[i-1][0],p[1]-points[i-1][1],p[2]-points[i-1][2])
   const ring=[]
   for(let s=0;s<=sides;s++){
    const a=s/sides*2*PI,n=[cos(a),.12,sin(a)]
    ring.push(this.vertex([p[0]+n[0]*radii[i],p[1],p[2]+n[2]*radii[i]],n,tile,.5+.48*sin(a),(from+length*repeat)%1,tint*(i?1:.8)))
   }
   return ring
  })
  for(let i=1;i<rings.length;i++)for(let s=0;s<sides;s++)this.idx.push(rings[i-1][s],rings[i][s],rings[i-1][s+1],rings[i-1][s+1],rings[i][s],rings[i][s+1])
 }
 // Curved strip for fronds and banana leaves, drooping towards its tip.
 strip(tile,from,yaw,length,width,rise,droop,parts=4,shade=1){
  let last
  for(let i=0;i<=parts;i++){
   const t=i/parts,r=length*t*(1-.16*t),y=from[1]+rise*length*t-droop*length*t*t
   const o=[from[0]+sin(yaw)*r,y,from[2]+cos(yaw)*r],w=width*.5
   const row=[-1,1].map((s,k)=>this.vertex([o[0]+cos(yaw)*w*s,o[1]-.1*width,o[2]-sin(yaw)*w*s],[cos(yaw)*s*.35,1,-sin(yaw)*s*.35],tile,t,k,shade*(.8+.28*t)))
   if(last)this.idx.push(last[0],last[1],row[0],row[0],last[1],row[1])
   last=row
  }
 }
 crown(tile,o,rx,ry,count,size,{shade,low=-.45,core=2}={}){
  const heart=[o[0],o[1],o[2],max(rx,ry)]
  for(let i=0;i<core;i++){
   const a=i*PI/core+.4
   this.card(tile,o,[cos(a)*rx*.95,0,sin(a)*rx*.95],[0,ry*.95,0],heart,shade)
  }
  for(let i=0;i<count;i++){
   const y=low+(1-low)*(i+.5)/count,a=i*2.39996+rnd(-.2,.2),r=sqrt(max(0,1-y*y))
   const d=[cos(a)*r,y,sin(a)*r]
   const p=[o[0]+d[0]*rx*.58,o[1]+d[1]*ry*.6,o[2]+d[2]*rx*.58],s=size*rnd(.88,1.14)
   // Two axes across the outward direction, rolled at random.
   const flat=hypot(d[0],d[2])||1
   let u=[-d[2]/flat,0,d[0]/flat],v=[-d[0]*d[1]/flat,flat,-d[2]*d[1]/flat]
   if(flat<.05){u=[1,0,0];v=[0,0,1]}
   const q=rnd(-.5,.5),C=cos(q)*s,S=sin(q)*s
   this.card(tile,p,[0,1,2].map(k=>u[k]*C+v[k]*S),[0,1,2].map(k=>v[k]*C-u[k]*S),heart,shade)
  }
 }
 build(){
  const g=new T.BufferGeometry()
  g.setIndex(this.idx)
  for(const [key,list,n] of [['position',this.pos,3],['normal',this.nor,3],['uv',this.uv,2],['color',this.col,3]])g.setAttribute(key,new T.Float32BufferAttribute(list,n))
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
 }
}
const wood=12,palm=13,culm=14
// Broad crowns are built from uneven lobes around forked limbs, so no two
// sides of a tree have the same outline.
function round(tile,h,rx,ry,size,radius,lobes,shade=[.7,1.24]){
 return p=>{
  const y=h-ry*1.02,fork=y*.46
  p.tube(wood,[[0,-.6,0],[.07,fork*.5,.03],[-.05,fork,0]],[radius*1.45,radius,radius*.8],6,.5,1.2)
  for(const [x,up,z,k] of lobes){
   const o=[x*rx,y+up*ry,z*rx]
   p.tube(wood,[[-.05,fork-.12,0],[o[0]*.5,(fork+o[1])*.5,o[2]*.5],[o[0],o[1]+ry*.2,o[2]]],[radius*.62,radius*.36,radius*.12],4,.5,1.15)
   p.crown(tile,o,rx*k,ry*k,Math.round(5+9*k),size*(.55+.45*k),{shade,core:k>.7?2:1,low:-.5})
  }
 }
}
const cone=(tile,base,h,r,tiers,radius,shade)=>p=>{
 p.tube(wood,[[0,-.5,0],[0,h*.8,0]],[radius,radius*.35],5)
 for(let j=0;j<tiers;j++){
  const t=j/(tiers-1),y=base+(h-base)*(.08+.8*t),w=r*(1-.82*t),tall=(h-base)/tiers*1.15
  for(let i=0;i<3;i++){
   const a=i*PI/3+j*.52
   p.card(tile,[0,y,0],[cos(a)*w,0,sin(a)*w],[0,tall,0],[0,y-tall*.4,0,r],shade)
  }
  if(j%2===0)p.card(tile,[0,y-tall*.2,0],[w*.92,0,0],[0,.12*w,w*.92],[0,y-tall,0,r],shade)
 }
}
// height and radius drive spacing; trunk is the only solid part.
export const species={
 mangga:{height:7.4,radius:3.1,trunk:.27,build:round(0,7.4,3.1,2.5,1.7,.24,[[.02,.1,-.04,.78],[.5,-.24,.2,.55],[-.44,-.12,-.32,.6],[-.18,-.34,.5,.5]])},
 rambutan:{height:6.3,radius:2.6,trunk:.22,build:round(1,6.3,2.6,2.1,1.5,.19,[[-.06,.14,.05,.74],[.46,-.16,-.28,.56],[-.42,-.28,.3,.55]])},
 sengon:{height:13.5,radius:4.3,trunk:.25,build:p=>{
  p.tube(wood,[[0,-.6,0],[.16,4.2,.05],[-.08,8.6,.1],[.1,11.7,0]],[.31,.24,.18,.08],6,.4,1.25)
  for(let i=0;i<5;i++){
   const a=i*1.257+.3,r=2.7+.5*(i%2),y=8.2+.62*i
   p.tube(wood,[[-.05,y-1.5,.08],[cos(a)*r,y+.65,sin(a)*r]],[.1,.03],4,.5,1.2)
   p.crown(2,[cos(a)*r*.86,y+.9,sin(a)*r*.86],2.2,.92,5,1.42,{core:1,low:-.1,shade:[.76,1.24]})
  }
  p.crown(2,[0,12.1,0],2.7,1.2,7,1.65,{low:0,shade:[.76,1.26]})
 }},
 pinus:{height:14,radius:2.6,trunk:.26,build:p=>{
  p.tube(wood,[[0,-.6,0],[0,13,0]],[.29,.05],6,.4,1.25)
  for(let j=0;j<10;j++){
   const y=2.9+j*1.08,r=2.85*(1-j/11.4)
   for(let i=0;i<5;i++){
    const a=i*2*PI/5+j*.62
    // Boughs start at the trunk and slope down. Each hangs its own curtain.
    p.card(3,[cos(a)*r*.5,y-r*.12,sin(a)*r*.5],[cos(a)*r*.6,-r*.15,sin(a)*r*.6],[0,1.5-.07*j,0],[0,y-1.4,0,3],[.72,1.2])
   }
  }
  for(let i=0;i<3;i++){const a=i*PI/3;p.card(3,[0,13.2,0],[cos(a)*.85,0,sin(a)*.85],[0,1.35,0],[0,12,0,2],[.8,1.2])}
 }},
 kelapa:{height:10.5,radius:3.4,trunk:.2,build:p=>{
  const top=[.95,9.3,.2]
  p.tube(palm,[[0,-.5,0],[.08,2.4,0],[.34,5.2,.05],[.66,7.6,.12],top],[.3,.185,.16,.145,.17],7,.33,1.1)
  for(let i=0;i<17;i++){
   const a=i*2.39996,up=i<5?1.12:i<11?.7:.2
   p.strip(4,[top[0],top[1]+.1,top[2]],a,3.9,2,up,up*.86+.5,6,i<11?1.2:.92)
  }
  for(let i=0;i<5;i++){
   const a=i*1.3,o=[top[0]+.27*cos(a),top[1]-.2,top[2]+.27*sin(a)]
   p.card(0,o,[.2,0,0],[0,.22,0],[...o,.3],[.9,1.2]);p.card(0,o,[0,0,.2],[0,.22,0],[...o,.3],[.9,1.2])
  }
 }},
 pisang:{height:3.6,radius:1.7,trunk:.18,build:p=>{
  for(const [x,z,h,turn] of [[0,0,2.2,0],[.78,.4,1.65,1.1],[-.6,.52,1.35,2.3]]){
   p.tube(culm,[[x,-.3,z],[x+.05,h,z]],[.16,.085],6,.03,.92,.56)
   for(let i=0;i<8;i++)p.strip(5,[x+.05,h-.1,z],turn+i*2.39996,h*.98,.84,i<3?1.35:i<6?.98:.6,i<3?.92:1.12,4,1.02+.05*(i%3))
  }
 }},
 bambu:{height:9.5,radius:2.9,trunk:.75,build:p=>{
  for(let i=0;i<11;i++){
   const a=i*2.39996,r=.16+.055*i,h=6.6+(i*37%10)*.28,lean=.6+.17*(i%5)
   const at=t=>[cos(a)*(r+lean*t*t*1.35),h*t-.3*(t===0),sin(a)*(r+lean*t*t*1.35)]
   p.tube(culm,[at(0),at(.45),at(.8),at(1)],[.056,.05,.037,.014],4,.55)
   for(const t of [.42,.6,.78,.95]){
    const o=at(t),s=1.62-.5*Math.abs(t-.68),b=a+i+t*3
    p.card(6,o,[cos(b)*s,0,sin(b)*s],[0,s*.92,0],[0,h*.45,0,4],[.72,1.18])
   }
  }
 }},
 jati:{height:10.8,radius:2.5,trunk:.24,build:p=>{
  p.tube(wood,[[0,-.6,0],[.06,5,.03],[-.05,8.8,0]],[.27,.2,.1],6,.4,1.35)
  p.crown(7,[.35,6.8,.1],1.8,1.15,7,1.3,{shade:[.7,1.2]});p.crown(7,[-.12,8.7,0],2.3,1.7,11,1.45,{shade:[.72,1.25]});p.crown(7,[-.9,7.4,-.6],1.3,.95,5,1.05,{shade:[.7,1.2],core:1})
 }},
 cengkeh:{height:6.6,radius:2,trunk:.17,build:cone(9,.7,6.8,2.15,5,.15,[.76,1.24])},
 glodokan:{height:7.6,radius:.95,trunk:.16,build:p=>{
  p.tube(wood,[[0,-.5,0],[0,5,0]],[.15,.07],5)
  for(let j=0;j<5;j++){
   const y=1.55+j*1.3,w=[.86,.98,.92,.72,.42][j]
   for(let i=0;i<3;i++){const a=i*PI/3+j*.5;p.card(9,[0,y,0],[cos(a)*w,0,sin(a)*w],[0,.98,0],[0,y,0,1.6],[.8,1.26])}
  }
 }},
 pucuk:{height:3.5,radius:1.05,trunk:.12,build:p=>{
  p.tube(wood,[[0,-.4,0],[0,1.6,0]],[.09,.05],5)
  for(let j=0;j<3;j++){
   const y=.86+j*.88,w=[1.02,.82,.46][j]
   for(let i=0;i<3;i++){const a=i*PI/3+j*.5;p.card(8,[0,y,0],[cos(a)*w,0,sin(a)*w],[0,.78,0],[0,y,0,1.4],[.84,1.28])}
  }
 }},
 perdu:{height:1.25,radius:.8,trunk:0,build:p=>p.crown(9,[0,.52,0],.78,.6,6,.55,{low:-.2,shade:[.78,1.24]})},
 bugenvil:{height:2.1,radius:1,trunk:0,build:p=>{
  p.tube(wood,[[0,-.3,0],[.05,1.1,0]],[.055,.03],4)
  p.crown(15,[0,1.2,0],.95,.8,9,.66,{low:-.5,shade:[.8,1.2]});p.crown(15,[.4,.62,.2],.6,.5,4,.45,{core:1,shade:[.75,1.1]})
 }}
}
export function plantGeometry(name){
 const p=new Plant()
 reseed(5100+Object.keys(species).indexOf(name)*313)
 species[name].build(p)
 return p.build()
}
export function tuftGeometry(tile=11){
 const p=new Plant()
 for(let i=0;i<2;i++){const a=i*PI/2+.3;p.card(tile,[0,.19,0],[cos(a)*.3,0,sin(a)*.3],[0,.2,0],[0,-1,0,2],[.7,1.05])}
 return p.build()
}
