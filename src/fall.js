import {T,PI,V,group,scene,blob,box} from './kit.js'
import {person,floor} from './warga.js'
const {sin,cos,abs,min,max,exp}=Math
const {smoothstep:S,lerp}=T.MathUtils
const local=V(),hip=V(0,.892,0)
function passenger(){
 const npc=person(scene,false,false)
 npc.shirt.color.setHex(0x94543c)
 const head=npc.rig.head
 for(const child of head.children)if(child.position.y>.09)child.visible=false
 const helmet=group(head,0,.035,-.026)
 blob(helmet,0xe9c783,0,.055,-.043,.185,.166,.151)
 box(helmet,0x20242c,0,.071,.139,.305,.028,.093)
 for(const s of [-1,1])blob(helmet,0xe9c783,.15*s,-.03,0,.043,.116,.097)
 return npc
}
// Keep each articulated body above the actual sloping pavement. The
// clearance is measured from the hip using the current joint transforms.
function clearance(p){
 const {pivot,rig:{arms,legs,head,body}}=p
 pivot.updateMatrixWorld(true)
 const y=pivot.position.y
 let support=-Infinity
 function test(bone,x,h,z,r){
  local.set(x,h,z).applyMatrix4(bone.matrixWorld)
  support=max(support,floor(local.x,local.z)+r-(local.y-y))
 }
 test(head,0,.035,0,.202)
 test(body,0,1.21,0,.203)
 test(body,0,.94,0,.164)
 for(const [upper,knee,shoe] of legs){
  test(upper,0,0,0,.107);test(knee,0,0,0,.099);test(shoe,0,0,.065,.095)
 }
 for(const [a,e,h] of arms){
  test(a,0,0,0,.103);test(e,0,0,0,.077);test(h,0,0,0,.081)
 }
 return support
}
function pose(p,t){
 const {pivot,rig:{arms,legs,body,head}}=p.actor
 const up=S(t,2.02,3.64),kneel=sin(up*PI),spread=S(t,0,.37),curl=S(t,.4,.87)
 const turn=S(t,0,.75),rock=sin(max(0,t-.55)*11)*exp(-max(0,t-.55)*4)
 const tilt=p.side*(.88*sin(turn*PI)+.33*turn+.22*rock)
 const pitch=(.12+1.42*turn)*(1-up)+.65*kneel
 pivot.rotation.set(pitch,p.yaw+p.side*1.15*turn,tilt*(1-S(up,0,.65)),'YXZ')
 body.position.copy(hip).multiplyScalar(-1)
 head.rotation.set(.19*(1-up),p.side*.29*(1-up),0)
 head.express(head,pivot.life,t<.8?3:4)
 for(const [i,s] of [-1,1].entries()){
  const [leg,knee,foot]=legs[i],[upper,lower,hand]=arms[i]
  const outside=s===p.side
  leg.rotation.set((-1.21+spread*1.1+curl*(outside?.1:.03))*(1-up)-kneel*(outside?1.55:.39),0,s*(.25+.12*spread)*(1-up))
  knee.rotation.set((1.33-spread*.86+curl*(outside?-.27:.15))*(1-up)+kneel*(outside?1.19:1.66),0,0)
  foot.rotation.set(-.15*(1-up),0,0)
  upper.rotation.set((-1.1-.48*spread+1.19*curl)*(1-up)-kneel*.92,0,s*(.11+(.92*spread+.18*curl)*(1-up)))
  lower.rotation.set((-.27-.28*spread+1.56*curl)*(1-up)-.3*kneel,0,0)
  hand.rotation.set(0,0,0)
 }
}
export function spill({actor,rig,hit,occupied,sound,reduce}){
 let guest,state
 function resetBody(p){
  p.pivot.rotation.set(0,0,0,'YXZ');p.rig.body.position.setScalar(0)
  p.rig.head.rotation.set(0,0,0)
  for(const limb of [...p.rig.arms,...p.rig.legs])for(const bone of limb)bone.rotation.set(0,0,0)
 }
 function hideGuest(){if(guest)guest.pivot.visible=false}
 function cancel(){
  if(!state)return
  resetBody(actor);rig.reset();hideGuest();state=null
 }
 function start(b,c,camera){
  if(b.pillion)guest??=passenger()
  rig.reset()
  const forward=V(sin(b.yaw),0,cos(b.yaw)),right=V(forward.z,0,-forward.x)
  const side=c.side>.1?-1:1
  const start=b.node.position.clone()
  function flight(who,s,offset,y,delay){
   who.pivot.visible=true
   const pos=V(0,y,offset).applyQuaternion(b.node.quaternion).add(start)
   // Give the two people different impulses. At a wall, most of the
   // forward impulse is lost to the normal and they slide to the sides.
   const speed=min(14,abs(c.speed))
   const velocity=forward.clone().multiplyScalar(speed*.58)
   const inward=max(0,velocity.x*c.n.x+velocity.z*c.n.z)
   velocity.x-=inward*c.n.x;velocity.z-=inward*c.n.z
   velocity.addScaledVector(right,s*(1.76+speed*.135))
   velocity.y=1.08+speed*.081
   return {actor:who,side:s,pos,velocity,yaw:b.yaw,delay,touch:false,age:0}
  }
  const riders=[flight(actor,side,b.seat[2],b.seat[1]+.085,0)]
  if(b.pillion)riders.push(flight(guest,-side,-.707,b.kind==='vespa'?.883:.944,.075))
  const focus=start.clone().addScaledVector(forward,-.25)
  focus.y+=.64
  let eye,score=-1
  for(const offset of [.24,-.24,.78,-.78,1.23,-1.23,0]){
   const dir=forward.clone().multiplyScalar(-cos(offset)).addScaledVector(right,sin(offset))
   let distance=.65
   while(distance<6.4){
    const x=focus.x+dir.x*distance,z=focus.z+dir.z*distance
    if(hit(x,z)||occupied({x,z},b,.24))break
    distance+=.21
   }
   if(distance>score){
    score=distance;eye=focus.clone().addScaledVector(dir,distance-.31)
    eye.y=max(floor(eye.x,eye.z)+2.2,focus.y+2.78)
   }
  }
  state={riders,start,side,eye,focus,from:camera.position.clone(),time:0,tipped:false,power:c.force}
  b.people.update(0,0)
 }
 function advance(p,dt,bike=state.bike){
  const {pos,velocity:v}=p
  p.age+=dt
  const t=p.age
  pose(p,t)
  if(t<1.65){
   const drag=exp(-dt*(p.touch?6.7:.65))
   v.x*=drag;v.z*=drag
   for(const k of ['x','z']){
    const old=pos[k]
    pos[k]+=v[k]*dt
    if(hit(pos.x,pos.z)||occupied(pos,bike,.34)){
     pos[k]=old;v[k]*=-.15
    }
   }
  }
  p.actor.pivot.position.copy(pos)
  const ground=clearance(p.actor)
  v.y-=9.81*dt;pos.y+=v.y*dt
  if(pos.y<=ground||t>1.6){
   if(!p.touch){
    sound('fall',pos,Math.hypot(v.x,v.y,v.z))
    p.touch=true
    v.y=max(0,-v.y*.135)
   }else v.y=0
   pos.y=ground
  }
  p.actor.pivot.position.copy(pos)
 }
 function frame(b,dt,camera){
  const a=state
  a.bike=b
  let left=dt
  while(left>1e-7){
   const h=min(left,1/90);left-=h;a.time+=h
   for(const p of a.riders)if(a.time>=p.delay)advance(p,h)
   else{pose(p,0);p.actor.pivot.position.copy(p.pos)}
  }
  const t=a.time,tip=S(t,.055,.58),recover=S(t,2.77,3.84)
  const swing=(tip-.09*max(0,sin((t-.58)*16))*exp(-max(t-.58,0)*5)*Number(t>.58))*(1-recover)
  b.node.rotation.set(-b.grade,b.yaw,a.side*1.29*swing,'YXZ')
  b.node.position.copy(a.start)
  b.node.position.y+=.13*swing
  b.spin(b.roll,-a.side*.49*swing,0)
  if(t>.56&&!a.tipped){
   a.tipped=true;sound('drop',a.start,a.power)
  }
  camera.position.lerpVectors(a.from,a.eye,reduce.matches?1:S(t,0,.35))
  camera.lookAt(a.focus)
  camera.fov=camera.aspect<1?85:58;camera.updateProjectionMatrix()
  if(t<3.92)return
  const [driver,pass]=a.riders
  if(pass){resetBody(guest);guest.pivot.position.set(pass.pos.x,floor(pass.pos.x,pass.pos.z),pass.pos.z)
  guest.pivot.rotation.y=Math.atan2(b.x-pass.pos.x,b.z-pass.pos.z)}
  resetBody(actor);state=null
  return {x:driver.pos.x,z:driver.pos.z}
 }
 return {start,frame,cancel,hideGuest,advance}
}
