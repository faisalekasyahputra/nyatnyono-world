import {resident} from './npc-memory.js'
import {driver,coordinator,passingPose} from './giliran.mjs'
import {T,scene,group,animate} from './kit.js'
import {approachRoute,trace} from './lintasan.js'
import {trafficModels} from './bussid.js'
import data from './map.json'

// Extend the tour at both ends, staying on the 6.8 m road past the mosque junction.
// The guided walk takes a residential turn there, which trucks must avoid.
function corridor(){
 const flat=()=>0,approach=approachRoute(flat),way=id=>data.ways.find(w=>w[0]===id)[2]
 const east=way(1167760083).slice().reverse(),west=way(1166531011)
 const index=(points,[x,z])=>points.findIndex(([u,v])=>u===x&&v===z)
 const start=index(approach.points,east.at(-1)),end=index(approach.points,west[0])
 if(start<0||end<=start)throw Error('Sambungan jalan utama tidak ditemukan')
 const points=[...east,...approach.points.slice(start+1,end),...west]
 const road=trace(points,flat)
 const gate=road.nodes[east.length],office=road.nodes[index(points,[187.1,-134.5])]
 if(!Number.isFinite(office))throw Error('Simpang kantor tidak ditemukan')
 return {road,gate,office}
}

function truck(model){
 const node=group(scene),{length,width}=model.userData
 node.visible=false
 node.add(model.clone())
 node.name='BUSSID · '+model.name
 return {node,length,width}
}

// +Z is forward, so the driver's left is local +X. Sample across the wheelbase
// for a continuous heading at OSM vertices and follow both slope and crossfall.
function lanePose(road,s,dir){
 const p=road.at(s)
 const a=road.at(s-3.6),b=road.at(s+3.6),span=Math.hypot(b.x-a.x,b.z-a.z)
 const u=dir*(b.x-a.x)/span,v=dir*(b.z-a.z)/span
 const x=(a.x+2*p.x+b.x)*.25+1.56*v,z=(a.z+2*p.z+b.z)*.25-1.56*u
 return {x,z,u,v,yaw:Math.atan2(u,v)}
}
function place(car,road,H,camera,avatar,world,dt,t,negotiate){
 const {node,length,width,dir}=car
 node.visible=false
 const lane=s=>lanePose(road,s,dir)
 if(world&&car.body?.tumble)return
 if(world&&car.recoverYaw!=null){
  const b=car.body,target=passingPose(car,car.s,lane).yaw
  const diff=Math.atan2(Math.sin(target-b.yaw),Math.cos(target-b.yaw))
  const yaw=b.yaw+T.MathUtils.clamp(diff,-dt,dt)
  if(Math.abs(diff)>.01){
   if(!world.brake(car,b.x,b.z,yaw,true))world.move(car,b.x,b.z,yaw,dt,t)
   return
  }
  car.recoverYaw=null
 }
 const hold=world&&negotiate(car,lane,dt)
 // Recover gradually from a physical shove. Never snap back onto the route.
 const shifted=s=>{
  const q=passingPose(car,s,lane)
  q.x+=car.shiftX||0;q.z+=car.shiftZ||0
  return q
 }
 let pose=shifted(car.s)
 if(world&&(car.shiftX||car.shiftZ)){
  const d=Math.hypot(car.shiftX,car.shiftZ)
  const f=Math.min(1,dt*.72/d)
  const x=pose.x-car.shiftX*f,z=pose.z-car.shiftZ*f
  if(!world.brake(car,x,z,pose.yaw,true)){
   car.shiftX*=1-f;car.shiftZ*=1-f
   pose.x=x;pose.z=z
  }
 }
 const far=(pose.x-camera.x)**2+(pose.z-camera.z)**2>320**2
 if(world){
  // Brake early, then check every small advance. A dropped frame or a
  // sharp turn must not let the rear corner sweep through another vehicle.
  const stop=hold||world.brake(car,pose.x,pose.z,pose.yaw)
  car.velocity=T.MathUtils.clamp(car.velocity+dt*(stop?-7.5:2.8),0,car.pass?4:car.mind.pace)
  const travel=car.velocity*dt,n=Math.ceil(travel/.16)
  for(let i=0;i<n;i++){
   const s=T.MathUtils.euclideanModulo(car.s+dir*travel/n,road.length)
   const q=shifted(s)
   if(car.pass&&!world.clearLane(car,q)){car.velocity=0;break}
   if(world.brake(car,q.x,q.z,q.yaw,true)){car.velocity=0;break}
   car.s=s;pose=q
  }
  world.move(car,pose.x,pose.z,pose.yaw,dt,t)
  if(car.body)return
 }
 if(far)return
 const {x,z,u,v}=pose
 const inside=q=>Math.abs((q.x-x)*v-(q.z-z)*u)<width*.5+.12&&Math.abs((q.x-x)*u+(q.z-z)*v)<length*.5+.35
 if((avatar&&inside(avatar))||(inside(camera)&&camera.y<H(x,z)+4.5))return
 // Approximate tyre centres measured from the imported mesh, including the third axle.
 const long=length>8,track=long?1.2:.99,front=long?2.7:1.83,rear=long?-2.5:-1.8
 const y=(side,along)=>H(x+v*side+u*along,z-u*side+v*along)
 const fl=y(track,front),fr=y(-track,front),bl=y(track,rear),br=y(-track,rear)
 const pitch=(fl+fr-bl-br)/(2*(front-rear)),roll=(fl+bl-fr-br)/(4*track)
 let center=(fl+fr+bl+br+Math.abs(fl+br-fr-bl))*.25-(front+rear)*.5*pitch
 if(long)center=Math.max(center,y(track,-1.3)-track*roll+1.3*pitch,y(-track,-1.3)+track*roll+1.3*pitch)
 node.position.set(x,center+.018,z)
 node.rotation.set(-Math.atan(pitch),Math.atan2(u,v),Math.atan(roll/Math.hypot(1,pitch)),'YXZ')
 node.visible=true
}

export function mainTraffic(H,avatar,world){
 let ready=false
 trafficModels().then(models=>{
 if(!models.length)return
 const {road,gate,office}=corridor()
 const fleet=[]
 // Stagger the two lanes so both don't pass the player at the same time on arrival.
 for(const dir of [-1,1]){
 for(let i=0;i<6;i++){
 const s=T.MathUtils.lerp(gate-dir*78,office-dir*48,i/5)+(dir<0?27:0)
 const car=truck(models[(i+(dir>0?0:3))%models.length])
 const mind=driver(fleet.length)
 if(world){
  car.key='route-'+dir+'-'+i
  car.life=resident(car.key,'Sopir truk','Jalan utama','Mengantar muatan',mind.name)
  const base=mind.pace
  car.life.sync=d=>{
   mind.experience=Math.min(5,d.counts.pass||0)
   mind.pace=base*Math.min(1.06,.8+.2*car.life.rate)-Math.min(.5,(d.counts.crash||0)*.1)
  }
  car.life.sync(car.life.data)
  resident(car.key+'-seat-0','Kernet','Jalan utama','Mendampingi sopir')
 }
 fleet.push({...car,mind,dir,s,kind:'truck'+(7+(i+(dir>0?0:3))%models.length),velocity:6.8})
 }
 }
 const negotiate=coordinator(fleet,road,world)
 let last=0
 animate.push((t,camera)=>{
 const dt=Math.max(0,Math.min(.1,t-last));last=t
 for(const car of fleet){
 if(car.taken)continue
 if(!world)car.s=T.MathUtils.euclideanModulo(car.s+car.dir*car.velocity*dt,road.length)
 place(car,road,H,camera.position,avatar,world,dt,t,negotiate)
 }
 })
 ready=true
 }).catch(error=>console.warn('Lalu lintas BUSSID tidak dapat dimuat',error))
 return ()=>ready
}
