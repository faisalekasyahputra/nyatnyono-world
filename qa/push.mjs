import assert from 'node:assert/strict'
import {pushPhysics} from '../src/push.mjs'
import {overlaps} from '../src/contact.mjs'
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
