import {react} from './expression.js'
import {remember} from './npc-memory.js'
import {onEdge} from './tumble.mjs'
import {pushPhysics} from './push.mjs'
import {impactAt} from './impact.js'
import {dent} from './dents.js'
import {spill} from './fall.js'
import {crashSound} from './crash-sound.js'
import {touches,overlaps,blocks} from './contact.mjs'
import {streetFleet,populate} from './street-fleet.js'
import {makeCar,doorPoint,contains,alignCar,entry,driveStep,carCamera,overlook,fits,spots} from './cars.js'
import {fleetNames} from './bussid.js'
import {T,scene,group,V,PI,sin,cos} from './kit.js'
import {floor,inside} from './warga.js'
import {data,elevation} from './geo.js'
import {coversRoad} from './roadside.js'
import {rideBike,localBike} from './ride-bike.js'
import {armada,motorcycles,mpvs,painted} from './armada.js'
import {rider} from './rider.js'
import {el} from './registry-ui.js'
import {settings} from './setelan.js'
const {clamp,smoothstep,lerp,damp}=T.MathUtils
const angle=a=>Math.atan2(sin(a),cos(a))
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

const names={beat:'Honda BeAT',vespa:'Vespa',l300:'L300 Starwagon',...armada}
const vehicleName=b=>b.truck?'Truk '+fleetNames[+b.kind.slice(5)]:b.bus?'Bus '+fleetNames[Number(b.kind.slice(3))||0]:names[b.kind]
const step=1/90
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const still=()=>reduce.matches||!settings.goyang
// Motorcycle stand on the verge in front of the ojek shelter. Getting on or off
// here never blocks the lane.
const office={x:190.4,z:-131.4,yaw:-1.15}
const turn=-Math.atan2(48,67.8)
const parking={x:202.9-12.25*cos(turn)+1.93*sin(turn),z:-249.6+12.25*sin(turn)+1.93*cos(turn),yaw:turn+1.11}
function offset(p,x,z){
 return {x:p.x+cos(p.yaw)*x+sin(p.yaw)*z,z:p.z-sin(p.yaw)*x+cos(p.yaw)*z}
}
function roadHeading(p,heading){
 let r=7
 for(const [,type,points] of data.ways){
 if(!['residential','service','tertiary','unclassified'].includes(type))continue
 for(let i=1;i<points.length;i++){
 const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
 const u=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1),0,1)
 const d=Math.hypot(p.x-x-dx*u,p.z-z-dz*u)
 if(d>=r)continue
 r=d;const a=Math.atan2(dx,dz)
 heading=a+(cos(a-heading)<0?PI:0)
 }
 }
 return heading
}

export function scooters({camera:worldCamera,actor,position,hit,sight,eaves,clear,onFoot,shadow}){
 const rig=rider(actor),cars=[],cache=new Map(),bikes=[],held=new Set()
 let active=null,side=1,progress=0,phase='',pool=0,freeYaw=0,tilt=0,zoom=4.35,pov=false,follow=0
 let walkingBlend=1,timeout,serial=0,camBlend=1,camFrom=V(),rotFrom=new T.Quaternion(),fovFrom=56
 const sound=crashSound(worldCamera,el('crashSound'))
 const fall=spill({actor,rig,hit,occupied,sound:sound.hit,reduce})
 let steering=0,braking=false,scrape=0
 const pillion=el('pillion')
 function choosePassenger(enabled){
  pillion.setAttribute('aria-pressed',String(enabled))
  pillion.textContent=enabled?'Motor · Bonceng sekali':'Motor · Sendiri'
 }
 pillion.onclick=()=>{choosePassenger(pillion.getAttribute('aria-pressed')!=='true');notice(pillion.textContent)}
 const gas=el('gas'),brake=el('brake')
 function notice(msg){
 clearTimeout(timeout);el('rideNote').textContent=msg;el('rideNote').hidden=false
 timeout=setTimeout(()=>el('rideNote').hidden=true,2550)
 }
 function capture(b){
 const release=()=>{held.delete(b.id);b.classList.remove('held')}
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(b.id);b.classList.add('held')}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=release
 b.oncontextmenu=e=>e.preventDefault()
 }
 capture(gas);capture(brake)
 function stopInput(){
 stopPedals()
 sound.clear()
 if(active)active.speed=0
 }
 function occupied(p,except,margin=.56){
 return fleet.some(except,v=>touches(p,v,margin))
 }
 occupied.vehicle=(b,p)=>fleet.some(b,v=>overlaps(b,v,.045,p))
 // While driving, a vehicle which already touches another one may still leave it.
 const rolling=(...a)=>occupied(...a)
 rolling.vehicle=(b,p)=>fleet.some(b,v=>blocks(b,v,.045,p))
 function valid(p,b,terrainOnly=false,space=occupied){
 if(!terrainOnly&&space.vehicle(b,p))return false
 const q=inside(p.x,p.z)
 if(Math.abs(q.x)<8.6&&Math.abs(q.z)<6)return false
 const y=floor(p.x,p.z)
 for(const z of [-b.length*.44,0,b.length*.44]){
 for(const x of [-.2,.2]){
 const pt=offset(p,x,z)
 if(hit(pt.x,pt.z))return false
 const rise=floor(pt.x,pt.z)-y
 if(Math.abs(rise)>.41){
 // Subtract the grade, retaining raised steps. Off the road, ground steeper than
 // 45 degrees is a bank too. Anything gentler would be a wall nobody can see.
 const terrain=elevation(pt.x,pt.z)-elevation(p.x,p.z)
 if(Math.abs(rise-terrain)>.41||Math.abs(rise)>Math.abs(z)&&!coversRoad(p.x,p.z,0))return false
 }
 }
 }
 return true
 }
 function sideFor(p,b,preferred){
 for(const s of [preferred,-preferred]){
 const q=offset(p,.84*s,0)
 if(!hit(q.x,q.z)&&!occupied(q,b)&&Math.abs(floor(q.x,q.z)-floor(p.x,p.z))<.24)return s
 }
 return 0
 }
 function align(b){
 if(b.car)return alignCar(b)
 const back=b.kind==='vespa'?-.60512:-b.wheelbase*.5
 const y=z=>{const p=offset(b,0,z);return floor(p.x,p.z)}
 const rear=y(back),slope=(y(back+b.wheelbase)-rear)/b.wheelbase
 b.grade=Math.atan(slope)
 b.node.position.set(b.x,rear-back*slope+.023,b.z)
 b.node.rotation.set(-b.grade,b.yaw,b.lean,'YXZ')
 onEdge(b)
 b.spin(b.roll,b.steer,b.speed)
 }
 const fleet=streetFleet({cars,bikes,align,position,notice,driving:()=>active,hit,fall,
  coast:dt=>{
   const driving=phase==='drive'||phase==='stop'
   if(!driving)for(let left=dt;left>0;left-=step)pushes.tick(Math.min(step,left),active)
   sound.motion(dt,driving?active:null,steering,braking,scrape,pushes.sliding)
  },
  stepping:()=>phase==='exit'?(active.car?active.entry.ground:offset(active,.84*side,0)):null})
 const terrainOnly={vehicle:()=>false}
 const pushes=pushPhysics(fleet,(v,q)=>v.car?fits(v,q,hit,terrainOnly):valid(q,v,true),align,(type,v,power)=>sound.hit(type,v.node.position,power))
 let handoff=0,elapsed=0,passengerView=false,impact=0,lastBump=-2
 const garage=Object.fromEntries(['beat','vespa'].map(kind=>[kind,(async()=>{
 const bike=await rideBike(kind)
 const node=group(scene);node.add(bike.model)
 const b={...bike,kind,node,roll:0,steer:0,lean:0,speed:0,...(kind==='vespa'?parking:{x:189.8,z:-140.7,yaw:1.99647})}
 populate(b)
 if(!valid(b,b))Object.assign(b,kind==='beat'?{x:188.3,z:-140.3,yaw:1.99647}:parking)
 bikes.push(b);align(b)
 return true
 })().catch(e=>{console.error('Motor',e);return false})]))
 const ready=Promise.all(Object.values(garage)).then(list=>list.every(Boolean))
 // On the web a model may still be on its way. Say so instead of ignoring the button.
 async function arrive(id,model){
  const tell=()=>{if(id===serial)notice('Kendaraan sedang dimuat…')}
  const soon=setTimeout(tell,350),again=setInterval(tell,2400)
  try{return await model}
  catch(e){console.error('Kendaraan',e);return null}
  finally{clearTimeout(soon);clearInterval(again)}
 }
 function ownBike(kind){
  const existing=bikes.find(m=>!m.street&&m.kind===kind)
  if(existing||!motorcycles[kind])return existing
  const bike=localBike(kind),node=new T.Group()
  node.add(bike.model)
  return populate({...bike,node,kind,...office,roll:0,steer:0,lean:0,speed:0})
 }
 function placeBike(b,p){
  if(!bikes.includes(b)){bikes.push(b);scene.add(b.node)}
  Object.assign(b,{x:p.x,z:p.z,yaw:p.yaw})
  align(b)
 }
 function loadCar(kind){
 if(!cache.has(kind))cache.set(kind,makeCar(kind).then(b=>populate(b)).catch(e=>{console.error(kind,e);cache.delete(kind);return null}))
 return cache.get(kind)
 }
 function park(b,departure){
  if(b.mpv){
   const center=departure||position,yaw=departure?.yaw??roadHeading(center,b.yaw)
   const points=departure?[departure]:[]
   for(const d of [0,3,-3,6,-6,10,-10])for(const x of [0,1.4,-1.4,3,-3]){
    points.push({...offset({...center,yaw},x,d),yaw})
   }
   const previous={x:b.x,z:b.z,yaw:b.yaw}
   for(const p of points){
    if(!fits(b,p,hit,occupied))continue
    Object.assign(b,p);alignCar(b)
    if(!entry(b,hit,occupied))continue
    if(!cars.includes(b)){cars.push(b);scene.add(b.node)}
    return true
   }
   Object.assign(b,previous);alignCar(b)
   return false
  }
 const old=cars.find(c=>!c.street&&!c.mpv&&(c.bus||c.truck)===(b.bus||b.truck))
 if(old===b)return true
 if(old){scene.remove(old.node);cars.splice(cars.indexOf(old),1)}
 // Use the usual place, or the next free one when it is taken.
 const home={x:b.x,z:b.z,yaw:b.yaw}
 for(const p of [home,...spots[b.bus||b.truck?'bus':'l300'].map(([x,z,yaw])=>({x,z,yaw}))]){
  if(!fits(b,p,hit,occupied))continue
  Object.assign(b,p);alignCar(b)
  if(!entry(b,hit,occupied))continue
  cars.push(b);scene.add(b.node)
  return true
 }
 Object.assign(b,home);alignCar(b)
 if(old){cars.push(old);scene.add(old.node)}
 return false
 }
 const parked=Promise.all(['l300','bus'].map(loadCar)).then(list=>{
 for(const b of list)if(b)park(b)
 })
 function setPhase(value){
 phase=value
 if(value==='drive'){lastBump=-2;active.driven=true}
 if(value==='exit'||value==='take'||value==='mount')el('rideNote').hidden=true
 impact=0
 passengerView=false
 el('speedDial').disabled=value!=='drive'
 el('speedDial').setAttribute('aria-pressed','false')
 document.body.dataset.ride=value
 document.body.classList.toggle('riding',!!value)
 el('dismount').disabled=value!=='drive'
 el('rideCamera').disabled=value!=='drive'
 el('rideChooser').hidden=!!value
 pillion.hidden=!!value
 document.body.classList.toggle('drivingCar',!!active?.car)
 el('rideStatus').textContent=value==='take'?(active.car?'Tarik sopir':'Ambil alih'):value==='mount'?(active.car?'Masuk kabin':'Naik motor'):value==='exit'?(active.car?'Keluar kabin':'Turun motor'):value==='stop'?'Mengerem':active?(active.bus?'Bus':active.truck?'Truk':vehicleName(active)):''
 if(value==='fall')el('rideStatus').textContent='Terjatuh'
 if(value==='drive')el('rideStatus').textContent+=(active.car?' · '+active.people.count+' org':active.pillion?' · +1':'')
 }
 function end(){
 walkingBlend=1
 document.body.classList.remove('ridePov')
 serial++
 if(!active)return
 fall.cancel()
 stopInput()
 active.steer=active.lean=0;align(active)
 if(active.car){active.door(0);active.cabin(false);active.mirror.show(false)}
 if(phase==='take')fleet.handover(active,1)
 if(!active.evacuating)for(const r of active.riders||[])r.onBoard=false
 active.people.update(elapsed,active.car?1:0)
 active=null;rig.reset()
 actor.pivot.rotation.set(0,0,0,'YXZ')
 actor.pivot.visible=true
 setPhase('')
 }
 function nearby(){
 if(active)return null
 const near=cars.filter(b=>!b.tumble&&Math.abs(b.speed)<.15&&!contains(b,position,.05)&&
  gap(doorPoint(b),position)<.88)
  .sort((a,b)=>gap(doorPoint(a),position)-gap(doorPoint(b),position))[0]
 const bike=bikes.filter(b=>!b.tumble&&Math.abs(b.speed)<.15&&gap(b,position)<1.18).sort((a,b)=>gap(a,position)-gap(b,position))[0]
 if(!near||bike&&gap(bike,position)<gap(doorPoint(near),position))return bike
 return near
 }
 function blendFrom(camera){
 camFrom.copy(camera.position);rotFrom.copy(camera.quaternion);fovFrom=camera.fov
 camBlend=reduce.matches?1:0
 }
 async function mount(kind,heading,camera,here=false,start=false,departure=null){
 if(active)return
 const id=++serial
 const selected=here?nearby():null
 if(here&&selected?.kind!==kind)return
 if(mpvs[kind]||kind==='l300'||kind.startsWith('bus')||kind.startsWith('truck')){
 await arrive(id,parked)
 const b=selected||await arrive(id,loadCar(kind))
 if(id!==serial||active)return
 if(!b)return notice('Kendaraan belum bisa dimuat')
 if(b.tumble)return notice('Tunggu kendaraan stabil')
 if(!selected&&!park(b,departure||(start?office:null)))return notice('Tempat parkir kendaraan terhalang')
 const landing=entry(b,hit,occupied)
 if(!landing)return notice('Pintu sopir terhalang')
 clear()
 const staffed=b.staffed
 if(staffed)fleet.take(b)
 b.entry=landing;walkingBlend=1;active=b;follow=b.yaw
 position.x=b.x;position.z=b.z
 pool=progress=freeYaw=tilt=0;zoom=b.bus||b.truck?Math.max(8.2,b.length+1.8):7.1;pov=false
 el('rideCamera').textContent='Kabin'
 el('dismount').textContent='Keluar'
 el('rideNote').hidden=true
 handoff=0;setPhase(staffed?'take':'mount');blendFrom(camera)
 if(!here)camBlend=1
 return
 }
 const loaded=await arrive(id,garage[kind]||painted.then(()=>garage.beat))
 if(id!==serial||active)return
 if(!loaded&&!selected){notice('Motor belum bisa dimuat');return}
 const b=selected||ownBike(kind)
 if(!b)return
 if(b.tumble)return notice('Tunggu motor stabil')
 let place=null
 const test=(p,s)=>{
 if(!valid(p,b))return false
 const chosen=sideFor(p,b,s)
 if(!chosen)return false
 side=chosen;place=p;return true
 }
 if(here){
 const rel=(position.x-b.x)*cos(b.yaw)-(position.z-b.z)*sin(b.yaw)
 test(b,rel>0?1:-1)
 if(!place){
  const a=roadHeading(b,b.yaw)
  outer:for(const r of [1.6,2.7,4,6,8])for(let i=0;i<16;i++){
   const t=i*PI/8,p={x:b.x+r*sin(t),z:b.z+r*cos(t),yaw:a}
   if(test(p,1)){notice('Motor dituntun ke tempat lapang');break outer}
  }
 }
 }else{
 if(departure)test(departure,1)
 if(start&&!place)test(office,1)
 const nearOffice=gap(position,office)<12
 if(!place&&nearOffice)test(office,1)
 if(!place){
 const a=roadHeading(position,heading)
 outer:for(const delta of [0,PI,PI/2,-PI/2])for(const d of [0,1.25,-1.25,2.5])for(const s of [1,-1]){
 const yaw=a+delta
 const p={...offset({...position,yaw},-.84*s,d),yaw}
 if(test(p,s))break outer
 }
 }
 }
 if(!place){
  const anchor=start?office:position
  const a=roadHeading(anchor,heading)
  outer:for(const r of [2.5,4,6,8,11,14])for(let i=0;i<20;i++){
   const t=a+i*PI/10
   if(test({x:anchor.x+r*sin(t),z:anchor.z+r*cos(t),yaw:a},1))break outer
  }
 }
 if(!place){notice('Keluar ke jalan untuk naik motor');return}
 clear()
 walkingBlend=1
 fall.hideGuest()
 b.pillion=pillion.getAttribute('aria-pressed')==='true'
 choosePassenger(false)
 active=b;placeBike(b,place)
 position.x=b.x;position.z=b.z
 follow=b.yaw;pool=progress=freeYaw=tilt=0;zoom=4.35;pov=false
 el('rideCamera').textContent='POV'
 el('dismount').textContent='Turun'
 el('rideNote').hidden=true
 if(b.staffed){
  b.side=side;b.entry={ground:offset(b,.84*side,0)}
  fleet.take(b);handoff=0;setPhase('take')
 }else setPhase('mount')
 blendFrom(camera)
 if(start||gap(camFrom,b.node.position)>13)camBlend=1
 }
 function dismount(camera){
 if(phase!=='drive')return
 stopPedals()
 if(Math.abs(active.speed)>.1){setPhase('stop');return}
 exit(camera)
 }
 function stopPedals(){held.clear();gas.classList.remove('held');brake.classList.remove('held')}
 function exit(camera){
 if(active.car){
 active.speed=0
 const landing=entry(active,hit,occupied)
 if(!landing){setPhase('drive');notice('Pintu sopir terhalang. Geser kendaraan dulu.');return}
 active.entry=landing
 freeYaw=tilt=0;follow=active.yaw
 if(pov){pov=false;document.body.classList.remove('ridePov');camBlend=1}
 setPhase('exit');return
 }
 const s=sideFor(active,active,side)
 active.speed=0
 if(!s){setPhase('drive');notice('Geser motor ke tempat yang lebih lapang');return}
 side=s;freeYaw=tilt=0;follow=active.yaw
 if(pov){pov=false;document.body.classList.remove('ridePov');blendFrom(camera)}
 setPhase('exit')
 }
 function lookInside(){
 if(phase!=='drive')return
 passengerView=!passengerView
 el('speedDial').setAttribute('aria-pressed',String(passengerView))
 el('rideCamera').textContent=passengerView?'Kembali':pov?'Ikuti':active.car?'Kabin':'POV'
 freeYaw=tilt=0
 }
 el('speedDial').onclick=lookInside
 function switchCamera(){
 if(passengerView)return lookInside()
 if(phase!=='drive')return
 pov=!pov;document.body.classList.toggle('ridePov',pov);freeYaw=tilt=0;follow=active.yaw
 el('rideCamera').textContent=pov?'Ikuti':active.car?'Kabin':'POV'
 // A direct cut avoids travelling through the rider's head.
 camBlend=1
 }
 let contact
 let waited=-9
 // The driver brakes for whoever is in the way, and never rides into them.
 function simulate(b,accel,steer,braking){
 const {x,z,yaw,roll}=b,way=fleet.inWay(b,Math.abs(b.speed)>.05?b.speed:accel)
 if(way&&accel&&Math.abs(b.speed)<.3&&elapsed-waited>6){waited=elapsed;notice('Ada warga di depan · Tunggu ia menepi')}
 const bump=advance(b,way&&Math.abs(b.speed)<.05?0:accel,steer,braking||way)
 if(fleet.ranInto(b,{x,z,yaw}))Object.assign(b,{x,z,yaw,roll,speed:0})
 return bump
 }
 function advance(b,accel,steer,braking){
 pushes.tick(step,b)
 if(b.evacuating&&Math.abs(accel)>.1)b.evacuating.depart=true
 if(b.exitLocked){b.speed=0;return 0}
 contact=null
 const struck=(p,speed)=>{
  if(Math.abs(speed)<=.8&&!rolling.vehicle(b,p))return
  contact=impactAt(b,p,speed,fleet,hit)
  if(pushes.strike(b,p,contact,step))return
  if(Math.abs(speed)<=.8)return
  // Keep tangential motion on a scrape, never pushing through the obstacle.
  if(Math.abs(contact.side)<.72)return
  const {n}=contact,dx=p.x-b.x,dz=p.z-b.z,along=dx*n.x+dz*n.z
  const q={x:p.x-n.x*along*1.06,z:p.z-n.z*along*1.06,yaw:b.yaw}
  if(b.car?fits(b,q,hit,rolling):valid(q,b,false,rolling)){
   Object.assign(b,q)
   b.speed=speed*(.97-.15*(1-Math.abs(contact.side)))
  }
 }
 if(b.car)return driveStep(b,step,accel,steer,braking,hit,rolling,struck)
 const old=b.speed
 const oppose=old*accel<0
 const power=braking?10:oppose?7:Math.abs(accel)>.06?0:1.75+Math.abs(old)*.14
 if(power)b.speed=Math.sign(old)*Math.max(0,Math.abs(old)-power*step)
 else b.speed=clamp(old+step*(accel*(accel<0?2.2:4.65)-old*.18-2.7*sin(b.grade)),-2.1,b.kind==='vespa'?11.1:13.9)
 const v=(old+b.speed)*.5
 const target=steer*.58/(1+.033*v*v)
 b.steer=damp(b.steer,target,10,step)
 b.lean=damp(b.lean,clamp(-.67*Math.atan(v*v*Math.tan(b.steer)/(9.81*b.wheelbase)),-.33,.33),7,step)
 const ds=v*step,da=ds*Math.tan(b.steer)/b.wheelbase
 if(!ds)return
 const mid=b.yaw+da*.5
 // The bicycle model advances its rear axle. Return to the mesh centre for collisions.
 const p={x:b.x+ds*sin(mid)+.5*b.wheelbase*(sin(b.yaw+da)-sin(b.yaw)),
 z:b.z+ds*cos(mid)+.5*b.wheelbase*(cos(b.yaw+da)-cos(b.yaw)),yaw:b.yaw+da}
 if(!valid(p,b,false,rolling)){
  b.speed=0;struck(p,v)
  // Wedged and nearly at rest, the rider still walks the bike round on its feet.
  if(steer&&Math.abs(v)<.8&&!contact?.pushed)for(const z of [0,.6,-.6]){
   const yaw=b.yaw+Math.sign(steer*v)*.8*step
   const q={x:b.x+z*(sin(b.yaw)-sin(yaw)),z:b.z+z*(cos(b.yaw)-cos(yaw)),yaw}
   if(valid(q,b,false,rolling)){Object.assign(b,q);break}
  }
  return Math.abs(v)
 }
 Object.assign(b,p);b.roll+=ds/b.radius
 }

 function cameraRig(b,camera,dt,dragging){
 const speed=Math.abs(b.speed),mobile=camera.aspect<1
 if(!dragging&&speed>1)freeYaw=damp(freeYaw,0,3.2,dt)
 follow+=angle(b.yaw-follow)*(1-Math.exp(-dt*9))
 let fov
 if(passengerView){
 const from=b.mpv?V(-.14,b.eyes[1]+.064,.265):b.truck?V(b.seat[0]+.06,b.eyes[1],b.seat[2]+.21):
 b.bus?V(0,b.sill+1.82,b.doorZ-.29):
 b.car?V(0,1.61,1.47):V(1.6,1.42,1.5)
 const to=b.mpv?V(-b.seat[0],b.eyes[1]-.082,b.seat[2]):b.truck?V(-b.seat[0],b.eyes[1]-.145,b.seat[2]):
 b.bus?V(0,from.y-.3,-1.9):b.car?V(0,1.34,-.65):V(0,1.13,-.25)
 camera.position.copy(from.applyQuaternion(b.node.quaternion).add(b.node.position))
 camera.lookAt(to.applyQuaternion(b.node.quaternion).add(b.node.position))
 camera.rotateY(freeYaw);camera.rotateX(-tilt)
 fov=mobile?97:77
 }else if(b.car)fov=carCamera(b,camera,{progress,pov,follow,freeYaw,tilt,zoom,sight,eaves,reduce:still(),dt})
 else if(pov){
 const [,,seatZ]=b.seat
 const eyes=V(0,b.seat[1]+.787,seatZ+.056)
 if(!still())eyes.y+=.004*Math.min(1,speed*.15)*sin(b.roll*1.8)
 camera.position.copy(eyes.applyQuaternion(b.node.quaternion).add(b.node.position))
 const pitch=(b.kind==='vespa'?.425:.37)+tilt-b.grade
 camera.rotation.set(-pitch,b.yaw+PI+freeYaw,-b.lean*.38,'YXZ')
 fov=(mobile?92:79)+(still()?0:speed*.42)
 }else{
 const orbit=reduce.matches?0:side*1.03*(1-smoothstep(progress,.3,1))
 const a=follow+PI+freeYaw-orbit
 const d=zoom+(mobile?.55:0)-.84*(1-progress)
 const base=clamp(.217+tilt-.65*b.grade,.055,.92)
 const target=b.node.position.clone().add(V(0,1.02,0))
 const reach=(lift,swing)=>{
  const e=Math.min(1.35,base+lift)
  for(let t=.45;t<d;t+=.16){
   const x=b.x+t*sin(a+swing)*cos(e),z=b.z+t*cos(a+swing)*cos(e),y=target.y+t*sin(e),ground=floor(x,z)
   if(sight(x,z)||ground>y-.25||y>ground+2.5&&eaves(x,z))return Math.max(.65,t-.18)
  }
  return d
 }
 const radius=overlook(b,reach,Math.min(d,2.9),dt),elevation=Math.min(1.35,base+b.climb),round=a+b.swing
 // Too close to show the rider without looking into the backpack.
 if(radius<1.05)actor.pivot.visible=false
 camera.position.copy(target).addScaledVector(V(sin(round)*cos(elevation),sin(elevation),cos(round)*cos(elevation)),radius)
 camera.position.y+=.37
 camera.lookAt(target)
 camera.rotateZ(-b.lean*.14)
 fov=(mobile?70:55)+(still()?0:speed*.54)
 }
 if(camBlend<1){
 camBlend=Math.min(1,camBlend+dt*2.65)
 const f=smoothstep(camBlend,0,1)
 camera.position.lerp(camFrom,1-f);camera.quaternion.slerp(rotFrom,1-f);fov=lerp(fovFrom,fov,f)
 }
 if(!pov&&!passengerView)fov+=settings.pandang
 if(Math.abs(camera.fov-fov)>.02){camera.fov=fov;camera.updateProjectionMatrix()}
 }
 function frame(dt,camera,keys,joyX,joyY,dragging){
 const b=active
 elapsed+=dt
 if(phase==='take'){
  handoff=Math.min(1,handoff+dt/(reduce.matches?.25:b.car?2.65:2.05))
  actor.pivot.visible=!!b.car
  if(b.car){
   actor.pivot.position.copy(b.node.position)
   actor.pivot.quaternion.copy(b.node.quaternion)
   b.people.update(elapsed,0)
  }
  fleet.handover(b,handoff,rig)
  shadow.visible=false
  cameraRig(b,camera,dt,dragging)
  if(handoff===1){progress=b.car?.33:0;setPhase('mount')}
  return
 }
 if(phase==='mount'||phase==='exit'){
 const up=phase==='mount'
 progress=clamp(progress+(up?1:-1)*dt/(reduce.matches?.22:b.car?(b.bus?2.95:2.65):1.38),0,1)
 if(progress>=1&&up){
  setPhase('drive')
  if(b.car||b.pillion)for(const r of b.riders){r.onBoard=true;remember(r,'ride','Berangkat bersama pemain')}
 }
 else if(!up&&progress===0){
 const landing=b.car?b.entry.ground:offset(b,.84*side,0)
 Object.assign(position,landing)
 const facing=exitFacing(b,landing)
 end();blendFrom(camera);walkingBlend=camBlend
 onFoot(facing);return
 }
 }
 if(phase==='drive'&&b.car){
  const label=b.exitLocked?'Penumpang turun':b.bus?'Bus':b.truck?'Truk':vehicleName(b)
  const status=label+' · '+b.people.count+' org'
  if(el('rideStatus').textContent!==status)el('rideStatus').textContent=status
 }
 if(phase==='drive'||phase==='stop'){
 const accel=clamp(Number(keys.has('KeyW')||held.has('gas'))-Number(keys.has('KeyS'))-joyY,-1,1)
 steering=clamp(keys.has('KeyA')-keys.has('KeyD')-joyX,-1,1)
 const brake=phase==='stop'||keys.has('Space')||held.has('brake')
 braking=brake||accel*b.speed<0&&Math.abs(accel)>=.75
 scrape=0
 pool+=dt
 while(pool>=step){
 const bump=simulate(b,Math.abs(accel)<.11?0:accel,Math.abs(steering)<.08?0:steering,brake)
 // Keep tangential contact audible between the debounced chassis hits.
 if(bump>.8&&contact)scrape=Math.max(scrape,contact.scrape)
 if(bump>.8&&contact&&elapsed-lastBump>.45){
  const event=contact
  lastBump=elapsed;event.force*=.8
  impact=Math.min(.65,event.force/10)
  event.y=floor(event.x,event.z)+(b.car?.78:.52)
  sound.hit(b.car?'car':'bike',event,event.force)
  if(event.force>=2){
   react(actor.pivot.life,3,1.3)
   if(b.car||b.pillion)for(const r of b.riders)remember(r,'crash',!b.car&&event.force>=7?'Terjatuh dari motor':'Mengalami benturan saat berkendara')
   const other=event.other
   if(other?.staffed||other?.life)remember(other.driverLife||other.life,'crash','Kendaraan tersenggol pemain')
   if(other?.car)for(const r of other.riders||[])remember(r,'crash','Kendaraan tersenggol pemain')
  }
  dent(b,event)
  if(event.other?.car)dent(event.other,event,true)
  if(!b.car&&event.force>=7){
   b.speed=0;stopPedals();pool=0;pov=false;document.body.classList.remove('ridePov')
   align(b);setPhase('fall');fall.start(b,event,camera)
   el('kmh').textContent='00';el('driveGear').textContent='N'
   notice('Terjatuh · Bangun sebentar lagi')
   break
  }
  if(phase==='drive')notice(event.pushed?'Kendaraan terdorong':b.speed?'Terserempet · Jaga jarak':accel<0?'Terhalang di belakang · Maju perlahan':'Terhalang · Mundur sambil belok')
 }
 pool-=step
 }
 if(phase==='stop'&&Math.abs(b.speed)<.08)exit(camera)
 }
 if(phase==='fall'){
  shadow.visible=false;actor.pivot.visible=true
  const p=fall.frame(b,dt,camera)
  if(p){
   const landing=sideFor(b,b,side)
   if(landing&&(occupied(p,null,.31)||hit(p.x,p.z)))Object.assign(p,offset(b,.84*landing,0))
   Object.assign(position,p)
   end();blendFrom(camera);walkingBlend=camBlend
   onFoot(Math.atan2(b.x-p.x,b.z-p.z))
   notice('Sudah bisa jalan · Tekan T untuk naik motor')
  }
  return
 }
 if(phase==='exit'){b.lean=damp(b.lean,0,9,dt);b.steer=damp(b.steer,0,10,dt)}
 position.x=b.x;position.z=b.z;align(b)
 shadow.visible=false;actor.pivot.visible=true
 actor.pivot.position.copy(b.node.position)
 actor.pivot.quaternion.copy(b.node.quaternion)
 b.people.update(elapsed,progress)
 if(b.car){rig.drive(b,progress,pov||passengerView);b.mirror.show(pov&&!passengerView)}
 else rig.pose(b,progress,side,b.steer,b.lean,pov&&!passengerView,b.speed)
 cameraRig(b,camera,dt,dragging)
 if(!still()&&impact>.01){
  impact*=Math.exp(-dt*10)
  camera.translateZ(-.115*impact);camera.rotateX(-.028*impact)
 }
 const speed=Math.round(b.speed*3.6)
 el('kmh').textContent=String(Math.abs(speed)).padStart(2,'0')
 el('driveGear').textContent=speed<0?'R':speed?'D':'N'
 el('rideHud').style.setProperty('--power',Math.min(100,Math.abs(speed)*(b.car?1.65:2))+'%')
 }
 // Place the follow camera in an open corridor after stepping out.
 // This also gives a clear path to back away from a roadside door.
 function exitFacing(b,p){
  let best=0,facing=b.yaw+(b.car?1.06:0)
  const initial=facing
  for(const da of [0,.5,-.5,1,-1,1.5,-1.5,2,-2,2.5,-2.5,PI]){
   const a=initial+da
   let d=0,y=floor(p.x,p.z)
   for(;d<3.6;d+=.15){
    const q={x:p.x-sin(a)*d,z:p.z-cos(a)*d}
    const h=floor(q.x,q.z)
    if(hit(q.x,q.z)||occupied(q,null,.31)||Math.abs(y-h)>.4)break
    y=h
   }
   if(d>best){best=d;facing=a}
   if(d>=3.6)break
  }
  return facing
 }
 function walkingCamera(camera,dt){
 if(walkingBlend>=1)return
 walkingBlend=Math.min(1,walkingBlend+dt*2.05)
 const t=smoothstep(walkingBlend,0,1)
 camera.position.lerp(camFrom,1-t)
 camera.quaternion.slerp(rotFrom,1-t)
 }
 function drawMirror(renderer,t){
 if(active?.car&&pov&&!passengerView)active.mirror.draw(renderer,t)
 }
 return {fleet,drawMirror,lookInside,walkingCamera,mount,nearby,end,frame,dismount,switchCamera,stopInput,notice,
 get bike(){return active&&!active.car?active:null},
 get vehicle(){return active?.kind},
 get vehicleBody(){return active},
 choosePassenger,
 // Lift a stuck motorcycle to p with everyone still on it.
 relocate(p){
  if(phase!=='drive'||active.car||!valid(p,active))return false
  Object.assign(active,p,{speed:0,steer:0,lean:0})
  Object.assign(position,{x:p.x,z:p.z})
  follow=p.yaw;freeYaw=tilt=0;camBlend=1
  return true
 },
 // For the guards, who move a vehicle out of the way.
 sound:sound.hit,free:(v,p)=>v.car?fits(v,p,hit,occupied):valid(p,v),
 shove(v,p){
  if(v===active&&phase!=='drive')return false
  Object.assign(v,p,{speed:0,steer:0,lean:0})
  if(v===active){Object.assign(position,{x:p.x,z:p.z});follow=p.yaw}
  align(v)
  return true
 },
 dropPassenger(){
  if(!active?.pillion)return
  active.pillion=false
  for(const r of active.riders){r.onBoard=false;remember(r,'ride','Tiba di kawasan ziarah')}
  active.people.update(elapsed,progress)
  el('rideStatus').textContent=vehicleName(active)
 },
 parking(){
  return [...bikes,...cars.filter(b=>b.mpv)].filter(b=>!b.street).map(({x,z,yaw,kind})=>({x,z,yaw,kind}))
 },
 async restoreParking(list){
  await ready
  const drawn=list.some(p=>Object.hasOwn(motorcycles,p.kind))&&await painted.then(()=>true,()=>false)
  for(const p of list){
   if(Object.hasOwn(mpvs,p.kind)){
    const car=await loadCar(p.kind)
    if(car&&car!==active)park(car,{x:p.x,z:p.z,yaw:p.yaw})
   }else if(Object.hasOwn(names,p.kind)&&(drawn||!Object.hasOwn(motorcycles,p.kind))){
    const b=ownBike(p.kind)
    if(b&&b!==active&&valid(p,b))placeBike(b,p)
   }
  }
 },
 quickMotor(camera,heading){
  const bike=nearby()
  return bike&&!bike.car?mount(bike.kind,heading,camera,true):mount('beat',heading,camera)
 },
 get active(){return !!active},get heading(){return active?.yaw+PI},get phase(){return phase},
 get passengers(){return active?.people.count||0},
 get pov(){return pov},get name(){return active&&vehicleName(active)},get progress(){return progress},
 occupied:p=>occupied(p,null,.31),nameOf:vehicleName,
 blocksView:p=>cars.some(b=>contains(b,p,.08)),
 parked:()=>[...cars,...bikes].filter(b=>b!==active&&!b.traffic).map(b=>({
  ...(b.car?doorPoint(b):offset(b,.84*(sideFor(b,b,1)||1),0)),title:vehicleName(b),
  short:b.bus?'Bus':b.truck?'Truk':b.mpv?mpvs[b.kind].split(' ').at(-1):motorcycles[b.kind]?.split(' ')[1]||(b.car?'L300':b.kind==='beat'?'BeAT':'Vespa'),
  group:3,symbol:b.car?'Bus':'Motor',parking:true
 })),
 orbit(dx,dy){freeYaw=clamp(freeYaw-dx*.0055,pov?-1.28:-PI,pov?1.28:PI);tilt=clamp(tilt+dy*.004,pov?-.68:-.24,.65)},
 zoom(delta){zoom=active?.car?clamp(zoom+delta*.007,active.length*.64+1,active.length+8):clamp(zoom+delta*.004,2.15,7.4)}
 }
}
