import assert from 'node:assert/strict'
import {pushPhysics} from '../src/push.mjs'
import {overlaps,blocks,separation} from '../src/contact.mjs'
import {impactAt} from '../src/impact.js'

const dt=1/90
function vehicle(kind,z){
 const bike=kind==='bike'
 return {node:{},car:!bike,bus:kind==='bus',x:0,z,yaw:0,width:bike?.73:2,length:bike?2:4,radius:.3,roll:0,speed:0}
}
function run(kind,target,{speed=4,reverse=false,chain=false,wall=Infinity,locked=false,side=false,gas=false}={}){
 const sign=reverse?-1:1,a=vehicle(kind,0),b=vehicle(target,0)
 b.exitLocked=locked
 if(side)b.yaw=Math.PI/2
 b.z=sign*((a.length+(side?b.width:b.length))/2+.04501)
 const cars=[a,b]
 if(chain)cars.push(vehicle('bike',b.z+b.length/2+1.046))
 const fleet={some:(v,cb)=>cars.some(w=>w!==v&&cb(w))}
 const physics=pushPhysics(fleet,(v,p)=>p.z+v.length/2<wall,()=>{})
 const start=cars.at(-1).z
 a.speed=speed*sign
 for(let i=0;i<180;i++){
  physics.tick(dt,a)
  if(i&&!gas)continue
  const v=a.speed+(gas?4*dt:0)
  const p={x:0,z:a.z+v*dt,yaw:0}
  if(overlaps(a,b,.045,p)){
   const event=impactAt(a,p,v,fleet,()=>false)
   if(!physics.strike(a,p,event,dt))a.speed=0
  }else {a.z=p.z;a.speed=v}
  for(let j=1;j<cars.length;j++)assert(!overlaps(cars[j-1],cars[j]))
 }
 return sign*(cars.at(-1).z-start)
}
const light=run('bus','bike'),heavy=run('bike','bus')
const gentle=run('van','bike',{gas:true,speed:0})
console.log({light,heavy,gentle})
assert(light>heavy&&heavy>0)
assert(gentle>.25)
assert(run('van','van',{chain:true})>.1)
assert(run('van','van',{reverse:true})>.1)
assert(run('van','van',{side:true})>.1)
assert.equal(run('bus','van',{locked:true}),0)
assert.equal(run('bus','van',{chain:true,wall:8.092}),0)

// Two vehicles which already touch must be able to part. A light touch once held
// both of them forever, whichever pedal was pressed.
{
 const a=vehicle('van',0)
 for(const room of [.04,.004,-.03,-.2]){
  const beside={...vehicle('van',0),x:a.width+room},ahead={...vehicle('van',0),z:a.length+room}
  assert(Math.abs(separation(a,beside)-room)<1e-9&&Math.abs(separation(a,ahead)-room)<1e-9)
  const to=(x,z,yaw=0)=>({x,z,yaw})
  // The first step of a pedal is only a fraction of a millimetre.
  for(const d of [.0002,.02]){
   assert(!blocks(a,beside,.045,to(0,d))&&!blocks(a,beside,.045,to(0,-d)),'Touching sides must slide')
   assert(!blocks(a,beside,.045,to(-d,0)),'Must move away sideways')
   assert(blocks(a,beside,.045,to(d,0)),'Must not move into the neighbour')
   assert(!blocks(a,ahead,.045,to(0,-d)),'Must reverse away')
   assert(blocks(a,ahead,.045,to(0,d)),'Must not drive through the vehicle ahead')
  }
  // A jump is a placement and always needs the full gap.
  assert(blocks(a,{...beside,x:beside.x+3},.045,to(3,0)))
 }
 // A third vehicle at the rear bumper stays where it is when the first one pushes ahead.
 const front=vehicle('van',4.0451),rear=vehicle('van',-4.02),row=[a,front,rear]
 const physics=pushPhysics({some:(v,cb)=>row.some(w=>w!==v&&cb(w))},()=>true,()=>{})
 a.speed=4
 const p={x:0,z:4*dt,yaw:0},event=impactAt(a,p,4,{some:(v,cb)=>row.some(w=>w!==v&&cb(w))},()=>false)
 assert.equal(event.other,front)
 assert(physics.strike(a,p,event,dt)&&front.z>4.0451&&rear.z===-4.02)
}
// Traffic whose model is still loading has a footprint but no wheels.
{
 const a=vehicle('van',0),ghost={node:{},x:0,z:4.0451,yaw:0,width:2,length:4,velocity:0}
 const fleet={some:(v,cb)=>[a,ghost].some(w=>w!==v&&cb(w))}
 const physics=pushPhysics(fleet,()=>true,v=>assert(v.radius,'Aligned a vehicle without wheels'))
 const p={x:0,z:4*dt,yaw:0},event=impactAt(a,p,4,fleet,()=>false)
 assert.equal(event.other,ghost)
 assert.equal(physics.strike(a,p,event,dt),false)
 assert.equal(ghost.z,4.0451)
}
console.log('Bersentuhan lalu berpisah OK')
