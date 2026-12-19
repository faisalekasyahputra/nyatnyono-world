import {locomotion} from '../src/locomotion.js'
import assert from 'node:assert/strict'
for(const fps of [30,60,120]){
 const position={x:0,z:0},motion=locomotion({position,canStep:(x,z)=>z>-5})
 let yaw=0,facing=Math.PI
 function move(u,v,run=false,follow=true,street=false){
  const state=motion.update({dt:1/fps,u,v,run,yaw,facing,follow,street})
  yaw=state.yaw;facing=state.facing
  return state
 }
 for(let f=0;f<fps*2;f++)move(1,0)
 assert.ok(Math.abs(yaw+Math.PI/2)<.01,'side movement turns the camera without looping')
 assert.ok(Math.abs(position.z)<.001&&position.x>4.2)
 const prev=yaw
 for(let f=0;f<fps;f++)move(-1,0,false,true,true)
 assert.equal(yaw,prev,'POV preserves aim during a side step')
 for(let f=0;f<fps;f++)move(0,0)
 assert.equal(move(0,0).speed,0)
 yaw=0;position.z=0
 for(let f=0;f<fps*2;f++)move(0,-1,true)
 assert.ok(position.z>-5&&position.z< -4.85)
 motion.reset()
 assert.equal(move(0,0).speed,0)
 for(let f=0;f<fps;f++)move(-1,1,true,false)
 assert.equal(yaw,0)
 assert.ok(move(-1,1,true,false).speed<=6.121)
}
console.log('Motion, camera and collision checks OK')
