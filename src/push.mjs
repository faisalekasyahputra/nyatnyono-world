import {tumbleSystem} from './tumble.mjs'
import {blocks,separation} from './contact.mjs'
const {sin,cos,abs,min,max,hypot}=Math
// Approximate loaded masses (kg). Motion is horizontal; align() owns suspension.
const mass=v=>v.bus?10500:v.truck?4900:v.car?1650:185
const gap=.045
export function pushPhysics(fleet,clear,align,sound=()=>{}){
 const tumble=tumbleSystem(fleet,clear,align,sound,blocks)
 const sliding=new Map()
 function movable(v){
  // Traffic reserves its place before the model has loaded. Without wheels there
  // is nothing to roll or align yet, so it simply holds its ground.
  return v.node&&v.radius&&!v.exitLocked&&!v.evacuating?.walk
 }
 // Stage an entire chain before moving anything. A wall vetoes the whole step.
 function plan(source,p,n,d,protectedBody){
  const poses=new Map([[source,p]])
  for(const [v,q] of poses){
   if(!clear(v,q))return
   const blocked=fleet.some(v,w=>{
    if(poses.has(w))return false
    if(!blocks(v,w,gap,q))return false
    if(w===protectedBody||!movable(w))return true
    poses.set(w,{x:w.x+n.x*d,z:w.z+n.z*d,yaw:w.yaw})
    return false
   })
   if(blocked)return
  }
  for(const [v,q] of poses)for(const [w,r] of poses){
   if(v===w)continue
   // Neighbours which already touch may stay that close, but never closer.
   const room=separation(v,{...r,width:w.width,length:w.length},q)
   if(room<gap-1e-7&&room<separation(v,w)-1e-6)return
  }
  return poses
 }
 function move(v,q){
  const dx=q.x-v.x,dz=q.z-v.z
  v.roll+=(sin(v.yaw)*dx+cos(v.yaw)*dz)/v.radius
  if(v.traffic){
   const a=v.traffic
   a.shiftX=(a.shiftX||0)+dx;a.shiftZ=(a.shiftZ||0)+dz
   a.velocity=v.speed=0
  }
  Object.assign(v,q)
  align(v)
 }
 function strike(b,p,event,dt){
  const {other,n,speed}=event
  if(!other||!movable(other))return false
  const dx=p.x-b.x,dz=p.z-b.z,turn=p.yaw-b.yaw
  const advance=dx*n.x+dz*n.z
  if(advance<=0)return false
  const d=advance+abs(turn)*hypot(b.width,b.length)*.5+1e-6
  const poses=plan(b,p,n,d,null)
  if(!poses||!poses.has(other))return false
  const incoming=advance/dt
  let total=mass(b),momentum=total*incoming
  for(const v of poses.keys())if(v!==b){
   const u=sliding.get(v)
   const projected=u?u.x*n.x+u.z*n.z:(v.speed||0)*(sin(v.yaw)*n.x+cos(v.yaw)*n.z)
   total+=mass(v)
   momentum+=mass(v)*projected
  }
  const exit=max(0,min(incoming,momentum/total))
  if(!exit)return false
  const fraction=exit/incoming
  for(const [v,q] of poses){
   const next={x:v.x+(q.x-v.x)*fraction,z:v.z+(q.z-v.z)*fraction,yaw:v.yaw+(q.yaw-v.yaw)*fraction}
   if(v===b){
    Object.assign(b,next)
    b.roll+=speed*dt*fraction/b.radius
    b.speed=speed*(1-(1-fraction)*(1-event.side**2))
   }else{
    if(v===other&&b.car){
     tumble.launch(v,event,exit)
     if(!v.car&&v.tumble?.angle&&v.staffed)fleet.unseat(v,event,exit)
    }
    move(v,next)
    sliding.set(v,{x:n.x*exit,z:n.z*exit})
   }
  }
  event.pushed=true
  return true
 }
 function tick(dt,active){
  for(const [v,u] of [...sliding]){
   if(sliding.get(v)!==u)continue
   if(v===active||!movable(v)){sliding.delete(v);continue}
   const speed=hypot(u.x,u.z)
   const n={x:u.x/speed,z:u.z/speed}
   const lateral=abs(n.x*cos(v.yaw)-n.z*sin(v.yaw))
   const drag=v.tumble?.landed?(v.car?6.8:5.7):1.65+3.8*lateral
   const next=max(0,speed-dt*drag)
   const d=(speed+next)*.5*dt
   const p={x:v.x+n.x*d,z:v.z+n.z*d,yaw:v.yaw}
   const poses=plan(v,p,n,d,active)
   if(!poses){sliding.delete(v);continue}
   let total=0
   for(const w of poses.keys())total+=mass(w)
   const shared=next*mass(v)/total
   for(const [w,q] of poses){
    move(w,q)
    if(shared>.01)sliding.set(w,{x:n.x*shared,z:n.z*shared})
    else sliding.delete(w)
   }
  }
  tumble.tick(dt,sliding)
 }
 return {strike,tick,sliding}
}
