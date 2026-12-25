import data from './map.json'
import doors from './doors.json'
import {gatePoint,itinerary,terminalPoint} from './lintasan.js'
import {covered} from '../registry.mjs'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const inside=([x,z])=>covered(data.lat-z/data.sz,data.lon+x/data.sx)
// Cost per metre. The verified corridor costs 1, keeping both directions on
// Hasan Munadi even where a sequence of smaller streets is slightly shorter.
const roads={tertiary:1.2,unclassified:1.25,residential:1.32,living_street:1.42,service:1.36}
let network

function graph(){
 const nodes=new Map(),edges=[]
 function vertex([x,z]){
 const key=x+','+z
 if(!nodes.has(key))nodes.set(key,{x,z,id:nodes.size,links:[]})
 return nodes.get(key)
 }
 function connect(p,q,drive,weight){
 if(!inside(p)||!inside(q))return
 const a=vertex(p),b=vertex(q)
 if(a===b)return
 const old=a.links.find(e=>e.a===b||e.b===b)
 if(old){old.weight=Math.min(old.weight,weight);old.drive||=drive;return}
 const edge={a,b,drive,weight,length:distance(a,b)}
 a.links.push(edge);b.links.push(edge);edges.push(edge)
 }
 // Reuse the corrected Hasan Munadi corridor and the modelled pilgrim entrances.
 // The east alley is still usable as a local street, not a shortcut across fields.
 const plan=itinerary(()=>0)
 const points=(path,until=Infinity)=>path.samples.filter(p=>p.start<=until).map(p=>[p.x,p.z])
 const back=points(plan.back),trail=points(plan.trail,plan.trail.marks[1])
 const stairs=trail.findIndex(([x,z])=>x===-131&&z===-32.35)
 const spring=back.findIndex(([x,z])=>x===-211.5&&z===-159.5)
 if(stairs<1||spring<1)throw Error('Akses tangga atau sendang tidak ditemukan')
 const aisle=back.at(-1)
 function chain(points,drive,weight=1){
 for(let i=1;i<points.length;i++)connect(points[i-1],points[i],drive,weight)
 }
 chain(plan.approach.points.slice(1,-1),true)
 chain(plan.approach.points.slice(-2),false)
 chain(trail.slice(1,stairs+1),true)
 chain(trail.slice(stairs),false)
 chain(back.slice(spring),true)
 chain(back.slice(0,spring+1),false)
 connect(aisle,terminalPoint,false,1)
 for(const [id,type,raw] of data.ways){
 const drive=Object.hasOwn(roads,type)
 if(!drive&&type!=='path'&&type!=='footway')continue
 // Split long OSM edges at modelled access points so a mid-block turn needn't backtrack.
 let path=raw
 if(id===623697088)path=[raw[0],aisle,...raw.slice(1)]
 if(id===1167760084)path=[raw[0],gatePoint,raw[1]]
 if(id===746832773){
 const [x,z]=trail[stairs-1]
 const i=raw.findIndex(([a,b])=>x===a&&z===b)+1
 if(i)path=[...raw.slice(0,i),trail[stairs],...raw.slice(i)]
 }
 chain(path,drive,roads[type]||1.12)
 }
 // Clipping the map leaves isolated road fragments. Snap to the connected village.
 const hub=vertex([187.1,-134.5])
 for(const mode of ['walk','drive']){
 const queue=[hub]
 hub[mode]=true
 for(const n of queue)for(const edge of n.links){
 if(mode==='drive'&&!edge.drive)continue
 const next=edge.a===n?edge.b:edge.a
 if(!next[mode]){next[mode]=true;queue.push(next)}
 }
 }
 for(const e of edges)e.drive&&=!!e.a.drive
 return indexed({size:nodes.size,edges:edges.filter(e=>e.a.walk)})
}
// Edges by the square they cross, so the nearest one is found without visiting them all.
const square=64
function indexed(network){
 const squares=network.squares=new Map()
 network.edges.forEach((edge,order)=>{
 const {a,b}=edge;edge.order=order
 for(let i=Math.floor(Math.min(a.x,b.x)/square);i<=Math.max(a.x,b.x)/square;i++)
 for(let j=Math.floor(Math.min(a.z,b.z)/square);j<=Math.max(a.z,b.z)/square;j++){
 const key=i*4096+j
 if(!squares.has(key))squares.set(key,[])
 squares.get(key).push(edge)
 }
 })
 return network
}

export function footAccess(p){
 network??=graph()
 const {x,z}=snap(p,false)
 return {x,z}
}
// Whether a place is on the way from a front door to the street. Those stay open.
let doorways
const step=(x,z)=>Math.floor(x*2)*100003+Math.floor(z*2)
export function doorway(x,z){
 if(!doorways){
  doorways=new Set()
  for(const [,x,z] of doors){
   const q=footAccess({x,z}),n=Math.ceil(distance(q,{x,z})*4)||1
   for(let i=0;i<=n;i++)for(const a of [-.75,0,.75])for(const b of [-.75,0,.75])doorways.add(step(x+(q.x-x)*i/n+a,z+(q.z-z)*i/n+b))
  }
 }
 return doorways.has(step(x,z))
}
function snap(p,drive){
 let best=Infinity,result
 const near=edges=>{
 for(const edge of edges){
 if(drive&&!edge.drive)continue
 const {a,b,length}=edge,dx=b.x-a.x,dz=b.z-a.z
 const t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/(length*length)))
 const x=a.x+t*dx,z=a.z+t*dz,d=(x-p.x)**2+(z-p.z)**2
 // Streets often meet at the nearest point. The first of them wins, as listed.
 if(d<best||d===best&&edge.order<result.edge.order){best=d;result={x,z,edge}}
 }
 }
 // Squares in widening rings, until nothing further out can be nearer.
 const i=Math.floor(p.x/square),j=Math.floor(p.z/square)
 for(let ring=0;ring<16;ring++){
 if(((ring-1)*square)**2>best&&ring)return result
 for(let u=-ring;u<=ring;u++)for(let v=-ring;v<=ring;v+=Math.abs(u)===ring||!ring?1:2*ring)
 near(network.squares.get((i+u)*4096+j+v)||[])
 }
 near(network.edges)
 return result
}

// Search backwards. The last footpath may connect a site to the road, but once
// on the vehicle network a driving route can never cut across another footpath.
function path(start,end,drive){
 if(start.edge===end.edge)return []
 const costs=new Float64Array(network.size).fill(Infinity),next=new Array(network.size)
 const open=[]
 function visit(n,cost,via){
 if(cost>=costs[n.id])return
 costs[n.id]=cost;next[n.id]=via
 const score=cost+distance(n,start)
 let lo=0,hi=open.length
 while(lo<hi){
 const mid=(lo+hi)>>1
 if(open[mid].score>score)lo=mid+1;else hi=mid
 }
 open.splice(lo,0,{n,cost,score})
 }
 const cost=(edge,length)=>length*edge.weight*(drive&&!edge.drive?3:1)
 for(const n of [end.edge.a,end.edge.b])visit(n,cost(end.edge,distance(n,end)),null)
 let first,best=Infinity
 while(open.length){
 const {n,cost:g,score}=open.pop()
 if(score>=best)break
 if(g>costs[n.id])continue
 if(n===start.edge.a||n===start.edge.b){
 const total=g+cost(start.edge,distance(start,n))
 if(total<best){best=total;first=n}
 }
 for(const edge of n.links){
 if(drive&&n.drive&&!edge.drive)continue
 visit(edge.a===n?edge.b:edge.a,g+cost(edge,edge.length),n)
 }
 }
 const result=[]
 for(let n=first;n;n=next[n.id])result.push(n)
 return result
}

// Local metres. lastWalk on a point marks the incoming segment as pedestrian-only.
export function route(from,to,{drive=false}={}){
 if(![from?.x,from?.z,to?.x,to?.z].every(Number.isFinite))return []
 const direct=distance(from,to)
 if(!direct)return [{x:from.x,z:from.z}]
 network??=graph()
 const start=snap(from,drive),end=snap(to,false)
 if(direct<Math.max(3,distance(start,from)+distance(end,to))){
 const last={x:to.x,z:to.z}
 if(drive&&(!end.edge.drive||distance(end,to)>5))last.lastWalk=true
 return [{x:from.x,z:from.z},last]
 }
 const points=[]
 function add(p,walk=false){
 if(points.length&&distance(points.at(-1),p)<.01)return
 const point={x:p.x,z:p.z}
 if(drive&&walk)point.lastWalk=true
 points.push(point)
 }
 add(from);add(start)
 for(const n of path(start,end,drive))add(n,!n.drive)
 add(end,!end.edge.drive)
 add(to,!end.edge.drive||distance(end,to)>5)
 // Keep exact caller coordinates even when a projection differs only by roundoff.
 Object.assign(points.at(-1),{x:to.x,z:to.z})
 return points
}
