import {resident} from './npc-memory.js'
import {driver,coordinator,passingPose} from './giliran.mjs'
import {T,scene,group,animate} from './kit.js'
import {approachRoute,trace} from './lintasan.js'
import {trafficModels} from './bussid.js'
import {widthAt} from './lebar.js'
import data from './map.json'

// Extend the tour at both ends, staying on the main road past the mosque junction.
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
 // Distances of the measured widths count from the start of the guided walk.
 const shift=approach.nodes[start]-road.nodes[east.length-1]
 const halfAt=s=>widthAt(Math.min(s+shift,2850))/2
 return {road,gate,office,halfAt}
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
function lanePose(road,s,dir,o=aside){
 const p=road.at(s)
 const a=road.at(s-3.6),b=road.at(s+3.6),span=Math.hypot(b.x-a.x,b.z-a.z)
 const u=dir*(b.x-a.x)/span,v=dir*(b.z-a.z)/span
 const x=(a.x+2*p.x+b.x)*.25+o*v,z=(a.z+2*p.z+b.z)*.25-o*u
 return {x,z,u,v,o,yaw:Math.atan2(u,v)}
}
// The road is 3.5 to 5 m wide and a truck 2.5 m. A driver keeps to the asphalt
// alone, and moves over until the outer wheels run on the shoulder as soon as
// somebody comes the other way. Two trucks then pass with 0.6 m between them.
const aside=1.56
function meets(car,fleet,world,avatar,here){
 for(const v of fleet)if(v.dir!==car.dir&&!v.taken){
  const d=(v.s-car.s)*car.dir
  if(d>-14&&d<62)return true
 }
 // Anybody else on the other half: the player, a parked car, a motorcycle.
 const other=q=>{
  const dx=q.x-here.x,dz=q.z-here.z,ahead=dx*here.u+dz*here.v,left=dx*here.v-dz*here.u+here.o
  return ahead>-9&&ahead<34&&left<.5&&left>-3.6
 }
 return !!avatar&&other(avatar)||!!world?.some(car.body||car,v=>!v.dir&&!v.traffic?.dir&&other(v))
}
// Move sideways while rolling. Creep over when both already stand still.
function steerAside(car,travel,dt,meeting,halfAt){
 if(car.pass){car.drift=0;return}
 const goal=meeting?aside:Math.max(.35,Math.min(aside,halfAt(car.s)-1.45))
 const want=T.MathUtils.clamp((goal-car.o)*.2,-.12,.12)
 car.drift+=T.MathUtils.clamp(want-car.drift,-.03*travel,.03*travel)
 car.o+=car.drift*travel
 if(meeting&&car.velocity<.3)car.o+=Math.min(.18*dt,Math.max(0,goal-car.o))
}
function place(car,road,H,camera,avatar,world,dt,t,negotiate,fleet,halfAt){
 const {node,length,width,dir}=car
 node.visible=false
 const lane=s=>{
  const p=lanePose(road,s,dir,car.o)
  p.yaw+=Math.atan(car.drift);p.u=Math.sin(p.yaw);p.v=Math.cos(p.yaw)
  return p
 }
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
 const meeting=meets(car,fleet,world,avatar,lanePose(road,car.s,dir,car.o))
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
   const s=T.MathUtils.euclideanModulo(car.s+dir*travel/n,road.length),{o,drift}=car
   steerAside(car,travel/n,0,meeting,halfAt)
   const q=shifted(s)
   if(car.pass&&!world.clearLane(car,q)||world.brake(car,q.x,q.z,q.yaw,true)){Object.assign(car,{o,drift,velocity:0});break}
   car.s=s;pose=q
  }
  if(!n&&meeting&&car.o<aside-.01){
   const {o,drift}=car
   steerAside(car,0,dt,meeting,halfAt);car.drift*=Math.exp(-3*dt)
   const q=shifted(car.s)
   if(world.brake(car,q.x,q.z,q.yaw,true))Object.assign(car,{o,drift});else pose=q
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
 const {road,gate,office,halfAt}=corridor()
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
 fleet.push({...car,mind,dir,s,o:aside,drift:0,kind:'truck'+(7+(i+(dir>0?0:3))%models.length),velocity:6.8})
 }
 }
 const negotiate=coordinator(fleet,road,world)
 let last=0
 animate.push((t,camera)=>{
 const dt=Math.max(0,Math.min(.1,t-last));last=t
 for(const car of fleet){
 if(car.taken)continue
 if(!world){
  steerAside(car,car.velocity*dt,dt,meets(car,fleet),halfAt)
  car.s=T.MathUtils.euclideanModulo(car.s+car.dir*car.velocity*dt,road.length)
 }
 place(car,road,H,camera.position,avatar,world,dt,t,negotiate,fleet,halfAt)
 }
 })
 ready=true
 }).catch(error=>console.warn('Lalu lintas BUSSID tidak dapat dimuat',error))
 return ()=>ready
}
