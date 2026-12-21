import {T,animate} from './kit.js'
import {widths} from './roadside.js'
import {trace} from './lintasan.js'
import {bikeSize} from './contact.mjs'
import data from './map.json'

// Directed road segments share the map's junctions. Waterways, steps and
// footpaths never enter the graph. Sample spawn points in 96 m grid cells.
function streets(){
 const graph=new Map(),grid=new Map()
 const cell=(x,z)=>Math.floor(x/96)*10000+Math.floor(z/96)
 function add(a,b,w,l){
  const edge={a,b,w,l,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l}
  const key=a.join()
  if(!graph.has(key))graph.set(key,[])
  graph.get(key).push(edge)
  return edge
 }
 for(const [,type,path] of data.ways){
  const w=widths[type]
  if(!(w>=3))continue
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],l=Math.hypot(a[0]-b[0],a[1]-b[1])
   if(l<.01)continue
   const up=add(a,b,w,l),down=add(b,a,w,l)
   const count=Math.ceil(l/21)
   for(let j=0;j<count;j++){
    const u=l*(j+.5)/count,x=a[0]+u*up.dx,z=a[1]+u*up.dz,k=cell(x,z)
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push({x,z,up,down,u})
   }
  }
 }
 function nearby(p){
  const k=cell(p.x,p.z),list=[]
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   for(const s of grid.get(k+10000*i+j)||[]){
    const d=Math.hypot(s.x-p.x,s.z-p.z)
    if(d>26&&d<124)list.push({s,d})
   }
  }
  return list.sort((a,b)=>a.d-b.d)
 }
 function route(s,forward,width){
  const car=width>1,minimum=car?Math.max(4.4,width*2+.76):3
  let edge=forward?s.up:s.down
  const start=forward?s.u:edge.l-s.u,path=[edge.a,edge.b],edges=[edge]
  let length=edge.l-start
  while(length<315&&path.length<100){
   const options=graph.get(edge.b.join())||[]
   let next,best=-.22
   for(const q of options){
    if(q.w<minimum)continue
    const score=edge.dx*q.dx+edge.dz*q.dz
    if(score>best){best=score;next=q}
   }
   if(!next)break
   edge=next;edges.push(edge);path.push(edge.b);length+=edge.l
  }
  if(length<(width===1.66?95:36))return
  const road=trace(path,()=>0)
  // Interpolate the lane offset when a main road narrows at a junction.
  const lane=edges.map(e=>Math.min(1.54,e.w*.25))
  function sample(d){
   const i=road.samples.findIndex(q=>q.end>=d)
   const k=i<0?edges.length-1:i
   const u=T.MathUtils.smoothstep(d,road.nodes[k]-3,road.nodes[k]+3)
   const v=T.MathUtils.smoothstep(d,road.nodes[k+1]-3,road.nodes[k+1]+3)
   const a=T.MathUtils.lerp(lane[k-1]??lane[k],lane[k],u)
   return road.at(d,-T.MathUtils.lerp(a,lane[k+1]??lane[k],v))
  }
  function pose(d){
   const span=car?1.71:.93
   const p=sample(d),a=sample(d-span),b=sample(d+span)
   return {x:(a.x+2*p.x+b.x)/4,z:(a.z+2*p.z+b.z)/4,yaw:Math.atan2(b.x-a.x,b.z-a.z)}
  }
  return {pose,start,end:road.length-(car?2.5:1.2)}
 }
 return {nearby,route}
}

export function villageTraffic(position,world,hit){
 const roads=streets(),fleet=[]
 const kinds=['l300','pcx','cub','rz','vario','lx','drag','kuhl','cafe','a90','cub','vario']
 const sizes={l300:[1.66,4.38],rz:[1.86,4.64],a90:[2.054,4.54],kuhl:[2.054,4.54]}
 for(const [i,kind] of kinds.entries()){
  const [width,length]=bikeSize[kind]||sizes[kind]
  fleet.push({key:'lintas-'+kind+i,kind,width,length,local:true,node:new T.Group(),velocity:0})
 }
 let last=0,next=0,epoch=0
 function spawn(){
  const points=roads.nearby(position)
  if(!points.length)return
  for(const [i,unit] of fleet.entries()){
   if(unit.taken||unit.path)continue
   const car=unit.width>1
   for(let j=0;j<points.length;j++){
    const {s}=points[(j+7*i+epoch*3)%points.length]
    if(car&&s.up.w<Math.max(4.4,unit.width*2+.76)||hit(s.x,s.z))continue
    if(fleet.some(v=>v.path&&!v.taken&&Math.hypot(v.x-s.x,v.z-s.z)<19))continue
    const toward=(position.x-s.x)*s.up.dx+(position.z-s.z)*s.up.dz>0
    const path=roads.route(s,i%3===1?!toward:toward,unit.width)
    if(!path)continue
    const end=path.pose(path.end)
    if(Math.hypot(end.x-position.x,end.z-position.z)<32)continue
    const p=path.pose(path.start)
    if(!world.clearLane(unit,p)||world.brake(unit,p.x,p.z,p.yaw,true))continue
    const pace=Math.min(s.up.w*1.35,6.2+i%4*.58)
    Object.assign(unit,p,{path,s:path.start,pace,velocity:pace*.7,shiftX:0,shiftZ:0,stopped:0})
    world.move(unit,p.x,p.z,p.yaw,0,last)
    break
   }
  }
  epoch++
 }
 // Pull out gently around a stationary obstruction only after checking the
 // whole bypass. Keep braking for the player and oncoming traffic.
 function bypass(unit){
  const {path,s,width,length}=unit
  const span=length+15
  if(path.end-s<span)return
  for(const offset of [-.72,-1.28,-2.31,-2.95]){
   const plan={start:s,span,offset}
   let free=true
   for(let i=.35;i<=span;i+=.35){
    const p=poseAt(unit,s+i,plan)
    if(!world.clearLane(unit,p)||world.brake(unit,p.x,p.z,p.yaw,true)){free=false;break}
   }
   if(free)return plan
  }
 }
 function poseAt(unit,d,plan=unit.pass){
  const p=unit.path.pose(d)
  if(!plan)return p
  const t=d-plan.start,f=T.MathUtils.smoothstep(Math.min(t,plan.span-t),0,5)
  const shift=plan.offset*f
  p.x+=shift*Math.cos(p.yaw);p.z-=shift*Math.sin(p.yaw)
  return p
 }
 function tick(t,camera){
  const dt=T.MathUtils.clamp(t-last,0,.1);last=t
  for(const unit of fleet){
   const {path,body:b}=unit
   if(unit.taken||!path||!b||b.tumble)continue
   if(!b.staffed){unit.taken=true;b.traffic=null;continue}
   const dist=Math.hypot(position.x-b.x,position.z-b.z)
   const stalled=unit.stopped>6
   const screen=stalled&&camera&&b.node.position.clone().project(camera)
   const outOfView=screen&&(screen.z>1||Math.abs(screen.x)>1.35||Math.abs(screen.y)>1.45)
   if(dist>147||stalled&&(dist>68||outOfView&&dist>12||unit.stopped>14&&dist>35)){
    unit.pass=null
    world.retire(unit);unit.path=null;continue
   }
   if(unit.pass&&unit.s>=unit.pass.start+unit.pass.span)unit.pass=null
   if(!unit.pass&&unit.stopped>1.7&&t>=(unit.retry||0)){
    unit.retry=t+1.35;unit.pass=bypass(unit)
   }
   const stop=unit.s>=path.end||(!unit.pass&&world.brake(unit,b.x,b.z,b.yaw))
   const speed=Math.min(unit.pass?2.15:unit.pace,Math.sqrt(Math.max(0,9*(path.end-unit.s))))
   unit.velocity=T.MathUtils.clamp(unit.velocity+dt*(stop?-7.5:2.1),0,speed)
   const count=Math.ceil(unit.velocity*dt/.19)
   for(let i=0;i<count;i++){
    const d=Math.min(path.end,unit.s+unit.velocity*dt/count)
    const q=poseAt(unit,d)
    const ease=Math.max(0,1-dt*.82/count/Math.max(.001,Math.hypot(unit.shiftX,unit.shiftZ)))
    q.x+=unit.shiftX*ease;q.z+=unit.shiftZ*ease
    const turn=q.yaw-b.yaw
    q.yaw=b.yaw+T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-dt*2,dt*2)
    if(hit(q.x,q.z)||unit.pass&&!world.clearLane(unit,q)||world.brake(unit,q.x,q.z,q.yaw,true)){unit.velocity=0;break}
    unit.shiftX*=ease;unit.shiftZ*=ease
    Object.assign(unit,q,{s:d})
   }
   unit.stopped=unit.velocity<.1?unit.stopped+dt:0
   b.steer=T.MathUtils.damp(b.steer,T.MathUtils.clamp((unit.yaw-b.yaw)*3,-.38,.38),9,dt)
   world.move(unit,unit.x,unit.z,unit.yaw,dt,t)
  }
  if(t>=next){spawn();next=t+1.65}
 }
 animate.push(tick)
 return fleet
}
