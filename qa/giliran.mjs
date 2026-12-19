import assert from 'node:assert/strict'
import {driver,coordinator,passingPose} from '../src/giliran.mjs'
import {overlaps} from '../src/contact.mjs'
const lane=s=>({x:1.56,z:s,u:0,v:1,yaw:0})
const a={...lane(100),s:100,width:2.45,length:10,dir:1,mind:driver(0),velocity:0}
const b={s:175,x:-1.56,z:175,width:2.45,length:10,dir:-1,yaw:Math.PI,mind:driver(1),velocity:0}
const parked={x:1.56,z:126,width:.76,length:1.95,yaw:0}
const messages=[]
let blocked=true
const check=coordinator([a,b],{length:500},{
 some:(own,test)=>[a,b,parked].some(v=>v!==own&&test(v)),
 clearLane:(car,p)=>!blocked&&![b,parked].some(v=>overlaps(car,v,.19,p)),
 talk:(car,msg)=>messages.push(msg)
})
for(let i=0;i<25;i++)assert(check(a,lane,.1))
assert(!a.pass)
blocked=false
for(let i=0;i<6&&!a.pass;i++)check(a,lane,.1)
assert(a.pass)
b.s=b.z=167
assert(check(b,lane,.1))
while(a.pass){
 a.s+=.1
 Object.assign(a,passingPose(a,a.s,lane))
 assert(!overlaps(a,b)&&!overlaps(a,parked))
 check(a,lane,.1)
}
assert.equal(a.mind.experience,1)
assert(!check(b,s=>({...b,z:s}),.1))
assert.equal(a.x,1.56)
console.log(messages)
