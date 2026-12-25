// MP3 data goes through the same binary loader as vehicle and terrain assets.
// Decode on the first gesture, so no network or audio permission is needed on load.
import ayam from './audio/ayam.bin'
import burung from './audio/burung.bin'
import motor from './audio/motor.bin'
import malam from './audio/malam.bin'
import {settings,onSetting,volume} from './setelan.js'
import {langkah} from './langkah.js'

export function suasana(){
 let ctx,feet,lastCrow=-Infinity,enabled=settings.suara,daybreak=false
 const sounds={},loops={}
 function play(name,loop,volume){
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=sounds[name];source.loop=loop
  source.connect(gain).connect(ctx.destination)
  gain.gain.value=volume;source.start()
  return {source,gain:gain.gain}
 }
 function unlock(){
  if(!enabled||document.hidden||!window.AudioContext)return
  ctx??=new AudioContext()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  if(feet)return
  feet=langkah(ctx)
  for(const [name,bytes] of Object.entries({ayam,burung,motor,malam})){
   ctx.decodeAudioData(bytes.slice().buffer).then(buffer=>{
    sounds[name]=buffer
    if(name!=='ayam')loops[name]=play(name,true,0)
   }).catch(()=>console.warn('Audio tidak terbaca',name))
  }
 }
 function suspend(){feet?.clear();ctx?.suspend()}
 for(const e of ['pointerdown','keydown'])window.addEventListener(e,unlock,{capture:true})
 document.addEventListener('visibilitychange',()=>{
  if(!ctx||!enabled)return
  if(document.hidden)suspend()
  else unlock()
 })
 function update(minutes,indoors,bike){
  const dawn=minutes>=290&&minutes<445
  if(!dawn)daybreak=false
  if(!enabled||!ctx||ctx.state!=='running')return
  // 80% master at full channel level equals the original mix.
  const t=ctx.currentTime,nature=volume('alam')*1.25,engine=volume('mesin')*1.25
  if(dawn&&sounds.ayam&&(!daybreak||t-lastCrow>84)){
   play('ayam',false,(indoors?.32:.25)*nature);lastCrow=t;daybreak=true
  }
  const light=Math.min(1,Math.max(0,Math.min(minutes-265,1130-minutes)/62))
  const air=indoors?.65:bike?.42:1
  loops.burung?.gain.setTargetAtTime(air*light*(minutes<530?.52:.22)*nature,t,.55)
  loops.malam?.gain.setTargetAtTime(air*(1-light)*.13*nature,t,.7)
  loops.motor?.gain.setTargetAtTime(bike?.145*engine:0,t,.12)
  if(bike)loops.motor?.source.playbackRate.setTargetAtTime(.82+Math.min(1.25,Math.abs(bike.speed)*.074),t,.16)
 }
 onSetting(name=>{
  if(name==='langkah'||name==='utama'||name==='suara')feet?.level()
  if(enabled===settings.suara)return
  enabled=settings.suara
  if(!enabled)suspend()
  else unlock()
 })
 return {update,wake(){daybreak=false},step(surface,gait,land){feet?.step(surface,gait,land)}}
}
