import {onEdge} from './tumble.mjs'
import {T,V,PI,sin,cos} from './kit.js'
import {floor,inside} from './warga.js'
import {driveVan} from './drive-van.js'
import {driveMPV,mpvs,painted} from './armada.js'
import {driveTruck} from './drive-truck.js'
import {driveBus} from './drive-bus.js'
import {rearView} from './mirror.js'
import {cockpit} from './cockpit.js'
const {clamp,smoothstep,lerp,damp}=T.MathUtils
// Own vehicles wait on level ground: the L300 at the kerb opposite the village hall,
// the coach on its apron. Both have an open way ahead and never stand on a lane.
// Later entries are used when somebody already stands on the first one.
export const spots={
 l300:[[210,-140,-1.15],[176.5,-137.5,1.79],[215.5,-143,-.97]],
 bus:[[214.28,-239.71,-2.19],[213.05,-240.58,-2.19],[191.19,-242.58,.95],[185.39,-238.71,-.62]]
}
// 9 m strips to the road: the motorbike's way out from the shop, the walk
// from the village hall (its place in routine.js), and the L300's way out.
const waysOut=[[193.6,-132.83,-1.15],[187.63,-140.4,.43],[206.3,-138.9,-1.43]]
// No tree, hedge or post may grow into the ground where these vehicles stand.
export function bayAt(x,z,r=0){
 for(const [kind,list] of [...Object.entries(spots),['way',waysOut]]){
  const w=(kind==='bus'?2.55:1.7)/2+r+.2,l=(kind==='l300'?4.5:kind==='bus'?11.9:9)/2+r+.2
  for(const [X,Z,yaw] of list){
   const dx=x-X,dz=z-Z
   if(Math.abs(dx)>l+w||Math.abs(dz)>l+w)continue
   const c=Math.cos(yaw),s=Math.sin(yaw)
   if(Math.abs(c*dx-s*dz)<w&&Math.abs(s*dx+c*dz)<l)return true
  }
 }
 return false
}
const first=([x,z,yaw])=>({x,z,yaw})
const stops={l300:first(spots.l300[0]),bus:first(spots.bus[0])}
export function at(p,x,z){
 const c=cos(p.yaw),s=sin(p.yaw)
 return {x:p.x+c*x+s*z,z:p.z-s*x+c*z}
}
export function contains(b,p,margin){
 const dx=p.x-b.x,dz=p.z-b.z
 if(dx*dx+dz*dz>(b.length+margin)**2)return false
 const c=cos(b.yaw),s=sin(b.yaw)
 return Math.abs(dx*c-dz*s)<b.width*.5+margin&&Math.abs(dx*s+dz*c)<b.length*.5+margin
}
export function doorPoint(b){return at(b,-b.width/2-.56,b.doorZ-.27)}
export function entry(b,hit,occupied){
 const edge=b.doorX??-b.width/2
 // Sweep the actual hinge instead of requiring a fixed rectangle outside.
 // A partly opened door leaves room to step back beside the B-pillar.
 const front=b.doorZ+b.doorWidth*.5
 let swing=0
 for(let i=1;i<=8;i++){
  const angle=(b.doorAngle??1.31)*i/8
  let free=true
  for(const part of [.33,.66,1]){
   const p=at(b,edge-part*b.doorWidth*sin(angle),front-part*b.doorWidth*cos(angle))
   if(hit(p.x,p.z)||occupied(p,b,.075)){free=false;break}
  }
  if(!free)break
  swing=i/8
 }
 if(swing<.375)return
 for(const offset of [.56,.44,.72,.91])for(const dz of [-.27,-.5,-.12,-.72,-.93]){
  const x=edge-offset,z=b.doorZ+dz
  const ground=at(b,x,z),y=floor(ground.x,ground.z)
  const local=V(x,0,z).applyQuaternion(b.node.quaternion)
  const dy=y-(b.node.position.y+local.y)
  if(Math.abs(dy)>.41)continue
  const clear=(px,pz)=>{
   const p=at(b,px,pz)
   return !hit(p.x,p.z)&&!occupied(p,b,.31)&&Math.abs(y-floor(p.x,p.z))<.44
  }
  if(!clear(x,z)||!clear(edge-.38,(z+b.doorZ)*.5))continue
  return {x,y:dy,z,ground,swing}
 }
}
export async function makeCar(kind){
 if(mpvs[kind])await painted
 const bus=kind.startsWith('bus'),truck=kind.startsWith('truck'),id=Number(kind.match(/\d+$/)?.[0])||0
 const parts=mpvs[kind]?driveMPV(kind):truck?await driveTruck(id):bus?await driveBus(id):await driveVan()
 const node=new T.Group()
 node.add(parts.model)
 const b={...parts,node,car:true,bus,truck,kind,...stops[bus||truck?'bus':'l300'],roll:0,speed:0,steer:0,lean:0,wheelbase:parts.front-parts.rear}
 b.dash=cockpit(b)
 b.mirror=rearView(b)
 node.name=(mpvs[kind]||(truck?'Truk':bus?'Bus':'L300'))+' · Pengemudi'
 alignCar(b)
 return b
}
export function alignCar(b){
 const width=b.width*.75
 function wheel(x,z){
  const p=at(b,x,z)
  return floor(p.x,p.z)
 }
 const fl=wheel(width*.5,b.front),fr=wheel(-width*.5,b.front)
 const rl=wheel(width*.5,b.rear),rr=wheel(-width*.5,b.rear)
 const front=(fl+fr)*.5,back=(rl+rr)*.5
 const slope=(front-back)/b.wheelbase
 b.grade=Math.atan(slope)
 const roll=clamp(Math.atan((fl+rl-fr-rr)*.5/width),-.14,.14)
 b.node.position.set(b.x,back-b.rear*slope+.024,b.z)
 b.node.rotation.set(-b.grade,b.yaw,roll,'YXZ')
 onEdge(b)
 b.spin(b.roll,b.steer,b.speed);b.dash.update(b.steer,b.speed)
}
export function fits(b,p,hit,occupied){
 if(occupied.vehicle?.(b,p))return false
 const w=b.width/2-.12,d=b.length/2-.14,c=cos(p.yaw),s=sin(p.yaw)
 function clear(x,z){
  const a=p.x+c*x+s*z,h=p.z-s*x+c*z
  if(hit(a,h)||(!occupied.vehicle&&occupied({x:a,z:h},b,.22)))return false
  if(Math.abs(a-185)<13&&Math.abs(h+153)<12){
   const room=inside(a,h)
   if(Math.abs(room.x)<8.6&&Math.abs(room.z)<6)return false
  }
  return true
 }
 // Sample both long sides, the front bumper and the rear overhang.
 const n=Math.ceil(2*d/.51),m=Math.ceil(2*w/.51)
 for(let i=0;i<=n;i++){
  const z=d*(2*i/n-1)
  if(!clear(-w,z)||!clear(w,z))return false
 }
 for(let i=1;i<m;i++){
  const x=w*(2*i/m-1)
  if(!clear(x,d)||!clear(x,-d))return false
 }
 return clear(0,0)
}
// Rear-axle bicycle model. Steering input is positive toward local +X.
export function driveStep(b,dt,gas,steer,brake,hit,occupied,onImpact){
 const old=b.speed,oppose=old*gas<0
 const drag=brake?8.9:oppose?6.8:gas===0?1.28+Math.abs(old)*.1:0
 if(drag)b.speed=Math.sign(old)*Math.max(0,Math.abs(old)-dt*drag)
 else{
  const power=gas<0?2.25:b.bus||b.truck?3.05:4.25
  b.speed=clamp(old+(gas*power-old*.14-2.8*sin(b.grade))*dt,-3.35,b.bus||b.truck?14:16.7)
 }
 const speed=(old+b.speed)/2,ds=speed*dt
 const angle=(b.bus||b.truck?.65:.56)*steer/(1+.012*speed*speed)
 b.steer=damp(b.steer,angle,b.bus?5:8,dt)
 if(!ds)return
 const delta=ds*Math.tan(b.steer)/b.wheelbase
 const yaw=b.yaw+delta,mid=yaw-delta*.5
 const p={x:b.x+ds*sin(mid)-b.rear*(sin(yaw)-sin(b.yaw)),
          z:b.z+ds*cos(mid)-b.rear*(cos(yaw)-cos(b.yaw)),yaw}
 if(!fits(b,p,hit,occupied)){b.speed=0;onImpact?.(p,speed);return Math.abs(speed)}
 Object.assign(b,p);b.roll+=ds/b.radius
}
// With a wall close behind, the camera rises a little and swings round to a side
// with room, instead of moving into the back of the vehicle. In order of preference,
// in radians: how far up and how far round.
const ways=[[0,0],[.22,0],[.1,.6],[.1,-.6],[0,1.1],[0,-1.1],[.05,1.55],[.05,-1.55],[.7,0],[.95,0]]
export function overlook(b,reach,want,dt,free=true){
 let best=0,goal=ways[0]
 // Stay on the side which was chosen before.
 const side=b.swing<-.08?-1:1
 if(free)for(const [lift,swing] of ways){
  const room=reach(lift,swing*side)
  if(room>best+.25){best=room;goal=[lift,swing*side]}
  if(best>=want)break
 }
 b.climb=damp(b.climb||0,goal[0],4,dt);b.swing=damp(b.swing||0,goal[1],4,dt)
 return reach(b.climb,b.swing)
}
export function carCamera(b,camera,{progress,pov,follow,freeYaw,tilt,zoom,sight,eaves,reduce,dt}){
 const narrow=camera.aspect<1,v=Math.abs(b.speed)
 if(pov){
  const eye=V(...b.eyes)
  // Pull back within the headrest clearance so the rim and dials stay in view.
  eye.z-=.16;eye.y-=.04
  if(!reduce)eye.y+=.004*Math.min(1,v*.15)*sin(b.roll*2)
  camera.position.copy(eye.applyQuaternion(b.node.quaternion).add(b.node.position))
  camera.rotation.set(-(b.bus?.262:.284)-tilt,PI+freeYaw,0,'YXZ')
  camera.quaternion.premultiply(b.node.quaternion)
  return (narrow?94:81)+v*.26
 }
 const t=smoothstep(progress,.72,1)
 const cab=V(-b.width*.48,b.bus?1.22:1.02,b.doorZ-.22).applyQuaternion(b.node.quaternion).add(b.node.position)
 const target=cab.lerp(V(b.x,b.node.position.y+b.height*.56,b.z),t)
 const angle=follow-PI+freeYaw+(1-t)*1.21
 const dist=lerp((b.bus?4.75:3.98)*(narrow?1.24:1),zoom*(narrow?1.28:1),t)
 const base=lerp(.13,clamp(tilt+.302-b.grade*.57,.075,1.12),t),dir=V()
 const reach=(lift,swing)=>{
  const e=Math.min(1.35,base+lift),a=angle+swing
  dir.set(sin(a)*cos(e),sin(e),cos(a)*cos(e))
  // A swung camera looks along the side of the body, so it may come closer to its middle.
  const body=t>.88?lerp(b.length*.5,b.width*.5,Math.abs(sin(swing+freeYaw))):.65
  for(let d=.6;d<dist;d+=.22){
   const x=target.x+dir.x*d,z=target.z+dir.z*d,y=target.y+dir.y*d,ground=floor(x,z)
   if(ground>y-.26||d>body&&(y<ground+5.2&&sight(x,z)||y>ground+2.9&&y<ground+5.2&&eaves(x,z)))return Math.max(t>.88?body*1.1+.74:1.28,d-.23)
  }
  return dist
 }
 const radius=overlook(b,reach,dist*.8,dt,t>.88)
 camera.position.copy(target).addScaledVector(dir,radius)
 camera.lookAt(target)
 return (narrow?70:55)+v*.35
}
