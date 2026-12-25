import data from './map.json'
import {buildings,widths,roadWidth} from './roadside.js'
import {gaya,petak,pernak} from './tengara.js'
import {tambahan,duaLantai} from './bukti.js'
import {approachRoute,eastStreet,journey,itinerary} from './lintasan.js'

// Site plan of the village. Every mapped footprint becomes one or more clean
// rectangles that stay inside it, keep a gap to the neighbours, leave a verge
// beside the road and turn their front door towards the nearest street.
// Nothing here reads the terrain, and the road network is never changed.
const {hypot,min,max,abs,floor,ceil,round,sin,cos,atan2,PI}=Math

// Hand-built sites which replace the generic house on the same footprint.
export const reserved=new Set([
 1396579682,1396579655,1396589281,1396589280,
 1411615081,1396579624,1396579637,
 1396579728,1396579666,1396579665,1396579722,1396579660,1396579661,1396579662
])
export const hash=id=>Math.imul(id^(id>>>16),0x45d9f3b)>>>0

// ---------------------------------------------------------------- streets
// Roads and streams share a spatial index. Water keeps its own clearance.
const size=24,cellOf=n=>floor(n/size),keyOf=(i,j)=>i*100003+j
const water={stream:2.3,river:3.4}
const lines=new Map()
export const segments=[]
for(const [id,type,points] of data.ways){
 const half=(widths[type]||0)/2||water[type]
 if(!half)continue
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],length=hypot(u-x,v-z)
  if(length<.01)continue
  segments.push({id,type,wet:!!water[type],half,x,z,u,v,length,dx:(u-x)/length,dz:(v-z)/length})
 }
}
for(const s of segments){
 const r=s.half+1
 for(let i=cellOf(min(s.x,s.u)-r);i<=cellOf(max(s.x,s.u)+r);i++)for(let j=cellOf(min(s.z,s.v)-r);j<=cellOf(max(s.z,s.v)+r);j++){
  const k=keyOf(i,j)
  if(!lines.has(k))lines.set(k,[])
  lines.get(k).push(s)
 }
}
let visit=0
export function around(x,z,range,fn){
 const turn=++visit
 for(let i=cellOf(x-range);i<=cellOf(x+range);i++)for(let j=cellOf(z-range);j<=cellOf(z+range);j++){
  const list=lines.get(keyOf(i,j))
  if(list)for(const s of list)if(s.mark!==turn){s.mark=turn;fn(s)}
 }
}
export function project(s,x,z){
 const t=min(s.length,max(0,(x-s.x)*s.dx+(z-s.z)*s.dz))
 const px=s.x+s.dx*t,pz=s.z+s.dz*t
 return {x:px,z:pz,t,d:hypot(x-px,z-pz)}
}
// Closest street edge. gap is negative on the carriageway itself.
export function nearestRoad(x,z,range=40,wet=false){
 let best=null
 around(x,z,range,s=>{
  if(s.wet!==wet)return
  const p=project(s,x,z),gap=p.d-s.half
  if(gap<range&&(!best||gap<best.gap))best={...p,gap,s}
 })
 return best
}

// ------------------------------------------------------------- rectangles
// n is the outward normal of the front, u runs left to right along it.
export function corners({x,z,w,d,nx,nz}){
 const ux=nz,uz=-nx,a=w/2,b=d/2
 return [[-a,b],[a,b],[a,-b],[-a,-b]].map(([s,t])=>[x+ux*s+nx*t,z+uz*s+nz*t])
}
const sides=[[0,1],[1,0],[0,-1],[-1,0]]
// Outward direction and distance of side k: front, right, back, left.
function side(r,k){
 const [s,t]=sides[k]
 return {nx:r.nz*s+r.nx*t,nz:-r.nx*s+r.nz*t,reach:k%2?r.w/2:r.d/2,span:k%2?r.d:r.w}
}
function inset(r,k,amount,least=4.2){
 const dim=k%2?'w':'d',q=side(r,k)
 const cut=min(amount,r[dim]-least)
 if(cut<=0)return 0
 r[dim]-=cut;r.x-=q.nx*cut/2;r.z-=q.nz*cut/2
 return cut
}
// Largest separation of two rectangles and the side of a which faces b.
export function separation(a,b){
 let best=-Infinity,face=0
 const p=corners(b)
 for(let k=0;k<4;k++){
  const q=side(a,k)
  let least=Infinity
  for(const [x,z] of p)least=min(least,(x-a.x)*q.nx+(z-a.z)*q.nz)
  if(least-q.reach>best){best=least-q.reach;face=k}
 }
 return {gap:best,face}
}
export function clearance(a,b){
 const p=separation(a,b),q=separation(b,a)
 return p.gap>=q.gap?{gap:p.gap,mine:p.face,other:facing(b,side(a,p.face))}:{gap:q.gap,mine:facing(a,side(b,q.face)),other:q.face}
}
function facing(r,{nx,nz}){
 let best=0,score=Infinity
 for(let k=0;k<4;k++){const q=side(r,k),f=q.nx*nx+q.nz*nz;if(f<score){score=f;best=k}}
 return best
}
// Side of a rectangle which looks at a point, with its remaining gap.
function sideTowards(r,x,z){
 let face=0,gap=-Infinity
 for(let k=0;k<4;k++){
  const q=side(r,k),f=(x-r.x)*q.nx+(z-r.z)*q.nz-q.reach
  if(f>gap){gap=f;face=k}
 }
 return {face,gap}
}
export function inside(r,x,z,margin=0){
 const a=x-r.x,b=z-r.z
 return abs(a*r.nx+b*r.nz)<=r.d/2+margin&&abs(a*r.nz-b*r.nx)<=r.w/2+margin
}
export function distanceTo(r,x,z){
 const a=x-r.x,b=z-r.z
 return hypot(max(0,abs(a*r.nx+b*r.nz)-r.d/2),max(0,abs(a*r.nz-b*r.nx)-r.w/2))
}

// ------------------------------------------------------- fit the footprint
function bearing(p){
 // Every edge votes for its direction modulo 90 degrees, weighted by length.
 let s=0,c=0
 p.forEach(([x,z],i)=>{
  const [u,v]=p[(i+1)%p.length],l=hypot(u-x,v-z),a=4*atan2(v-z,u-x)
  s+=l*l*sin(a);c+=l*l*cos(a)
 })
 return atan2(s,c)/4
}
const area=p=>abs(p.reduce((a,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-u*z},0))/2
// Largest axis-aligned block of free cells (histogram method).
function largest(mask,nu,nv){
 const heights=new Int32Array(nu+1),stack=new Int32Array(nu+1)
 let best=null,most=0
 for(let j=0;j<nv;j++){
  for(let i=0;i<nu;i++)heights[i]=mask[j*nu+i]?heights[i]+1:0
  let top=0
  for(let i=0;i<=nu;i++){
   const h=i<nu?heights[i]:0
   while(top&&heights[stack[top-1]]>=h){
    const tall=heights[stack[--top]],from=top?stack[top-1]+1:0
    if(tall*(i-from)>most){most=tall*(i-from);best={i:from,j:j-tall+1,nu:i-from,nv:tall}}
   }
   stack[top++]=i
  }
 }
 return best
}
function fit(p){
 const angle=bearing(p),c=cos(angle),s=sin(angle)
 const local=p.map(([x,z])=>[x*c+z*s,z*c-x*s])
 const us=local.map(q=>q[0]),vs=local.map(q=>q[1])
 const rect=(l,t,r,b)=>{
  const u=(l+r)/2,v=(t+b)/2
  return {x:u*c-v*s,z:u*s+v*c,w:r-l,d:b-t,nx:-s,nz:c}
 }
 const total=area(p),L=min(...us),R=max(...us),T=min(...vs),B=max(...vs)
 if(p.length===4&&total>.94*(R-L)*(B-T)){
  // A slightly skewed quadrilateral: average each pair of corners.
  const a=us.slice().sort((m,n)=>m-n),b=vs.slice().sort((m,n)=>m-n)
  return [rect((a[0]+a[1])/2,(b[0]+b[1])/2,(a[2]+a[3])/2,(b[2]+b[3])/2)]
 }
 const step=max(.28,max(R-L,B-T)/110),nu=max(1,floor((R-L)/step)),nv=max(1,floor((B-T)/step))
 const mask=new Uint8Array(nu*nv)
 for(let j=0;j<nv;j++){
  const v=T+(j+.5)*step,cut=[]
  for(let i=0,k=local.length-1;i<local.length;k=i++){
   const [a,b]=local[i],[e,f]=local[k]
   if((b>v)!==(f>v))cut.push(a+(e-a)*(v-b)/(f-b))
  }
  cut.sort((a,b)=>a-b)
  for(let k=0;k+1<cut.length;k+=2)mask.fill(1,j*nu+max(0,ceil((cut[k]-L)/step-.5)),j*nu+min(nu,floor((cut[k+1]-L)/step+.5)))
 }
 const list=[]
 for(let n=0;n<4;n++){
  const q=largest(mask,nu,nv)
  if(!q)break
  const w=q.nu*step,d=q.nv*step
  if(n&&(min(w,d)<4.6||w*d<27))break
  list.push(rect(L+q.i*step,T+q.j*step,L+(q.i+q.nu)*step,T+(q.j+q.nv)*step))
  // Leave an alley between the wings of a compound.
  const m=ceil(1.1/step)
  for(let j=max(0,q.j-m);j<min(nv,q.j+q.nv+m);j++)mask.fill(0,j*nu+max(0,q.i-m),j*nu+min(nu,q.i+q.nu+m))
 }
 return list
}
// Long blocks turn into a row of separate houses, very deep ones into two rows.
function divide(r){
 const cut=(length,target,limit)=>length>limit?max(2,round(length/target)):1
 let long=max(r.w,r.d),short=min(r.w,r.d)
 const nLong=cut(long,10.2,14.6),nShort=cut(short,10.6,15.5)
 if(nLong*nShort===1)return [r]
 const gap=1.15,out=[],wide=r.w>=r.d,nu=wide?nLong:nShort,nv=wide?nShort:nLong
 const w=(r.w-gap*(nu-1))/nu,d=(r.d-gap*(nv-1))/nv
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
  const a=(i-(nu-1)/2)*(w+gap),b=(j-(nv-1)/2)*(d+gap)
  out.push({...r,x:r.x+r.nz*a+r.nx*b,z:r.z-r.nx*a+r.nz*b,w,d})
 }
 return out
}

// ------------------------------------------------------------ whole village
function index(list){
 const cells=new Map()
 const each=(r,margin,fn)=>{
  const h=hypot(r.w,r.d)/2+margin
  for(let i=cellOf(r.x-h);i<=cellOf(r.x+h);i++)for(let j=cellOf(r.z-h);j<=cellOf(r.z+h);j++)fn(keyOf(i,j))
 }
 for(const r of list)each(r,0,k=>{if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r)})
 return {
  // Neighbours whose outer circles come within the margin.
  near(r,margin){
   const found=[],turn=++visit,own=hypot(r.w,r.d)/2+margin
   r.mark=turn
   each(r,margin,k=>{
    const list=cells.get(k)
    if(list)for(const q of list)if(q.mark!==turn){q.mark=turn;if(hypot(q.x-r.x,q.z-r.z)<own+hypot(q.w,q.d)/2)found.push(q)}
   })
   return found
  },
  at(x,z,margin=0){
   const found=[],turn=++visit
   for(let i=cellOf(x-margin);i<=cellOf(x+margin);i++)for(let j=cellOf(z-margin);j<=cellOf(z+margin);j++){
    const list=cells.get(keyOf(i,j))
    if(list)for(const q of list)if(q.mark!==turn){q.mark=turn;found.push(q)}
   }
   return found
  }
 }
}
const verge=s=>s.wet?.7:s.half>=3.3?1.5:s.half>=1.5?1.15:.75
function clearRoads(r){
 const h=hypot(r.w,r.d)/2+5
 around(r.x,r.z,h,s=>{
  const need=s.half+verge(s)
  if(project(s,r.x,r.z).d>h-5+need)return
  // Walk along the segment: bends and corners need more than one sample.
  const a=project(s,r.x,r.z).t,n=max(1,ceil(min(s.length,2*h)/1.5))
  let worst=null
  for(let i=-n;i<=n;i++){
   const t=a+i*h/n
   if(t<0||t>s.length)continue
   const p=sideTowards(r,s.x+s.dx*t,s.z+s.dz*t)
   if(p.gap<need&&(!worst||p.gap<worst.gap))worst=p
  }
  if(worst)inset(r,worst.face,need-worst.gap,4.4)
 })
}
// Distance from the walls to the closest carriageway or stream bank.
function crosses(r,s){
 // Clip the segment against the rectangle in its own frame.
 const ax=s.x-r.x,az=s.z-r.z,bx=s.u-r.x,bz=s.v-r.z
 let t0=0,t1=1
 for(const [nx,nz,h] of [[r.nx,r.nz,r.d/2],[r.nz,-r.nx,r.w/2]]){
  const a=ax*nx+az*nz,b=bx*nx+bz*nz,d=b-a
  if(abs(d)<1e-9){if(abs(a)>h)return false;continue}
  const p=(-h-a)/d,q=(h-a)/d
  t0=max(t0,min(p,q));t1=min(t1,max(p,q))
  if(t0>t1)return false
 }
 return true
}
function roadGap(r,wet=false){
 let least=99
 const p=corners(r)
 around(r.x,r.z,hypot(r.w,r.d)/2+8,s=>{
  if(s.wet!==wet)return
  let d=0
  if(!crosses(r,s)){
   d=min(distanceTo(r,s.x,s.z),distanceTo(r,s.u,s.v))
   for(const [x,z] of p)d=min(d,project(s,x,z).d)
  }
  least=min(least,d-s.half)
 })
 return {gap:least}
}
// A few plots are squeezed between two lanes. Slide those houses onto free
// ground nearby. Drop only a spare wing which still has nowhere to stand.
function settle(list){
 const near=index(list),fixed=index(built),wings=new Map()
 for(const r of list)wings.set(r.id,(wings.get(r.id)||0)+1)
 for(let i=list.length-1;i>=0;i--){
  const r=list[i],a=roadGap(r),b=roadGap(r,true)
  const others=[...near.near(r,a.gap<0?13:8),...fixed.near(r,a.gap<0?13:8)].filter(o=>!o.gone)
  const crowded=others.some(o=>clearance(r,o).gap<.35)
  if(a.gap>=.7&&b.gap>=.3&&!crowded)continue
  const start={x:r.x,z:r.z,w:r.w,d:r.d}
  let best=null
  search:for(const scale of [1,.86,.74])for(let reach=0;reach<=(a.gap<0?9:4.5);reach+=.5)for(let k=0;k<(reach?16:1);k++){
   const angle=k*PI/8
   Object.assign(r,{x:start.x+reach*sin(angle),z:start.z+reach*cos(angle),w:max(3.4,start.w*scale),d:max(3.4,start.d*scale)})
   if(others.some(o=>clearance(r,o).gap<.6))continue
   if(roadGap(r).gap<.75||roadGap(r,true).gap<.3)continue
   best={x:r.x,z:r.z,w:r.w,d:r.d};break search
  }
  Object.assign(r,best||start)
  if(best)continue
  if(wings.get(r.id)>1||a.gap<0||[...fixed.near(r,1)].some(o=>clearance(r,o).gap<-.3)){
   wings.set(r.id,wings.get(r.id)-1);r.gone=true;list.splice(i,1)
  }
 }
}
// Half the carriageway at distance s along the main road, and how far from its
// middle a thing stands that is `mundur` metres from the edge. Two buses that
// pass each other need 3.6 m on either side of the middle, so the part that
// sticks out `reach` metres towards the road stays behind that line. By default
// that is half a wall and the .3 m by which every obstacle is widened.
export const halfAt=s=>roadWidth/2
export const fromMiddle=(s,mundur,reach=.55)=>max(3.6+reach,halfAt(s)+mundur)
let mainSamples
function mainRoad(x,z){
 let best=null
 for(const q of mainSamples??=approachRoute(()=>0).samples){
  const t=max(0,min(q.end-q.start,(x-q.x)*q.dx+(z-q.z)*q.dz)),X=q.x+q.dx*t,Z=q.z+q.dz*t,gap=hypot(x-X,z-Z)-halfAt(q.start+t)
  if(!best||gap<best.gap)best={x:X,z:Z,gap}
 }
 return best
}
function frontage(r,neighbours,plots){
 const wanted=gaya[r.id],street=wanted&&mainRoad(r.x,r.z)
 let best=0,score=Infinity
 for(let k=0;k<4;k++){
  const q=side(r,k),x=r.x+q.nx*q.reach,z=r.z+q.nz*q.reach
  // Landmarks look at the main road, also when a side lane passes closer.
  const road=wanted?.arah?{x:x+9*wanted.arah[0],z:z+9*wanted.arah[1],gap:9}:street?.gap<26?mainRoad(x,z):nearestRoad(x+q.nx*.6,z+q.nz*.6,46)
  let value=60
  if(road){
   const dx=road.x-x,dz=road.z-z,l=hypot(dx,dz)||1
   value=max(0,road.gap)+11*(1-(dx*q.nx+dz*q.nz)/l)
  }
  if(q.span<5)value+=3
  // A door must not open onto a neighbour's wall, and the way from the front
  // step to the street should not lead through another house.
  const sx=x+q.nx*.95,sz=z+q.nz*.95
  for(const f of [.8,2,3.2])if(neighbours.some(o=>inside(o,x+q.nx*f,z+q.nz*f,.3)))value+=9
  if(road){
   const l=hypot(road.x-sx,road.z-sz),n=ceil(l/.9)
   for(let i=1;i<n;i++){
    const a=sx+(road.x-sx)*i/n,b=sz+(road.z-sz)*i/n
    if(plots.at(a,b,.4).some(o=>o!==r&&inside(o,a,b,.36))){value+=24;break}
   }
  }
  if(value<score-1e-6){score=value;best=k}
 }
 const q=side(r,best)
 if(best%2)[r.w,r.d]=[r.d,r.w]
 r.nx=q.nx;r.nz=q.nz
}
// Houses placed by hand along the pilgrim route. Their plots join the plan, so
// generated houses, trees and terraces respect them.
const compounds=new Map([[1396579614,1],[1396579615,0],[1396579616,0],[1396579723,1],[1396579727,0]])
function handmade(){
 const flat=()=>0,alley=eastStreet(flat),trail=journey(flat),list=[]
 const add=(kind,x,z,turn,w,d,extra={})=>list.push({kind,x,z,turn,w,d,nx:sin(turn),nz:cos(turn),...extra})
 function beside(street,s,offset){
  const p=street.at(s,offset),a=street.at(s-1),b=street.at(s+1)
  return [p.x,p.z,atan2(b.x-a.x,b.z-a.z)+Math.sign(offset)*PI/2]
 }
 for(const [s,face,w,d,color] of [[101.68,1,8,7,0xfff6df],[112.68,1,7,8,0xb9d7cd],[126.68,-1,8,7,0xe6cdac],[155.68,1,7,6,0xdedac7]])
  add('rumah',...beside(alley,s,face*(d/2+3.75)),w,d,{color,balcony:s===112.68})
 // Two-storey houses. The model is centred on the living room, the veranda
 // reaches 5 m to the front.
 const storey=(x,z,turn)=>add('susun',x+.9*sin(turn),z+.9*cos(turn),turn,7.4,8.4)
 // None at 99 m: that would stand inside the toilet building, OSM 1396579728.
 for(const [d,s] of [[78,-1],[87,-1],[355,-1],[609,-1],[618,-1]]){
  const [x,z,turn]=beside(trail,d,s*8.46)
  storey(x,z,turn)
 }
 // Souvenir stalls. Counter to the front, storage 3.5 m behind it.
 for(const [start,gap,s,off,first] of [[62,4.57,1,5.72,0],[568,4.6,-1,5.54,1]])for(let j=0;j<3;j++){
  const [x,z,turn]=beside(trail,start+j*gap,s*off)
  add('lapak',x-sin(turn),z-cos(turn),turn,4.4,5.1,{look:j+first})
 }
 for(let j=0;j<3;j++)storey(-14+j*.6,-81.1+j*8.45,-1.65)
 for(const [id,p] of buildings){
  if(!compounds.has(id)||p.length!==4)continue
  const i=compounds.get(id),[a,b]=p[i],[u,v]=p[(i+1)%4],[r,s]=p[(i+2)%4]
  add('pondok',p.reduce((n,q)=>n+q[0],0)/4,p.reduce((n,q)=>n+q[1],0)/4,atan2(-(v-b),u-a)+PI,hypot(u-a,v-b),hypot(u-r,v-s),{id,color:id===1396579616?0xc8e2ba:0xf1e5ca,balcony:id%2===0})
 }
 add('seberang',190.2,-115.6,-1.742,7.8,6)
 return list
}
// Which model stands on a plot: S1 porch, S2 two storeys, S3 car port, S4 shop
// with roller doors, all plastered. K0 plaster and folding doors, K1 tiled
// terrace, K2 and K5 concrete block, K3 cement render, K4 bare brick, K6 teak.
// Estimated: only about 9 of the 519 survey notes mention timber, so the main
// road gets none. Neighbours never share a model.
const mix={
 utama:{S1:22,S2:13,S3:8,S4:15,K0:9,K1:13,K2:6,K3:6,K4:5,K5:3},
 kampung:{S1:19,S2:7,S3:7,S4:4,K0:11,K1:18,K2:8,K3:9,K4:8,K5:5,K6:4}
}
const roadside=20
function dress(list,near){
 const {approach,back,trail}=itinerary(()=>0)
 for(const route of [approach,back,trail])if(route)for(const q of route.samples)for(let t=0;t<q.end-q.start;t+=4){
  const x=q.x+q.dx*t,z=q.z+q.dz*t
  for(const r of near.at(x,z,roadside))if(!r.main&&distanceTo(r,x,z)<roadside)r.main=true
 }
 // Landmarks keep the look the notes give them.
 const looks=['model','warna','aksen','atap','warnaAtap','dinding','tingkat','kanopi','pintu','tiang']
 for(const r of list){
  const g=gaya[r.id]||petak.find(p=>p.id===r.id)
  if(g?.nama)r.landmark=g.nama
  if(g)for(const k of looks)if(g[k]!==undefined)r[k]=Array.isArray(g[k])?g[k][r.part]:g[k]
  // Two storeys along the main road only on evidence.
  r.tingkat??=duaLantai.has(r.id)?2:r.main?1:undefined
 }
 for(const r of list){
  if(r.model)continue
  const small=min(r.w,r.d)<=5.2,weights=Object.entries(mix[r.main?'utama':'kampung']).filter(([m])=>(r.tingkat!==2||m[0]==='S')&&(small?m[0]==='K'||m==='S4':m!=='S3'||r.w>=8.3))
  const taken=new Set(near.near(r,r.main?12:5).map(o=>o.model)),free=weights.filter(([m])=>!taken.has(m)),pool=free.length?free:weights
  let u=(r.seed>>>5)%1009/1009*pool.reduce((a,[,n])=>a+n,0)
  r.model=(pool.find(([,n])=>(u-=n)<0)||pool[0])[0]
 }
}
function plan(){
 const list=[]
 for(const [id,p] of [...buildings,...tambahan]){
  if(reserved.has(id)||compounds.has(id)||p.length<3)continue
  let part=0
  const whole=gaya[id]?.utuh
  for(const block of fit(p))for(const r of whole?[block]:divide(block)){
   if(min(r.w,r.d)<(whole?7:2.6))continue
   list.push({...r,id,part:part++})
  }
 }
 const road=approachRoute(()=>0)
 for(const {id,s,sisi,mundur,x,z,w,d,nx,nz} of petak){
  if(nz!==undefined){list.push({id,part:0,x,z,w,d,nx,nz});continue}
  const p=road.at(s,sisi*(fromMiddle(s,mundur)+d/2)),q=road.at(s),l=hypot(q.x-p.x,q.z-p.z)
  list.push({id,part:0,x:p.x,z:p.z,w,d,nx:(q.x-p.x)/l,nz:(q.z-p.z)/l})
 }
 const fixed=index(built)
 for(let pass=0;pass<3;pass++){
  const near=index(list)
  for(const r of list){
   for(const o of fixed.near(r,1.2)){
    const c=clearance(r,o)
    if(c.gap<1.02&&c.gap>-3)inset(r,c.mine,1.02-c.gap)
   }
   for(const o of near.near(r,1.2)){
    const c=clearance(r,o),need=1.02-c.gap
    if(need<=.01)continue
    const mine=inset(r,c.mine,need/2)
    inset(o,c.other,need-mine)
   }
   clearRoads(r)
  }
 }
 settle(list)
 const near=index([...list,...built])
 for(const r of list)frontage(r,near.near(r,3.6),near)
 for(const r of list){
  r.q=corners(r)
  r.seed=hash(r.id+r.part*7919)
  // Front step: where the path starts and residents come and go.
  r.step={x:r.x+r.nx*(r.d/2+.95),z:r.z+r.nz*(r.d/2+.95)}
 }
 dress(list,near)
 return list
}
export const built=handmade()
export const lots=plan()
export const lotIndex=index(lots)
// Ground taken by the walls, signs and stalls of tengara.js, so that no tree
// grows through them. A long fence counts in pieces, because the road bends.
export const pieces=pernak.filter(o=>o.s).flatMap(o=>{
 const [a,b]=o.s.length?o.s:[o.s,o.s],n=ceil((b-a)/2)||1,road=approachRoute(()=>0),d=o.d??.5
 return Array.from({length:n},(_,i)=>{
  const s=a+(i+.5)*(b-a)/n,p=road.at(s,o.sisi*(fromMiddle(s,o.mundur)+(o.d??0)/2)),q=road.at(s),l=hypot(q.x-p.x,q.z-p.z)
  return {id:0,part:0,x:p.x,z:p.z,w:o.w??2,d,nx:(q.x-p.x)/l,nz:(q.z-p.z)/l}
 })
}).concat(lots.filter(r=>r.landmark).map(r=>{
 // The front of a landmark stays in view from the road.
 const gap=max(1,min(14,mainRoad(r.x+r.nx*r.d/2,r.z+r.nz*r.d/2).gap))
 return {id:0,part:0,x:r.x+r.nx*(r.d+gap)/2,z:r.z+r.nz*(r.d+gap)/2,w:r.w+8,d:gap,nx:r.nx,nz:r.nz}
}))
export {index}
// Outlines for the minimap and the address picker: what really stands there.
export const roofs=[...lots.map(r=>[r.id,r.q]),...built.map(r=>[r.id||0,corners(r)]),...buildings.filter(([id])=>reserved.has(id))]
