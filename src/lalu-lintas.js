import {T,animate} from './kit.js'
import {ruas,widths} from './lebar.js'
import {trace} from './lintasan.js'
import {bikeSize} from './contact.mjs'
import {onLand} from './coast.js'
import {mainRoad} from './giliran.mjs'
import {level} from './setelan.js'

// Directed road segments share the map's junctions. Waterways, steps and
// footpaths never enter the graph. Sample spawn points in 96 m grid cells.
function streets(hit){
 const graph=new Map(),grid=new Map()
 const cell=(x,z)=>Math.floor(x/96)*10000+Math.floor(z/96)
 function add(a,b,w,room,l){
  const edge={a,b,w,room,l,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l}
  const key=a.join()
  if(!graph.has(key))graph.set(key,[])
  graph.get(key).push(edge)
  return edge
 }
 for(const [,type,path,w] of ruas){
  // On the main road the shoulders help when two cars meet.
  const room=type==='tertiary'?w+1.5:w
  if(!(widths[type]>=3&&room>=3))continue
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],l=Math.hypot(a[0]-b[0],a[1]-b[1])
   // Roads which run off the edge of the world are not part of the network.
   if(l<.01||!onLand(...a)||!onLand(...b))continue
   const up=add(a,b,w,room,l),down=add(b,a,w,room,l)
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
   // Bikes can take a hairpin and turn round in a dead end. Cars need room.
   let next,best=car?-.5:-1.01
   for(const q of options){
    if(q.room<minimum)continue
    const score=edge.dx*q.dx+edge.dz*q.dz
    if(score>best){best=score;next=q}
   }
   if(!next)break
   edge=next;edges.push(edge);path.push(edge.b);length+=edge.l
  }
  if(length<(width===1.66?95:36))return
  const road=trace(path,()=>0)
  // Interpolate the lane offset when a main road narrows at a junction.
  const lane=edges.map(e=>Math.min(1.54,Math.max(e.w*.25,car&&e.room>e.w?width/2+.2:0)))
  function middle(d){
   const i=road.samples.findIndex(q=>q.end>=d)
   const k=i<0?edges.length-1:i
   const u=T.MathUtils.smoothstep(d,road.nodes[k]-3,road.nodes[k]+3)
   const v=T.MathUtils.smoothstep(d,road.nodes[k+1]-3,road.nodes[k+1]+3)
   const a=T.MathUtils.lerp(lane[k-1]??lane[k],lane[k],u)
   return T.MathUtils.lerp(a,lane[k+1]??lane[k],v)
  }
  // Where a shop terrace or a post narrows the street, the lane bends early
  // towards the crown of the road instead of stopping in front of it.
  const half=width/2+.16,squeeze=[]
  for(let i=0;i<=Math.ceil(road.length);i++){
   const base=middle(i),yaw=(a=>Math.atan2(a.dx,a.dz))(road.samples.find(q=>q.end>=i)||road.samples.at(-1))
   let shift=0
   for(;shift<base+.9;shift+=.3){
    const p=road.at(i,-(base-shift)),c=Math.cos(yaw)*half,q=Math.sin(yaw)*half
    if(!hit(p.x+c,p.z-q)&&!hit(p.x-c,p.z+q))break
   }
   squeeze.push(shift<base+.9?shift:0)
  }
  const reach=car?6:3,wide=squeeze.map((_,i)=>Math.max(...squeeze.slice(Math.max(0,i-reach),i+reach+1)))
  const eased=wide.map((_,i)=>{const w=wide.slice(Math.max(0,i-4),i+5);return w.reduce((a,b)=>a+b,0)/w.length})
  function sample(d){
   const i=Math.min(eased.length-1.001,Math.max(0,d)),k=Math.floor(i)
   return road.at(d,-(middle(d)-T.MathUtils.lerp(eased[k],eased[k+1]??eased[k],i-k)))
  }
  function pose(d){
   const span=car?1.71:.93
   const p=sample(d),a=sample(d-span),b=sample(d+span)
   return {x:(a.x+2*p.x+b.x)/4,z:(a.z+2*p.z+b.z)/4,yaw:Math.atan2(b.x-a.x,b.z-a.z)}
  }
  // The street under a given distance, to plan the next stretch from there.
  const onward=d=>{
   const i=Math.max(0,road.samples.findIndex(q=>q.end>=d))
   return {s:{up:edges[i],u:d-road.samples[i].start},rest:road.length-d}
  }
  return {pose,start,onward,end:road.length-(car?2.5:1.2)}
 }
 return {nearby,route}
}

export function villageTraffic(position,world,hit){
 const roads=streets(hit),fleet=[]
 const kinds=['l300','pcx','cub','rz','vario','lx','drag','kuhl','cafe','a90','cub','vario']
 const sizes={l300:[1.66,4.38],rz:[1.86,4.64],a90:[2.054,4.54],kuhl:[2.054,4.54]}
 for(const [i,kind] of kinds.entries()){
  const [width,length]=bikeSize[kind]||sizes[kind]
  fleet.push({key:'lintas-'+kind+i,kind,width,length,local:true,node:new T.Group(),velocity:0,size:{width,length}})
 }
 let last=0,next=0,epoch=0
 function spawn(){
  const points=roads.nearby(position)
  if(!points.length)return
  const limit=level('lalin',[4,8,fleet.length])
  for(const [i,unit] of fleet.entries()){
   if(i>=limit||unit.taken||unit.path)continue
   const car=unit.width>1
   for(let j=0;j<points.length;j++){
    const {s}=points[(j+7*i+epoch*3)%points.length]
    if(car&&s.up.room<Math.max(4.4,unit.width*2+.76)||hit(s.x,s.z))continue
    if(fleet.some(v=>v.path&&!v.taken&&Math.hypot(v.x-s.x,v.z-s.z)<19))continue
    const toward=(position.x-s.x)*s.up.dx+(position.z-s.z)*s.up.dz>0
    const path=roads.route(s,i%3===1?!toward:toward,unit.width)
    if(!path)continue
    const end=path.pose(path.end)
    if(Math.hypot(end.x-position.x,end.z-position.z)<32)continue
    const p=path.pose(path.start),there=mainRoad.turns?.on(p)
    if(there&&mainRoad.turns.within(there.s))continue
    if(!world.clearLane(unit,p)||world.brake(unit,p.x,p.z,p.yaw,true))continue
    const pace=Math.min(s.up.w*1.35,6.2+i%4*.58)
    Object.assign(unit,p,{path,s:path.start,pace,velocity:pace*.7,shiftX:0,shiftZ:0,stopped:0,turn:undefined})
    world.move(unit,p.x,p.z,p.yaw,0,last)
    break
   }
  }
  epoch++
 }
 // Pull out gently around a stationary obstruction only after checking the
 // whole bypass. Keep braking for the player and oncoming traffic.
 function bypass(unit,past){
  const {path,s,width,length}=unit
  const span=past?past.d+past.reach+5:length+15
  if(path.end-s<span)return
  // Not while turning into the main road, that would end on the wrong half.
  const main=d=>mainRoad.turns?.on(path.pose(d))
  if(main(s+span)&&!main(s))return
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
 // Stay where the bypass has led so far and return to the lane from there.
 function giveUp(unit,t){
  const a=poseAt(unit,unit.s),p=unit.path.pose(unit.s)
  unit.shiftX+=a.x-p.x;unit.shiftZ+=a.z-p.z;unit.pass=null;unit.retry=t+6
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
   if(dist>147||fleet.indexOf(unit)>=level('lalin',[4,8,fleet.length])&&dist>60||stalled&&(dist>68||outOfView&&dist>12||unit.stopped>14&&dist>35)){
    unit.pass=null
    world.retire(unit);unit.path=null;continue
   }
   if(unit.pass&&unit.s>=unit.pass.start+unit.pass.span)unit.pass=null
   // Somebody closed the gap meanwhile. Give up and drift back into the lane.
   if(unit.pass&&unit.stopped>4)giveUp(unit,t)
   // On the main road they take turns with the trucks. Everywhere, one of two
   // drivers who block each other reverses.
   const rules=mainRoad.turns
   let on=rules?.on(b)
   if(rules&&!on){
    const soon=rules.on(path.pose(Math.min(path.end,unit.s+unit.velocity**2/15+unit.length/2+3)))
    if(soon)on={...soon,side:true}
   }
   const turn=rules?.follow(unit,on,unit.size,t)
   if(turn?.back){
    if(unit.pass)giveUp(unit,t)
    unit.velocity=unit.velocity>0?Math.max(0,unit.velocity-7.5*dt):Math.max(-1.1,unit.velocity-1.2*dt)
    const travel=Math.min(turn.back.left,unit.s,Math.max(0,-unit.velocity)*dt),d=unit.s-travel,q=path.pose(d)
    const ease=Math.max(0,1-travel*.4/Math.max(.001,Math.hypot(unit.shiftX,unit.shiftZ)))
    let shiftX=unit.shiftX*ease,shiftZ=unit.shiftZ*ease
    q.x+=shiftX;q.z+=shiftZ
    q.yaw=b.yaw+T.MathUtils.clamp(Math.atan2(Math.sin(q.yaw-b.yaw),Math.cos(q.yaw-b.yaw)),-travel*.4,travel*.4)
    let by=travel>0&&rules.behind(unit,q)
    if(by){
     // The bend would swing our nose into somebody. Reverse straight then.
     const p={x:unit.x-Math.sin(b.yaw)*travel,z:unit.z-Math.cos(b.yaw)*travel,yaw:b.yaw},lane=path.pose(d)
     if(Math.hypot(p.x-lane.x,p.z-lane.z)<1.2&&!rules.behind(unit,p)&&!hit(p.x,p.z)){
      Object.assign(q,p);shiftX=p.x-lane.x;shiftZ=p.z-lane.z;by=null
     }
    }
    if(by||hit(q.x,q.z)){unit.velocity=0;rules.backed(unit,0,by,t)}
    else{Object.assign(unit,q,{s:d,shiftX,shiftZ});rules.backed(unit,travel,null,t)}
    if(!turn.back)unit.velocity=0
    unit.stopped=0
    world.move(unit,unit.x,unit.z,unit.yaw,dt,t)
    continue
   }
   // Keep driving: join a fresh route well before the current one runs out.
   if(!unit.pass&&path.end-unit.s<70&&t>=(unit.replan||0)){
    unit.replan=t+2.5
    const {s,rest}=path.onward(unit.s),more=roads.route(s,true,unit.width)
    if(more&&more.end-more.start>rest+12){
     const a=path.pose(unit.s),b2=more.pose(more.start)
     unit.shiftX+=a.x-b2.x;unit.shiftZ+=a.z-b2.z
     unit.path=more;unit.s=more.start
     continue
    }
   }
   const queue=turn?.hold||turn?.block?.traffic?.turn
   if(queue)unit.retry=Math.max(unit.retry||0,t+1.7)
   // Something stands still ahead. Swing out from 6 m before it, or back up that far.
   const past=turn?.past,room=past&&past.d-past.reach
   if(!unit.pass&&!queue&&(past?room<8:unit.stopped>1.7)&&t>=(unit.retry||0)){
    unit.retry=t+(past?.5:1.35);unit.pass=bypass(unit,past)
    if(past&&!unit.pass&&room<5&&unit.stopped>3&&t>=(turn.tired||0))turn.back={left:6-room,by:past.by,since:t}
   }
   // No way round it, and somebody cannot get past us. Make room for that one.
   const other=!unit.pass&&unit.stopped>4&&turn?.block&&!turn.block.traffic&&t>=(turn.tired||0)&&rules.behindUs(unit)
   if(other)turn.back={left:unit.length+3,by:other,since:t}
   const stop=!!turn?.hold||past&&!unit.pass&&room<6+unit.velocity**2/15||unit.s>=path.end||(!unit.pass&&world.brake(unit,b.x,b.z,b.yaw))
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
    const free=p=>!hit(p.x,p.z)&&!(unit.pass&&!world.clearLane(unit,p))&&!world.brake(unit,p.x,p.z,p.yaw,true)
    if(free(q)){
     unit.shiftX*=ease;unit.shiftZ*=ease
     Object.assign(unit,q,{s:d})
     continue
    }
    // Somebody is beside us. Go straight on until there is room to steer.
    const step=d-unit.s,p={x:unit.x+Math.sin(b.yaw)*step,z:unit.z+Math.cos(b.yaw)*step,yaw:b.yaw}
    const lane=poseAt(unit,d),x=p.x-lane.x,z=p.z-lane.z,left=x*Math.cos(b.yaw)-z*Math.sin(b.yaw)
    if(!queue&&left<.8&&left>-2.6&&free(p)){Object.assign(unit,p,{s:d,shiftX:x,shiftZ:z});continue}
    unit.velocity=0;if(unit.turn)unit.turn.wish=q;break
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
