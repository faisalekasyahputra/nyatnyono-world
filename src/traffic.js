import {resident} from './npc-memory.js'
import {driver,coordinator,passingPose,turns,mainRoad} from './giliran.mjs'
import {T,scene,group,animate} from './kit.js'
import {overlaps} from './contact.mjs'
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
// The vehicles of the village plan their own way, see lalu-lintas.js.
function villagePose(road,s,dir,width,halfAt){
 const car=width>1,span=car?1.71:.93,o=dir*Math.max(halfAt(s)/2,car?width/2+.2:0)
 const p=road.at(s,-o),a=road.at(s-dir*span,-o),b=road.at(s+dir*span,-o)
 const yaw=Math.atan2(b.x-a.x,b.z-a.z)
 return {x:(a.x+2*p.x+b.x)/4,z:(a.z+2*p.z+b.z)/4,u:Math.sin(yaw),v:Math.cos(yaw),yaw}
}
// The road is 3.5 to 5 m wide and a truck 2.5 m. A driver keeps to the asphalt
// alone, and moves over until the outer wheels run on the shoulder as soon as
// somebody comes the other way. Two trucks then pass with 0.6 m between them.
const aside=1.56
function meets(car,fleet,world,avatar,here,length){
 if(!world)for(const v of fleet)if(v.dir!==car.dir&&!v.taken){
  // Also across the seam, where the drive starts over.
  const d=T.MathUtils.euclideanModulo((v.s-car.s)*car.dir+14,length)-14
  if(d<62)return true
 }
 // Anybody else on the other half: the player, a parked car, a motorcycle.
 const other=q=>{
  const dx=q.x-here.x,dz=q.z-here.z,ahead=dx*here.u+dz*here.v,left=dx*here.v-dz*here.u+here.o
  return ahead>-9&&ahead<34&&left<.5&&left>-3.6
 }
 return !!avatar&&other(avatar)||!!world?.some(car.body||car,v=>!v.dir&&!v.traffic?.dir&&other(v))
}
// Move sideways while rolling. Creep over when both already stand still.
function steerAside(car,travel,dt,meeting,halfAt,avoid){
 if(car.pass){car.drift=0;return}
 // avoid: the way past something that stands still, see turns().
 const past=avoid!=null,goal=past?avoid:meeting?aside:Math.max(.35,Math.min(aside,halfAt(car.s)-1.45))
 const want=T.MathUtils.clamp((goal-car.o)*(past?.25:.2),past?-.2:-.12,past?.2:.12)
 car.drift+=T.MathUtils.clamp(want-car.drift,-(past?.05:.03)*travel,(past?.05:.03)*travel)
 car.o+=car.drift*travel
 if((meeting||past)&&car.velocity<.3)car.o+=T.MathUtils.clamp(goal-car.o,past?-.18*dt:0,.18*dt)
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
   // No room to turn beside the vehicle that pushed us. Slide away from it first.
   else for(const f of [.18*dt,-.18*dt]){
    const x=Math.cos(b.yaw)*f,z=-Math.sin(b.yaw)*f,sx=(car.shiftX||0)+x,sz=(car.shiftZ||0)+z
    if(Math.hypot(sx,sz)>2||world.brake(car,b.x+x,b.z+z,b.yaw,true))continue
    car.shiftX=sx;car.shiftZ=sz
    world.move(car,b.x+x,b.z+z,b.yaw,dt,t)
    break
   }
   return
  }
  car.recoverYaw=null
 }
 const turn=world&&mainRoad.turns.follow(car,{s:car.s,dir},car.size,t)
 const meeting=meets(car,fleet,world,avatar,lanePose(road,car.s,dir,car.o),road.length)||!!turn&&(mainRoad.turns.oncoming(car,t)||!!turn.hold||!!turn.back)
 const avoid=turn?.avoid,over=avoid!=null?avoid<.35:!!car.over&&!!(turn?.hold||turn?.back)
 if(over!==!!car.over){
  car.over=over
  if(!over)car.mind.experience=Math.min(5,car.mind.experience+1)
  world.talk?.(car,car.mind.name+' · '+(over?'Ada kendaraan berhenti, saya lewat pelan.':'Sudah lewat, silakan jalan.'),over?undefined:'pass')
 }
 const hold=world&&!turn.back&&negotiate(car,lane,dt)||!!turn?.hold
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
 if(world&&turn.back){
  // Back up at walking pace until the other driver has room.
  car.velocity=car.velocity>0?Math.max(0,car.velocity-7.5*dt):Math.max(-1.3,car.velocity-1.2*dt)
  const travel=Math.min(turn.back.left,Math.max(0,-car.velocity)*dt)
  const s=T.MathUtils.euclideanModulo(car.s-dir*travel,road.length),{o,drift}=car
  if(!car.pass)steerAside(car,0,dt,true,halfAt,avoid);if(avoid==null)car.drift*=Math.exp(-3*dt)
  const q=shifted(s),by=travel>0&&mainRoad.turns.behind(car,q)
  if(by){Object.assign(car,{o,drift,velocity:0});mainRoad.turns.backed(car,0,by,t)}
  else{car.s=s;pose=q;mainRoad.turns.backed(car,travel,null,t)}
  if(!turn.back)car.velocity=0
  world.move(car,pose.x,pose.z,pose.yaw,dt,t)
  if(car.body)return
 }else if(world){
  // Brake early, then check every small advance. A dropped frame or a
  // sharp turn must not let the rear corner sweep through another vehicle.
  let stop=hold||world.brake(car,pose.x,pose.z,pose.yaw),pace=car.pass||over?4:car.mind.pace
  // Right behind a parked car: move over on the spot, then drive on.
  if(turn.near&&car.velocity<.3&&Math.abs(avoid-car.o)>.3)stop=true
  // Beside a parked car in a bend, the look straight ahead sees that car. Creep
  // round it as long as the lane itself is free.
  if(stop&&!hold&&avoid!=null&&car.velocity<1&&Math.abs(avoid-car.o)<.3){
   const q=shifted(car.s+dir*.8)
   if(!world.brake(car,q.x,q.z,q.yaw,true)){stop=false;pace=.9}
  }
  car.velocity=T.MathUtils.clamp(car.velocity+dt*(stop?-7.5:2.8),0,pace)
  const travel=car.velocity*dt,n=Math.ceil(travel/.16)
  let refused=!n
  for(let i=0;i<n;i++){
   const s=T.MathUtils.euclideanModulo(car.s+dir*travel/n,road.length),{o,drift}=car
   steerAside(car,travel/n,0,meeting,halfAt,avoid)
   const q=shifted(s)
   // Start over at the other end only where there is room to arrive.
   const taken=Math.abs(s-car.s)>99&&[q,shifted(s+dir*length)].some(p=>world.some(car.body||car,v=>overlaps({x:p.x,z:p.z,yaw:p.yaw,width,length:length+3},v,.5)))
   if(taken||car.pass&&!world.clearLane(car,q)||world.brake(car,q.x,q.z,q.yaw,true)){Object.assign(car,{o,drift,velocity:0});car.turn.wish=q;refused=!i;break}
   car.s=s;pose=q
  }
  // Not a step forward: move over on the spot, also away from a car that touches us.
  // Straightening up as well would turn a corner into that car.
  if(refused&&(avoid!=null?Math.abs(avoid-car.o)>.01:meeting&&car.o<aside-.01)){
   const {o,drift}=car
   steerAside(car,0,dt,meeting,halfAt,avoid);if(avoid==null)car.drift*=Math.exp(-3*dt)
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
 if(world){
  const largest={truck:true,width:Math.max(...fleet.map(c=>c.width)),length:Math.max(...fleet.map(c=>c.length))}
  const pose=(s,dir,size)=>size.truck?lanePose(road,s,dir):villagePose(road,s,dir,size.width,halfAt)
  const lane=(s,dir,o)=>lanePose(road,s,dir,o),usual=(s,size)=>size.truck?aside:Math.max(halfAt(s)/2,size.width>1?size.width/2+.2:0)
  mainRoad.turns=turns({length:road.length,samples:road.samples,pose,lane,usual,largest,world,avatar})
  for(const car of fleet){
   car.size={truck:true,width:car.width,length:car.length}
   // Nobody starts inside a narrow stretch, nor on top of somebody else.
   while(mainRoad.turns.within(car.s)||fleet.some(v=>v!==car&&v.dir===car.dir&&Math.abs(v.s-car.s)<14))car.s=T.MathUtils.euclideanModulo(car.s-car.dir,road.length)
  }
 }
 const negotiate=coordinator(fleet,road,world)
 let last=0
 animate.push((t,camera)=>{
 const dt=Math.max(0,Math.min(.1,t-last));last=t
 for(const car of fleet){
 if(car.taken)continue
 if(!world){
  steerAside(car,car.velocity*dt,dt,meets(car,fleet,null,null,null,road.length),halfAt)
  car.s=T.MathUtils.euclideanModulo(car.s+car.dir*car.velocity*dt,road.length)
 }
 place(car,road,H,camera.position,avatar,world,dt,t,negotiate,fleet,halfAt)
 }
 })
 ready=true
 }).catch(error=>console.warn('Lalu lintas BUSSID tidak dapat dimuat',error))
 return ()=>ready
}
