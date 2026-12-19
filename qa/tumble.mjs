import assert from 'node:assert/strict'
import {impulse,tumbleSystem,onEdge} from '../src/tumble.mjs'
import {Group} from 'three'
const car={x:0,z:0,width:1.66,height:1.97,length:4.38,car:true,yaw:0,node:new Group()}
const bike={...car,car:false,width:.74,length:1.86}
const hit=(x,z)=>({x:0,z,n:{x,z:0}})
assert.equal(impulse(car,hit(1,0),5).spin,0)
assert.equal(impulse(car,hit(1,1),5).spin,-impulse(car,hit(1,-1),5).spin)
assert.equal(impulse(car,hit(1,0),5).angle,0)
assert.equal(impulse(car,hit(-1,0),8).angle,Math.PI/2)
assert.equal(impulse(car,hit(1,0),11).angle,-Math.PI)
assert.equal(impulse(car,{x:0,z:2,n:{x:0,z:1}},14).angle,0)
assert.equal(impulse(bike,hit(1,0),1).angle,0)
assert(impulse(bike,hit(1,0),4).angle<0)
for(const [v,dv] of [[car,11],[bike,6]]){
 const sounds=[]
 const system=tumbleSystem({some:()=>false},()=>true,v=>{
  v.node.position.setScalar(0);v.node.rotation.set(0,v.yaw,0)
  onEdge(v)
 },s=>sounds.push(s))
 system.launch(v,hit(1,.38),dv)
 for(let i=0;i<810;i++){
  system.tick(1/90,new Map())
  assert(Number.isFinite(v.node.position.y)&&v.node.position.y>=-1e-6)
 }
 assert.equal(v.tumble,null)
 assert.equal(v.node.position.y,0)
 assert(v.yaw>0)
 assert.equal(sounds.length,v.car?2:1)
}
console.log('Impulse direction, roll thresholds, landing and recovery OK')
