import {evacuations} from './evacuation.js'
import {say,react} from './expression.js'
import {resident,remember} from './npc-memory.js'
import {overlaps,blocks,touches,separation,bodySize,brakingZone,bikeSize} from './contact.mjs'
import {diameter,chooseLOD} from './vehicle-lod.mjs'
import {fleet} from './bussid.js'
import {omprengan} from './garasi.js'
import {T,scene,animate,cos,sin} from './kit.js'
import {makeCar,fits} from './cars.js'

import {rideBike} from './ride-bike.js'
import {passengers} from './passengers.js'
import {rider} from './rider.js'
import {person,floor} from './warga.js'
import {bays,walkers} from './parking.js'
// Use the compact, uncut body at distance. The drivable model and any
// passenger motion retain their local transforms while out of view.
const thresholds=[154,54],coupeThresholds=[48,25]
function detail(b,camera,player){
 if(!b.car){
  if(b.exterior){
   const d=camera.position.distanceToSquared(b.node.position)
   b.exterior.visible=b!==player&&d>(b.exterior.visible?16:21)**2
   b.model.visible=!b.exterior.visible
  }
  return
 }
 const bounds=b.bounds
 bounds.center.copy(b.node.position)
 bounds.center.y+=b.height*.5
 const px=diameter(T,camera,bounds,innerHeight)
 const closeCoupe=b.mpv&&camera.position.distanceToSquared(bounds.center)<24**2
 const level=b===player||closeCoupe?0:chooseLOD(px/bounds.radius,b.mpv?coupeThresholds:thresholds,b.level,.15)
 if(level===b.level)return
 b.level=level
 const distant=(b.mpv?level>0:level===2)&&!!b.exterior&&!b.dents?.length
 if(b.exterior)b.exterior.visible=distant
 b.model.visible=!distant
 b.dash.root.visible=level===0
 b.people.detail(level!==2)
}
export function populate(b,staffed=false){
 Object.assign(b,bodySize(b))
 b.staffed=staffed
 b.lifeKey=b.traffic?.key||(b.street?'bay-'+b.kind+'-'+b.x.toFixed(2)+'-'+b.z.toFixed(2):'garage-'+b.kind)
 if(staffed)b.driverLife=b.traffic?.life||resident(b.lifeKey,'Pengemudi','Parkiran '+b.kind,'Menunggu penumpang')
 if(b.exterior)b.node.add(b.exterior)
 b.people=passengers(b,staffed)
 if(b.traffic?.local){
  b.driverLife.onBoard=true
  if(b.car)for(const person of b.riders)person.onBoard=true
 }
 b.people.update(0,b.car?1:0)
 if(b.car){
  b.bounds=new T.Sphere(new T.Vector3(),Math.hypot(b.length,b.height,b.width)*.53+.43)
  if(b.mpv)return b
  const shell=b.bus||b.truck?fleet().then(models=>models[Number(b.kind.match(/\d+$/)?.[0]||0)].clone()):omprengan()
  shell.then(exterior=>{
   exterior.visible=false;b.node.add(exterior);b.exterior=exterior;b.level=undefined
  }).catch(e=>console.warn('Model jauh',e))
 }
 return b
}
export function streetFleet({cars,bikes,align,position,notice,driving,hit,stepping,coast,fall}){
 // Reserve the footprint as soon as traffic appears, even before the
 // detailed model is ready. A truck has just one active collider.
 const waiting=new Set()
 function some(except,test){
  for(const list of [cars,bikes,waiting])for(const v of list)if(v!==except&&test(v))return true
  return false
 }
 function add(b,p){
  Object.assign(b,p,{street:true})
  scene.add(b.node)
  populate(b,p.staffed)
  align(b)
  const pool=b.car?cars:bikes
  pool.push(b)
  return b
 }
 async function build(kind){
  if(!bikeSize[kind])return makeCar(kind)
  const bike=await rideBike(kind),node=new T.Group()
  node.add(bike.model)
  return {...bike,kind,node,speed:0,steer:0,lean:0,roll:0}
 }
 const ready=Promise.all(bays.map(async p=>add(await build(p.kind),p))).catch(e=>console.error('Parkir',e))
 function retire(car){
  const b=car.body
  if(car.taken)return
  waiting.delete(car)
  if(!b)return
  b.node.visible=false
  const pool=b.car?cars:bikes,i=pool.indexOf(b)
  if(i>=0)pool.splice(i,1)
 }
 animate.push((t,camera)=>{
  camera.updateMatrixWorld()
  const player=driving()
  for(const b of [...cars,...bikes]){
   const d=camera.position.distanceToSquared(b.node.position)
   if(!b.traffic)b.node.visible=b===player||d<(b.car?240:95)**2
   if(!b.node.visible)continue
   detail(b,camera,player)
   if(d<65**2&&b!==player&&!b.traffic&&b.level!==2)b.people.update(t,b.car?1:0)
  }
 })
 // The same vehicle is promoted from AI to player control. Keep its slot
 // retired after dismount so the traffic loop never respawns a duplicate.
 function move(car,x,z,yaw,dt,t){
  if(car.taken)return
  const d=Math.hypot(position.x-x,position.z-z)
  if(!car.body){
   Object.assign(car,{x,z,yaw})
   waiting.add(car)
  }
  if((car.local||d<58)&&!car.ready){
   car.ready=build(car.kind).then(model=>{
    waiting.delete(car)
    car.body=add(model,{x:car.x,z:car.z,yaw:car.yaw,staffed:true,traffic:car})
    car.body.speed=car.velocity
   }).catch(error=>console.error(car.kind,error))
  }
  const b=car.body
  if(!b)return
  car.node.visible=false
  b.node.visible=d<220
  b.x=x;b.z=z;b.yaw=yaw
  b.speed=car.velocity
  if(b.node.visible){
   if(car.local){
    const pool=b.car?cars:bikes
    if(!pool.includes(b))pool.push(b)
   }
   b.roll+=dt*b.speed/b.radius;align(b);if(b.level!==2)b.people.update(t)
  }
 }
 // The villagers around the player, where they stood in the last frame.
 let crowd=[]
 // A driver stops for whoever is in the way. After five seconds it creeps on, and
 // they step aside: nobody may hold up the road for good.
 function someone(car,own,v,d,hard){
  const creep=car.creep>time
  if(creep&&car.velocity<1.1)return false
  const s=sin(v.yaw),c=cos(v.yaw)
  for(const p of crowd){
   const dx=p.x-v.x,dz=p.z-v.z,ahead=dx*s+dz*c
   if(ahead<0||ahead>v.length*.5+d+.5||Math.abs(dx*c-dz*s)>v.width*.5+.35)continue
   if(hard&&(!touches(p,v,.3)||touches(p,own,.3)))continue
   if(creep)return true
   if(!(time-car.met<1))car.waits=time
   car.met=time
   if(time-car.waits>5){car.creep=time+2.5;car.met=null}
   return true
  }
  return false
 }
 // Whether a step to x,z would lead the player into somebody. Stepping away is free.
 const bumps=(x,z)=>crowd.some(p=>{
  const d=(p.x-x)**2+(p.z-z)**2
  return d<.45**2&&d<(p.x-position.x)**2+(p.z-position.z)**2
 })
 // Whether somebody stands where the vehicle b, driven by the player, needs the road to
 // stop when it goes in direction dir. At rest that is .4 m: less than the .5 m which
 // villagers keep to a bumper, or both would wait for each other. Somebody beside the
 // doors is not in the way, ranInto() keeps the vehicle from swinging into them.
 const inWay=(b,dir)=>{
  const yaw=dir<0?b.yaw+Math.PI:b.yaw,zone=brakingZone({x:b.x,z:b.z,yaw,width:b.width,length:b.length},b.speed*b.speed/16+.2)
  const met=crowd.some(p=>touches(p,zone,.2)&&(p.x-b.x)*sin(yaw)+(p.z-b.z)*cos(yaw)>b.length*.5)
  // The driver wants to go on: whoever stands there steps aside, see avoid().
  if(met&&dir)b.asks={time,dir}
  return met
 }
 // Whether b, which stood at from, has moved into somebody. Moving away from them is free.
 const ranInto=(b,from)=>{
  const gap=(p,v)=>separation({x:p.x,z:p.z,yaw:v.yaw,width:0,length:0},{x:v.x,z:v.z,yaw:v.yaw,width:b.width,length:b.length})
  return crowd.some(p=>{const now=gap(p,b);return now<.12&&now<gap(p,from)-1e-6})
 }
 // Since when drivers wait for the player on foot, for the guards.
 let held=null
 function wait(car){
  if(Math.abs(car.velocity)<.3){if(held&&time-held.last<1)held.last=time;else held={since:time,last:time}}
  return true
 }
 function brake(car,x,z,yaw,hard=false){
  const own=car.body||car
  const v={x,z,yaw,width:own.width,length:own.length}
  const d=car.velocity*car.velocity/15+car.velocity*.12+.72
  const zone=hard?v:brakingZone(v,d)
  const landing=stepping()
  if(landing&&touches(landing,zone,.55))return true
  if(!driving()){
   const dx=position.x-x,dz=position.z-z
   const ahead=dx*sin(yaw)+dz*cos(yaw),side=dx*cos(yaw)-dz*sin(yaw)
   if(hard?touches(position,v,.4):Math.abs(side)<v.width*.5+.72&&ahead>-v.length*.5-1&&ahead<v.length*.5+d+1)return wait(car)
  }
  if(someone(car,own,v,d,hard))return true
  // Only what lies ahead can hold a driver back. A follower which has closed
  // up to the rear bumper must not lock both vehicles in place.
  return some(own,other=>{
   const behind=(other.x-x)*sin(yaw)+(other.z-z)*cos(yaw)<0
   if(!hard)return !behind&&overlaps(zone,other,.17)
   return blocks(own,other,behind?-.03:.055,v)
  })
 }
 const evacuate=evacuations(hit,some,position)
 function take(b){
  if(b.car)evacuate(b)
  remember(b.driverLife,'handover','Kendaraan direbut, lari mencari tempat aman')
  react(b.driverLife,3,7)
  say(b.driverLife,'Hei! Tolong!',.35,2.1)
  if(b.car)for(const [i,r] of b.riders.entries()){
   react(r,3,6+i%3)
   if(i%3===0)say(r,'Awas!',.45+i*.07,1.6)
  }
  if(b.traffic){
   b.traffic.taken=true;b.traffic.node.visible=false
   b.traffic=null
  }
  if(b.driverLife)b.driverLife.onBoard=false
  b.staffed=false;b.people.driver(false)
 }
 // Keep each displaced driver alive independently of subsequent takeovers.
 const runners=[],smooth=T.MathUtils.smoothstep
 let current
 function acquire(){
  let slot=runners.find(r=>!r.walk)
  if(!slot){
   const npc=person(scene,false,false)
   slot={npc,rig:rider(npc)}
   runners.push(slot)
  }
  return slot
 }
 function unseat(b,event,dv){
  const slot=acquire(),actor=slot.npc
  b.staffed=false;b.people.driver(false)
  actor.pivot.visible=true;actor.pivot.life=b.driverLife
  actor.shirt.color.set(0x3b676b)
  react(b.driverLife,3,5)
  const pos=new T.Vector3(...b.seat).applyQuaternion(b.node.quaternion).add(b.node.position)
  const {n}=event,side=Math.sign((event.x-b.x)*n.z-(event.z-b.z)*n.x)||1
  const speed=Math.min(8,dv*.69)
  const velocity=new T.Vector3(n.x*speed+side*n.z*3.8,1.38,n.z*speed-side*n.x*3.8)
  actor.pivot.position.copy(pos)
  slot.walk={last:time,yaw:Math.atan2(velocity.x,velocity.z),bike:b,
   flight:{actor,side,pos,velocity,yaw:b.yaw,touch:false,age:0}}
 }
 animate.push(clock=>{
  for(const slot of runners){
   const {npc,walk:p}=slot
   if(!p)continue
   const age=clock-p.start,dt=Math.max(0,Math.min(.1,clock-p.last))
   p.last=clock
   const pos=npc.pivot.position
   if(p.flight){
    for(let left=dt;left>0;left-=1/90)fall.advance(p.flight,Math.min(left,1/90),p.bike)
    if(p.flight.age>=3.64){
     slot.rig.reset()
     pos.y=floor(pos.x,pos.z)
     npc.pivot.rotation.set(0,p.yaw,0)
     p.start=clock;p.flight=p.bike=null
    }
    continue
   }
   if(age>16&&Math.hypot(pos.x-position.x,pos.z-position.z)>28){
    npc.pivot.visible=false;slot.walk=null;continue
   }
   const speed=(1.4+3.1*smooth(age,0,.62))*(1-smooth(age,4.4,6))
   let moved=0
   if(speed>0&&dt>0)for(const turn of [0,.48,-.48,1,-1,1.54,-1.54,2.2,-2.2,Math.PI]){
    const a=p.yaw+turn,x=pos.x+sin(a)*speed*dt,z=pos.z+cos(a)*speed*dt
    if(hit(x,z)||some(null,v=>touches({x,z},v,.26)))continue
    const y=floor(x,z)
    if(Math.abs(y-pos.y)>.38)continue
    pos.set(x,y,z);p.yaw=a;moved=speed;break
   }
   const rot=npc.pivot.rotation
   rot.y+=Math.atan2(sin(p.yaw-rot.y),cos(p.yaw-rot.y))*(1-Math.exp(-dt*12))
   npc.update(dt,clock,moved,0,0)
   npc.rig.head.rotation.y+=.72*smooth(age,.8,1.1)*(1-smooth(age,1.25,1.7))
  }
 })
 function handover(b,t,player){
  current??=acquire()
  const {npc,rig}=current
  npc.shirt.color.set(b.car?0x1d5464:0x3b676b)
  npc.pivot.life=b.driverLife
  npc.pivot.visible=true;npc.pivot.position.copy(b.node.position);npc.pivot.quaternion.copy(b.node.quaternion)
  if(b.car&&current.clearance===undefined){
   current.clearance=0
   const {x,z}=b.entry.ground
   for(const d of [.2,.4,.6,.78]){
    const test={x:x-d*cos(b.yaw),z:z+d*sin(b.yaw)}
    if(hit(test.x,test.z)||some(b,v=>touches(test,v,.26))||Math.abs(floor(test.x,test.z)-floor(x,z))>.35)break
    current.clearance=d
   }
  }
  const retreat=smooth(t,.59,.98)
  if(b.car){
   const open=smooth(t,.05,.28)*(b.entry.swing??1)
   const pull=smooth(t,.29,.84),grip=smooth(t,.19,.36)*(1-smooth(t,.67,.83))
   rig.drive(b,1-pull,false,{open,x:-current.clearance*retreat,z:0,grip,lean:.25*grip,
    turn:-2.63*retreat,look:-.65*smooth(t,0,.23)*(1-retreat)})
   player?.drive(b,.32*smooth(t,0,.28),false,{open,driver:npc.rig,grip,
    x:.18*grip-.15*sin(Math.PI*pull),z:-.51*sin(Math.PI*t),
    lean:.42*grip-.23*sin(Math.PI*pull),turn:-.45*grip})
  }else rig.pose(b,1-t,b.side,0,0,false,0)
  if(t>=1){
   rig.reset()
   const {x,z}=b.entry.ground,yaw=b.yaw+(b.car?-1.68:2.38*b.side)
   const d=current.clearance??0,px=x-d*cos(b.yaw),pz=z+d*sin(b.yaw)
   current.clearance=undefined
   npc.pivot.position.set(px,floor(px,pz),pz);npc.pivot.rotation.set(0,yaw,0)
   current.walk={yaw,start:time,last:time}
   current=null
  }
 }
 let time=0
 animate.push(t=>time=t)
 // Project walkers out of the swept path, then ease back to their route.
 const point=new T.Vector3()
 function avoid(dt){
  coast(dt)
  for(const b of cars){
   const spring=b.recoil
   if(!spring)continue
   const t=spring.time+=dt
   const angle=t>.81?0:.053*spring.amplitude*Math.exp(-6*t)*Math.sin(19*t)
   b.model.rotation.set(angle*spring.x,0,angle*spring.z)
   // Keep wheel centres at road height as the chassis pitches and rolls.
   for(const hub of b.model.children)if(hub.name.startsWith('Roda')){
    hub.position.y=b.radius+angle*(spring.x*hub.position.z-spring.z*hub.position.x)
   }
   if(!angle&&t>.81)b.recoil=null
  }
  const nearby=[...cars,...bikes,...waiting].filter(b=>Math.hypot(b.x-position.x,b.z-position.z)<65)
  const seen=crowd,afoot=!driving();crowd=[]
  for(const w of walkers){
   const {actor,origin}=w
   if(!actor.visible||!actor.parent.visible)continue
   if(origin)actor.position.copy(origin)
   actor.getWorldPosition(point)
   if(Math.hypot(point.x-position.x,point.z-position.z)>75)continue
   let dx=0,dz=0,fast=false
   for(const b of nearby){
    const u=point.x-b.x,v=point.z-b.z
    if(u*u+v*v>22*22)continue
    const c=cos(b.yaw),s=sin(b.yaw)
    const side=c*u-s*v,along=s*u+c*v
    // They keep to the side they are on now, or they would run across in front of it.
    const edge=b.width*.5+w.space,own=Math.sign(side+c*w.x-s*w.z)||1,gap=edge-side*own
    const asks=b.asks&&time-b.asks.time<1?b.asks.dir:0
    const ahead=along*Math.sign(b.speed||b.velocity||asks)>0
    const depth=b.length*.5+.5-Math.abs(along)
    const pace=Math.abs(b.speed??b.velocity??0),look=ahead?Math.max(pace>.2||asks?1.5:0,pace*w.look):0
    if(gap<=0||depth+look<=0)continue
    let shift=own*gap
    const end=along<0?-depth:depth
    let sideways=look>.15||gap<depth
    // A wall on this side: cross to the other one, or else walk on ahead of the vehicle.
    if(sideways&&hit(point.x+shift*c,point.z-shift*s)){
     const other=shift-2*own*edge
     if(!hit(point.x+other*c,point.z-other*s))shift=other
     else if(depth>0)sideways=false
    }
    const x=sideways?shift*c:end*s,z=sideways?-shift*s:end*c
    if(!hit(point.x+x,point.z+z)&&Math.hypot(dx,dz)<Math.hypot(x,z)){dx=x;dz=z;fast=Math.abs(b.speed||b.velocity||0)>4}
   }
   const danger=!!(dx||dz)
   if(danger&&!w.alert){
    w.alert=true
    if(!w.preview&&time>(w.nextMemory||0)){remember(w.life,'avoid','Menepi untuk memberi jalan');w.nextMemory=time+12}
   }
   if(danger)w.wait=w.patience
   else if((w.wait-=dt)>0){dx=w.x;dz=w.z}
   else w.alert=false
   // Keep an arm's length from each other and from the player.
   {
    let x=0,z=0
    const part=(q,room)=>{
     const u=point.x-q.x,v=point.z-q.z,d=Math.hypot(u,v)
     if(d>=room)return
     const a=d>.01?Math.atan2(u,v):walkers.indexOf(w)
     x+=(room-d)*sin(a);z+=(room-d)*cos(a)
    }
    for(const q of seen)if(q.w!==w)part(q,.52)
    if(afoot)part(position,.62)
    if((x||z)&&!hit(point.x+dx+x,point.z+dz+z)){dx+=x;dz+=z}
   }
   const ease=1-Math.exp(-(danger?w.reaction:4)*dt)
   const f=w.daily?Math.min(ease,dt*(fast?5:danger?2:1.1)/Math.max(.001,Math.hypot(dx-w.x,dz-w.z))):ease
   w.x+=(dx-w.x)*f;w.z+=(dz-w.z)*f
   // Nobody walks into a vehicle. They follow its side or bumper to get around it,
   // or they would stand there for good when their route goes on behind it.
   const last=w.stood,x=point.x+w.x,z=point.z+w.z
   if(last&&Math.hypot(last.x-x,last.z-z)<1){
    const into=(x,z)=>nearby.find(b=>touches({x,z},b,.1)&&!touches(last,b,.1)),b=into(x,z)
    if(b){
     const s=sin(b.yaw),c=cos(b.yaw),u=last.x-b.x,v=last.z-b.z,ex=x-last.x,ez=z-last.z
     const along=u*s+v*c,step=Math.min(Math.hypot(ex,ez),dt*2)
     const go=Math.abs(along)<b.length*.5?[s,c,ex*s+ez*c||along]:[c,-s,u*c-v*s||1]
     const d=step*Math.sign(go[2]),X=last.x+go[0]*d,Z=last.z+go[1]*d,free=!into(X,Z)&&!hit(X,Z)
     w.x=(free?X:last.x)-point.x;w.z=(free?Z:last.z)-point.z
    }
   }
   w.stood={x:point.x+w.x,z:point.z+w.z}
   if(Math.abs(w.x)+Math.abs(w.z)<.005){crowd.push({x:point.x,z:point.z,w});continue}
   const y=floor(point.x,point.z)
   point.x+=w.x;point.z+=w.z
   point.y+=floor(point.x,point.z)-y
   crowd.push({x:point.x,z:point.z,w})
   actor.position.copy(actor.parent.worldToLocal(point))
  }
 }
 const dialogue=[]
 let lastTalk=-10
 function talk(car,msg,event){
  if(event)remember(car.life,event,event==='pass'?'Berhasil melewati kendaraan berhenti':'Memberi giliran kepada sopir lain')
  if(Math.hypot(car.x-position.x,car.z-position.z)<=60&&dialogue.length<3)dialogue.push({msg,car,until:time+9})
 }
 animate.push(()=>{
  if(!dialogue.length||time-lastTalk<2.7||!document.getElementById('rideNote').hidden)return
  const {car,msg,until}=dialogue.shift()
  if(time>until||car.taken||Math.hypot(car.x-position.x,car.z-position.z)>70)return
  say(car.life,msg.split(" · ").at(-1),0,2.3)
  lastTalk=time;notice(msg)
 })
 function clearLane(car,p){
  const own=car.body||car
  return fits(own,p,hit,{vehicle:()=>some(own,v=>overlaps(own,v,.19,p))})
 }
 return {ready,move,brake,take,unseat,handover,some,avoid,bumps,inWay,ranInto,held:()=>held,talk,clearLane,retire}
}
