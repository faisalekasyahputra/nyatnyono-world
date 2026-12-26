import steps from './audio/langkah.bin'
import {volume} from './setelan.js'

// One decoded MP3. Each 360 ms slot has a faded tail and a silent guard.
// Five walks, five runs and two heavier landings per surface, in this order.
const surfaces=['aspal','beton','paving','tanah','rumput','kerikil','keramik','kayu','daun','lumpur','air']
const slot=.36

export function langkah(ctx){
 const channel=ctx.createGain(),active=new Set()
 channel.gain.value=volume('langkah')
 channel.connect(ctx.destination)
 let bank,last=-1,landing=-1
 ctx.decodeAudioData(steps.slice().buffer).then(b=>{bank=b})
  .catch(()=>console.warn('Audio tidak terbaca','langkah'))
 function voice(index,time,rate,gain){
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=bank;source.playbackRate.value=rate
  level.gain.value=gain
  source.connect(level).connect(channel)
  active.add(source)
  source.onended=()=>active.delete(source)
  source.start(time,index*slot,slot)
 }
 function step(surface,{mix,run},land=false){
  if(!bank||ctx.state!=='running'||!volume('langkah')||document.hidden)return
  const base=surfaces.indexOf(surface)*12,t=ctx.currentTime
  const pitch=.967+Math.random()*.066,strength=.93+Math.random()*.14
  if(land){
   landing=landing<0?Math.floor(Math.random()*2):1-landing
   voice(base+10+landing,t,pitch*.94,strength*.61)
   return
  }
  // Choose any take except the last. Both layers share the same attack time
  // and pitch so the stride stays a single impact while accelerating.
  last=last<0?Math.floor(Math.random()*5):(last+1+Math.floor(Math.random()*4))%5
  const gain=strength*mix*(.32+.13*run),rate=pitch*(.98+.07*run)
  const angle=run*Math.PI/2
  if(run<.99)voice(base+last,t,rate,gain*Math.cos(angle))
  if(run>.01)voice(base+5+last,t,rate,gain*Math.sin(angle))
 }
 return {step,
  level(){channel.gain.setTargetAtTime(volume('langkah'),ctx.currentTime,.015)},
  clear(){for(const source of active)source.stop();active.clear()}
 }
}
