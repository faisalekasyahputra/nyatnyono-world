import {resident} from './npc-memory.js'
import {V} from './kit.js'
// Capture parking coordinates before scenery is batched into immutable meshes.
export const bays=[]
export const walkers=[]
export function pedestrian(actor,stationary=false,id,place){
 const i=walkers.length
 const life=resident(id||'walk-'+i,null,place||'Nyatnyono')
 actor.life=life
 const w={life,space:.49+i%5*.045,look:.65+i%7*.04,reaction:9+i%4,wait:0,patience:.3+i%6*.12,actor,origin:stationary?actor.position.clone():null,x:0,z:0}
 walkers.push(w)
 life.sync=d=>{
  const n=d.counts.avoid||0
  w.look=Math.min(1.25,.65+i%7*.04+n*.04)
  w.space=Math.min(.92,.49+i%5*.045+n*.025)
 }
 life.sync(life.data)
 let previous=0,elapsed=0
 return t=>{elapsed+=Math.max(0,t-previous)*life.rate;previous=t;return elapsed}
}
export function bay(stop,kind,staffed=false){
 const p=stop.getWorldPosition(V()),forward=stop.getWorldDirection(V())
 bays.push({x:p.x,z:p.z,yaw:Math.atan2(forward.x,forward.z),kind,staffed})
}
