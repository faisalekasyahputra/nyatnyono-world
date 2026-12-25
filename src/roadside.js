import data from './map.json'
import {approachRoute} from './lintasan.js'
import {ruas,widths,widthAt,clearanceAt,built} from './lebar.js'

// Widths differ along the main road, see lebar.js. This is only the widest
// stretch past the gate, for things placed by hand beside it.
export const roadWidth=5
// Class averages. A measured street has its own width in strips.
export {widths,ruas}
// Half the main road's width at a distance along approachRoute().
export const mainHalf=s=>widthAt(s)/2
// Every street as short segments with the width it really has. Local lanes
// share a spatial index for the terrain and nearby facades.
export const strips=[]
const grid=new Map()
function cells(l,r,t,b,fn){
 for(let i=Math.floor(l/32);i<=Math.floor(r/32);i++)for(let j=Math.floor(t/32);j<=Math.floor(b/32);j++)fn(i*10000+j)
}
for(const [id,type,points,width,chain] of ruas){
 if(!width)continue
 const half=width/2
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z)
  if(!len)continue
  const a=chain?.[i-1],b=chain?.[i]
  const strip={id,type,main:!!chain,s:chain&&Math.min(a,b),a,b,x,z,u,v,dx:(u-x)/len,dz:(v-z)/len,start:0,end:len,length:len,half}
  strips.push(strip)
  cells(Math.min(x,u)-half-1,Math.max(x,u)+half+1,Math.min(z,v)-half-1,Math.max(z,v)+half+1,k=>{
   if(!grid.has(k))grid.set(k,[])
   grid.get(k).push(strip)
  })
 }
}
// Measured horizontally, in the same metres as the OSM projection. Leave room
// for the roof overhang and for trucks which pass each other on the shoulder.
const finish=approachRoute(()=>0).distances[2]
const road=strips.filter(s=>s.main&&s.s<finish).map(s=>{
 const clearance=clearanceAt(s.half*2)
 return {...s,clearance,left:Math.min(s.x,s.u)-clearance,right:Math.max(s.x,s.u)+clearance,
  top:Math.min(s.z,s.v)-clearance,bottom:Math.max(s.z,s.v)+clearance}
})
export function localRoads(l,r,t,b){
 const lines=new Set()
 cells(l,r,t,b,k=>{for(const s of grid.get(k)||[])lines.add(s)})
 return lines
}
function area(p){
 return Math.abs(p.reduce((a,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-u*z},0))/2
}

// Find a separating line between a footprint and the finite road segment.
// Include end points so the setback does not continue straight through bends.
function setback(p,s,clearance){
 let best=-Infinity,nx,nz,edge
 function axis(x,z){
  const size=Math.hypot(x,z)
  if(size<1e-6)return
  x/=size;z/=size
  const line=Math.max(s.x*x+s.z*z,s.u*x+s.v*z)
  let gap=Infinity
  for(const [a,b] of p)gap=Math.min(gap,a*x+b*z-line)
  if(gap>best){best=gap;nx=x;nz=z;edge=line+clearance}
 }
 axis(s.dz,-s.dx);axis(-s.dz,s.dx)
 for(let i=0;i<p.length;i++){
  if(best>=clearance-1e-6)return p
  const [x,z]=p[i],[a,b]=p[(i+1)%p.length]
  axis(z-b,a-x);axis(b-z,x-a)
  axis(x-s.x,z-s.z);axis(x-s.u,z-s.v)
 }
 if(best>=clearance-1e-6)return p
 const distance=([x,z])=>x*nx+z*nz-edge
 // Keep the opposite facade fixed. Move both street-side corners together
 // for rectangular houses, retaining the tiled hip roof and wall bearings.
 if(p.length===4){
  let chosen,least=1
  for(let i=0;i<4;i++){
   const j=(i+1)%4,a=(i+3)%4,b=(i+2)%4
   const fa=distance(p[a]),fb=distance(p[b])
   if(fa<=0||fb<=0)continue
   const move=(front,back)=>front<0?-front/(back-front):0
   const k=Math.max(move(distance(p[i]),fa),move(distance(p[j]),fb))
   if(k>=least)continue
   const lerp=(u,v)=>p[u].map((n,t)=>n+(p[v][t]-n)*k)
   chosen=p.slice();chosen[i]=lerp(i,a);chosen[j]=lerp(j,b);least=k
  }
  if(chosen)return chosen
 }
 const result=[]
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],d=distance(a),e=distance(b)
  if(d>=0)result.push(a)
  if(d*e<0)result.push(a.map((v,j)=>v+(b[j]-v)*d/(d-e)))
 }
 return result
}

function adjust([id,p]){
 const x=p.map(q=>q[0]),z=p.map(q=>q[1])
 const l=Math.min(...x),r=Math.max(...x),t=Math.min(...z),b=Math.max(...z)
 for(const s of road){
  if(r<s.left||l>s.right||b<s.top||t>s.bottom)continue
  p=setback(p,s,s.clearance)
  if(p.length<3)break
 }
 if(p.length>=3&&id!==1411615081){
  const original=area(p)
  for(const s of localRoads(l,r,t,b)){
   // Where a full setback would remove most of a small building, only
   // open a pedestrian corridor rather than erasing the house.
   for(const margin of [s.half+.25,1.05,.62]){
    const trimmed=setback(p,s,margin)
    if(trimmed===p)break
    if(trimmed.length>=3&&area(trimmed)>Math.max(6,.63*original)){p=trimmed;break}
   }
  }
 }
 return [id,p]
}
// Only the display model is adjusted. Source coordinates and registered homes stay intact.
export const buildings=data.buildings.map(adjust).filter(([,p])=>p.length>=3)

// Like nearestRoad() of the site plan, but with the measured width of the road
// and the pavements and drains beside it. gap is negative on the carriageway.
export function nearestStreet(x,z,range=40){
 let best=null
 const reach=range+2 // a pavement or drain adds up to 2 m
 for(const s of localRoads(x-reach,x+reach,z-reach,z+reach)){
  const t=Math.min(s.length,Math.max(0,(x-s.x)*s.dx+(z-s.z)*s.dz)),u=s.x+s.dx*t,v=s.z+s.dz*t,d=Math.hypot(x-u,z-v)
  let gap=d-s.half
  if(s.main&&gap>0){
   const up=s.b>s.a?1:-1,side=((z-v)*s.dx-(x-u)*s.dz)*up>0?1:-1
   gap=Math.max(.01,gap-built(s.a+(s.b-s.a)*t/s.length,side))
  }
  if(gap>=range)continue
  if(!best||gap<best.gap)best={x:u,z:v,t,d,gap,s}
 }
 return best
}
// Whether something solid of this radius would stand where two buses pass each
// other on the main road.
export function crowds(x,z,radius=0){
 for(const s of localRoads(x-4,x+4,z-4,z+4)){
  if(!s.main)continue
  const t=Math.min(s.length,Math.max(0,(x-s.x)*s.dx+(z-s.z)*s.dz))
  if(Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)<clearanceAt(s.half*2)+radius)return true
 }
 return false
}
export function coversRoad(x,z,radius){
 for(const s of localRoads(x-radius,x+radius,z-radius,z+radius)){
  const limit=radius+s.half
  const t=Math.min(s.end-s.start,Math.max(0,(x-s.x)*s.dx+(z-s.z)*s.dz))
  if(Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)<limit)return true
 }
 return false
}
