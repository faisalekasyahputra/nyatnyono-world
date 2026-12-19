import {Quaternion as Q} from 'three'
import bytes from './retarget.bin'
import clips from './retarget.json'

const data=Float32Array.from(new Int16Array(bytes.slice().buffer),x=>x*.0001)
const frame=()=>new Float32Array(46)
const temp=frame(),q=new Q(),extra=new Q()
function blend(out,a,i,b,j,f){
 for(let k=0;k<46;){
  if(k>=2&&k<38){
   Q.slerpFlat(out,k,a,i+k,b,j+k,f)
   k+=4
  }else{
   out[k]=a[i+k]*(1-f)+b[j+k]*f
   k++
  }
 }
 return out
}
function sample(out,clip,phase){
 const n=(phase-Math.floor(phase))*(clip.count-1),i=(clip.at+Math.floor(n))*46
 return blend(out,data,i,data,i+46,n%1)
}
export function capture(g,t){
 const p=g.capture??=frame()
 sample(p,clips.idle,t/clips.idle.duration)
 if(g.mix>0){
  // Right foot strikes at gait phase zero. Preserve game speed and heading.
  sample(temp,clips.walk,g.phase+.5+7/29)
  if(g.run>0){
   const fast=g.fast??=frame()
   sample(fast,clips.run,g.phase+.5+7/21)
   blend(temp,temp,0,fast,0,g.run)
  }
  blend(p,p,0,temp,0,g.mix)
 }
 return p
}
export function joint(node,p,k,w,combined=false){
 q.fromArray(p,k).normalize()
 if(combined)q.multiply(extra.fromArray(p,6).normalize())
 node.quaternion.slerp(q,Math.max(0,Math.min(1,w)))
}
export function limb(p,i,arm,elbow,hand,w){
 const k=14+i*12
 joint(arm,p,k,w)
 joint(elbow,p,k+4,w)
 joint(hand,p,k+8,w*.62)
}
export function respond(head,line,now,mood){
 const c=mood===4||/\b(tidak|jangan|belum|maaf|enggak)\b/i.test(line.text)?clips.headShake:clips.agree
 const u=(now-line.start)/(line.end-line.start)
 sample(temp,c,u)
 q.fromArray(data,c.at*46+10).normalize().invert().multiply(extra.fromArray(temp,10).normalize())
 head.quaternion.multiply(extra.identity().slerp(q,.85*Math.min(1,u*7,(1-u)*7)))
}
