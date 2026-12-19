import {T,animate,scene,sin,cos} from './kit.js'
import {at} from './cars.js'
import {floor} from './warga.js'
import {villager} from './villager.js'
import {touches} from './contact.mjs'
import {react,say} from './expression.js'
import {remember} from './npc-memory.js'

const {smoothstep:s,lerp}=T.MathUtils
export function evacuations(hit,some,position){
 const pending=new Set(),outside=new Set(),pool=[]
 let last=0
 function blocked(p,b){
  return hit(p.x,p.z)||some(b,v=>touches(p,v,.29))
 }
 function clear(b){
  const edge=b.exit.position.x
  for(const a of [0,.45,.9,1.31]){
   const p=at(b,edge+sin(a)*b.doorWidth,b.exit.position.z-cos(a)*b.doorWidth)
   if(blocked(p,b))return false
  }
  for(const d of [.28,.62,.95]){
   const p=at(b,edge+d,b.doorZ-.21)
   if(blocked(p,b)||Math.abs(floor(p.x,p.z)-b.node.position.y)>.58)return false
  }
  return true
 }
 function start(b){
  if(!b.exit||!b.people.queue.length||pending.has(b))return
  b.evacuating={still:0,open:0,depart:false}
  for(const r of b.riders)r.onBoard=true
  pending.add(b)
 }
 function begin(b,e){
  const seat=b.people.queue[0],{p,colors,woman,life,i}=seat
  const key=colors[0]
  let m=pool.find(a=>!a.actor.visible&&a.key===key)
  if(!m){
   m=villager(scene,0,0,0,colors[0],colors[1],woman,i%4)
   m.key=key;pool.push(m)
  }
  b.node.add(m.actor)
  m.actor.visible=true;m.actor.life=life;m.actor.scale.setScalar(.92)
  m.actor.rotation.set(0,0,0)
  b.people.hide(i)
  react(life,3,6)
  if(i%2===0)say(life,'Cepat turun!',0,1.2)
  e.walk={seat,m,age:0,aisle:Math.max(0,b.doorZ-.21-p[2])/3.6}
 }
 function cross(b,e,dt,t){
  const {m,seat,aisle}=e.walk,{actor}=m
  const [x,y,z]=seat.p,edge=b.exit.position.x
  const age=e.walk.age+=dt,stand=s(age,0,.34),forward=s(age,.34,.34+aisle)
  const u=Math.max(0,age-.34-aisle),out=s(u,0,.77),drop=s(u,.38,.82)
  const lane=b.bus||aisle>.15?0:x
  const end=at(b,edge+.95,b.doorZ-.21)
  const ground=floor(end.x,end.z)-b.node.position.y
  const deck=y-.51,base=lerp(y-.79,deck,stand)
  actor.position.set(lerp(lerp(x,lane,stand),edge+.95,out),
    lerp(lerp(base,b.sill,s(u,0,.38)),ground,drop)+.055*sin(drop*Math.PI),
    lerp(z,b.doorZ-.21,forward))
  actor.rotation.y=Math.PI*.5*s(u,0,.22)
  actor.scale.setScalar(.82+.14*drop)
  m.step(age*1.58,stand,t,.52,.36*(1-drop),false)
  if(u<.82)return
  scene.add(actor)
  actor.position.set(end.x,floor(end.x,end.z),end.z)
  actor.rotation.y=b.yaw+Math.PI/2
  const life=seat.life
  b.people.queue.shift()
  b.riders.splice(b.riders.indexOf(life),1)
  remember(life,'escape','Turun dan berlari setelah kendaraan direbut')
  react(life,3,5)
  outside.add({m,age:0,distance:0,yaw:actor.rotation.y+(seat.i%5-2)*.34})
  e.walk=null
 }
 function update(b,dt,t){
  const e=b.evacuating
  const stopped=b.speed===0&&!b.tumble
  e.still=stopped?e.still+dt:0
  if(!stopped){b.exitLocked=false;e.depart=false;e.open=0;b.exit.rotation.y=0;return}
  const ready=e.still>.72&&!e.depart&&b.riders.length&&clear(b)
  if(!e.walk){
   e.open=T.MathUtils.clamp(e.open+dt*(ready?2.7:-4),0,1)
   b.exit.rotation.y=-1.31*s(e.open,0,1)
   if(e.open===1&&ready)begin(b,e)
  }
  b.exitLocked=e.open>0
  if(e.walk)cross(b,e,dt,t)
  if(!e.open){
   e.depart=false
   if(!b.riders.length){pending.delete(b);b.evacuating=null}
  }
 }
 animate.push(t=>{
  const dt=Math.min(.1,Math.max(0,t-last));last=t
  for(const b of pending)update(b,dt,t)
  for(const a of outside){
   const {actor}=a.m,p=actor.position
   a.age+=dt
   const speed=4.1*(1-s(a.age,3.5,5))
   let moved=0
   if(speed>0)for(const turn of [0,.55,-.55,1.2,-1.2,1.8,-1.8,Math.PI]){
    const yaw=a.yaw+turn,x=p.x+sin(yaw)*speed*dt,z=p.z+cos(yaw)*speed*dt
    if(blocked({x,z},null)||Math.abs(floor(x,z)-p.y)>.38)continue
    p.set(x,floor(x,z),z);a.yaw=yaw;moved=speed;break
   }
   const diff=a.yaw-actor.rotation.y
   actor.rotation.y+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-14*dt))
   a.distance+=moved*dt*.49
   a.m.step(a.distance,Math.min(1,moved),t,0,0,false,s(moved,1,3))
   if(a.age>10&&Math.hypot(position.x-p.x,position.z-p.z)>24){
    actor.visible=false;actor.life.onBoard=false;outside.delete(a)
   }
  }
 })
 return start
}
