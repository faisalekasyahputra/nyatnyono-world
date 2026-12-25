import {T,scene,animate} from './kit.js'
import {villager} from './villager.js'
import {walkers} from './parking.js'
import {floor} from './warga.js'
import {say} from './expression.js'
import {touches} from './contact.mjs'
import {mainRoad} from './giliran.mjs'
import {crowds,coversRoad} from './roadside.js'

// Two village guards keep the main road moving. Each has a post at a junction and
// goes to a queue on foot: he lets the two directions through in turn, asks the player
// to clear the road, and in the end moves the player's vehicle to the roadside.
const posts=[['Raka',187,-134],['Sari',-2,-124]]
const reach=160      // metres of road that a guard looks after, either way
const queued=12      // seconds somebody waits before a guard comes
const turnTime=12    // seconds for one direction
const notice=[15,25] // seconds to move the vehicle: on foot, at the wheel
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const bend=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))

export function linmas({position,rides,hit}){
 const guards=[]
 // Where a guard walks at s: beside the trucks if there is room.
 const verge=(s,k)=>[4.1,3.8,4.6,5.2,3.4,3].find(m=>{const p=mainRoad.turns.lane(s,1,k*m);return !hit(p.x,p.z)})
 function appoint([name,x,z],i){
  const {s}=mainRoad.turns.at({x,z}),k=[1,-1].find(k=>verge(s,k))||1
  const body=villager(scene,x,z,0,0x7b8086,0x4d5257),life={id:'linmas-'+(i+1),data:{name,role:'Linmas',activity:'Mengatur lalu lintas',events:[]}}
  body.actor.life=life
  const w={preview:true,daily:true,actor:body.actor,life,space:.55,look:.7,patience:.4,wait:0,reaction:10,x:0,z:0}
  walkers.push(w)
  return {...body,life,name,post:s,s,k,o:verge(s,k)||3,walked:0,yaw:0,walk:0,look:0,job:null,tow:null,quiet:0}
 }
 function speak(g,text){
  say(g.life,text,.4)
  if(gap(g,position)<60)rides.notice(g.name+' (Linmas) · '+text)
 }
 const whistle=g=>rides.sound('whistle',g.actor.position,5)
 // Everything on the main road that calls for a guard.
 function trouble(t){
  const list=[]
  for(const q of mainRoad.turns.waiting()){
   if(t-q.since<queued)continue
   const v=q.still?.driven&&q.still
   let job=list.find(j=>v?j.v===v:j.from===q.from&&j.to===q.to)
   if(!job)list.push(job={from:q.from,to:q.to,v,since:q.since})
   job.since=Math.min(job.since,q.since)
  }
  const held=rides.fleet.held()
  if(held&&t-held.last<1&&t-held.since>8){
   const at=mainRoad.turns.at(position)
   if(at&&gap(position,mainRoad.turns.lane(at.s,1,0))<14)list.push({from:at.s,to:at.s,foot:true})
  }
  return list
 }
 const same=(a,b)=>a.foot||b.foot?a.foot===b.foot:a.v||b.v?a.v===b.v:a.from<=b.to&&a.to>=b.from
 function finish(g,t){
  mainRoad.turns.order(g,null)
  g.job=g.tow=null;g.quiet=t+3
 }
 function think(g,t){
  const list=trouble(t)
  if(g.job){
   const now=list.find(j=>same(j,g.job))
   if(now){g.job.seen=t;if(!g.job.foot)Object.assign(g.job,{from:now.from,to:now.to})}
   if(g.tow)return
   if(t-g.job.seen>(g.job.v?8:4))return finish(g,t)
  }else{
   if(t<g.quiet)return
   const free=list.filter(j=>!guards.some(q=>q.job&&same(q.job,j))&&Math.abs((j.from+j.to)/2-g.post)<reach)
   const job=free.sort((a,b)=>Math.abs(a.from-g.s)-Math.abs(b.from-g.s))[0]
   // The nearer guard goes.
   if(!job||guards.some(q=>q!==g&&!q.job&&Math.abs(q.s-job.from)<Math.abs(g.s-job.from)))return
   g.job={...job,seen:t}
   if(job.v)g.job.at={x:job.v.x,z:job.v.z}
   g.job.s=job.foot?job.from:job.v?mainRoad.turns.at(job.v).s:Math.abs(g.s-job.from)<Math.abs(g.s-job.to)?job.from-1:job.to+1
  }
  const {job}=g
  if(Math.abs(g.s-job.s)>1.5)return
  if(job.foot){
   if(!(t-job.asked<12)){job.asked=t;whistle(g);speak(g,'Permisi, tolong minggir sebentar. Kendaraan mau lewat.')}
   return
  }
  direct(g,t)
  if(job.v)clear(g,t)
 }
 // One direction at a time. The other one stops in front of the narrow part.
 function direct(g,t){
  const {job}=g,dirs=new Set(mainRoad.turns.waiting().filter(q=>q.from<=job.to&&q.to>=job.from).sort((a,b)=>a.since-b.since).map(q=>q.dir))
  let dir=job.dir
  if(!dir)dir=[...dirs][0]
  else if(dirs.has(-dir)&&t-job.flip>(dirs.has(dir)?turnTime:turnTime/2))dir=-dir
  if(!dir)return
  if(dir!==job.dir){
   job.dir=dir;job.flip=t;whistle(g)
   if(!job.v)speak(g,'Bergantian ya. Dari sini dulu, silakan.')
  }
  mainRoad.turns.order(g,{from:job.from,to:job.to,dir})
 }
 function clear(g,t){
  const {job}=g,{v}=job,own=rides.vehicleBody===v
  if(v.tumble)return
  if(gap(v,job.at)>1||Math.abs(v.speed||0)>.3){
   if(job.asked)speak(g,'Terima kasih. Hati-hati di jalan.')
   return finish(g,t)
  }
  if(!job.asked){job.asked=t;whistle(g);return speak(g,(own?'Kendaraan ini':rides.nameOf(v))+' menutup jalan. Tolong pindahkan, atau saya pinggirkan.')}
  if(t-job.asked<notice[own?1:0]||t<(job.again||0))return
  const to=roadside(v)
  if(!to){job.again=t+20;return speak(g,'Belum ada tempat kosong di tepi. Tolong segera dipindahkan.')}
  const from={x:v.x,z:v.z,yaw:v.yaw},d=gap(from,to)
  whistle(g)
  speak(g,'Saya pinggirkan '+rides.nameOf(v)+(d>14?', sekitar '+Math.round(d)+' meter dari sini.':'.'))
  g.tow={v,from,to,length:Math.max(d,.5),done:0,stuck:d>14?9:0}
 }
 // The nearest free ground beside the road for v, clear of the trucks and of every side street.
 function roadside(v){
  const {turns}=mainRoad,{s}=turns.at(v),w=v.width/2
  for(let d=0;d<=80;d+=2)for(const e of d?[d,-d]:[0])for(const k of [1,-1])for(let m=3.75+w;m<w+6;m+=.4){
   if(s+e<8||s+e>turns.length-8)continue
   const p=turns.lane(s+e,1,k*m),yaw=Math.cos(p.yaw-v.yaw)<0?p.yaw+Math.PI:p.yaw,y=floor(p.x,p.z)
   const ends=[-.5,0,.5].map(f=>({x:p.x+f*v.length*p.u,z:p.z+f*v.length*p.v}))
   if(ends.some(q=>crowds(q.x,q.z,w)||coversRoad(q.x,q.z,w+.1)||Math.abs(floor(q.x,q.z)-y)>.22*v.length))continue
   const to={x:p.x,z:p.z,yaw}
   if(rides.free(v,to)&&(rides.vehicleBody===v||!touches(position,{...v,...to},.5)))return to
  }
 }
 function pull(g,dt,t){
  const {tow}=g,{v,from,to}=tow
  if(Math.abs(v.speed||0)>.3)return finish(g,t)
  const f=tow.stuck>4?1:Math.min(1,tow.done+1.5*dt/tow.length)
  const p=f===1?to:{x:from.x+(to.x-from.x)*f,z:from.z+(to.z-from.z)*f,yaw:from.yaw+bend(from.yaw,to.yaw)*f}
  const blocked=!rides.free(v,p)||rides.vehicleBody!==v&&touches(position,{...v,...p},.4)
  if(blocked||!rides.shove(v,p)){
   tow.stuck+=dt
   if(tow.stuck>12){g.job.again=t+5;g.tow=null}
   return
  }
  tow.done=f
  if(f===1){speak(g,'Sudah di tepi. Lain kali jangan parkir di jalan, ya.');finish(g,t)}
 }
 let last=0
 animate.push(t=>{
  const {turns}=mainRoad,dt=Math.max(0,Math.min(.1,t-last));last=t
  if(!turns)return
  if(!guards.length)guards.push(...posts.map(appoint))
  for(const g of guards){
   if(t>=g.look){g.look=t+.5;think(g,t)}
   if(g.tow)pull(g,dt,t)
   const near=gap(g,position)<70,goal=g.job?g.job.s:g.post,left=goal-g.s
   // ponytail: out of sight he covers the distance faster than anyone can run.
   const pace=near?g.job?3:1.3:9
   g.s+=T.MathUtils.clamp(left,-pace*dt,pace*dt)
   const o=verge(Math.round(g.s),g.k)||3
   g.o+=T.MathUtils.clamp(o-g.o,-1.2*dt,1.2*dt)
   const p=turns.lane(g.s,1,g.k*g.o),moved=g.x===undefined?0:Math.hypot(p.x-g.x,p.z-g.z)
   g.x=p.x;g.z=p.z
   const {actor,job}=g
   actor.visible=near
   if(!near)continue
   actor.position.set(p.x,floor(p.x,p.z),p.z);actor.surface=floor
   const going=Math.abs(left)>.05,busy=job&&!going
   // Face the road. While directing: first those who stop, then those who go.
   let yaw=Math.atan2(-g.k*p.v,g.k*p.u),sign=null
   if(going)yaw=p.yaw+(left<0?Math.PI:0)
   else if(job?.foot||job?.v&&t-job.asked<5){const q=job.foot?position:job.v;yaw=Math.atan2(q.x-p.x,q.z-p.z);sign='berhenti'}
   else if(busy&&job.dir){
    const stop=t-job.flip<4,d=stop?-job.dir:job.dir
    yaw=p.yaw+(d>0?Math.PI:0);sign=stop?'berhenti':'jalan'
   }else sign='siaga'
   g.yaw+=bend(g.yaw,yaw)*(1-Math.exp(-7*dt))
   actor.rotation.y=g.yaw
   g.walked+=moved
   const speed=dt?moved/dt:0
   g.walk=T.MathUtils.damp(g.walk,Math.min(1,speed),10,dt)
   g.aba(sign)
   g.step(g.walked,g.walk,t,0,0,false,T.MathUtils.clamp((speed-1.6)/2,0,1))
  }
 })
 return guards
}
