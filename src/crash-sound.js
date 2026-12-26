import {T,scene} from './kit.js'
import {emitter} from './crash-emitter.mjs'
import {settings,setSetting,onSetting,volume} from './setelan.js'
import benturan from './audio/benturan.bin'

// One decoded MP3, 900 ms per take. Loop seams are crossfaded in the recording,
// 90 ms inside each edge, so a moving vehicle never plays the neighbouring take.
const slot=.9
const groups={plastic:[0,6],metal:[6,6],drop:[12,5],light:[17,5],medium:[22,5],
 heavy:[27,5],slide:[32,6],fall:[38,5],spring:[43,4],skid:[47,5],whistle:[0,1]}
// A pea whistle for the Linmas guards: one long blow with a fast trill. Not in the recording.
function blow(context){
 const {sin,PI}=Math,rate=context.sampleRate,buffer=context.createBuffer(1,Math.ceil(rate*.86),rate),data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++){
  const t=i/rate
  data[i]=.55*sin(2*PI*2750*t+3.2*sin(2*PI*31*t))*Math.min(1,t*45,Math.max(0,.6-t)*18)*(.72+.28*sin(2*PI*31*t))+.05*(Math.random()*2-1)*(t<.6?1:0)
 }
 return buffer
}

export function crashSound(camera,button){
 const previous={},voices=new Set(),loops=new Map()
 let listener,bank,pea,enabled=false,failed=false,hardTurn=0
 function label(){
  button.textContent=enabled?'Suara benturan · Aktif':'Suara benturan · Mati'
  button.setAttribute('aria-pressed',String(enabled))
 }
 function clear(){
  hardTurn=0
  loops.clear()
  for(const voice of voices)voice.dispose()
  voices.clear()
 }
 function fail(){
  failed=true;enabled=false;label()
  console.warn('Audio tidak terbaca','benturan')
 }
 function unlock(){
  if(!enabled||document.hidden||!window.AudioContext)return
  if(!listener){
   try{listener=new T.AudioListener()}catch{return fail()}
   camera.add(listener)
   listener.setMasterVolume(volume('benturan'))
   listener.context.decodeAudioData(benturan.slice().buffer).then(data=>{bank=data},fail)
  }
  if(listener.context.state==='suspended')listener.context.resume().catch(()=>{})
 }
 button.onclick=()=>setSetting('benturan',settings.benturan?0:100)
 onSetting(name=>{
  if(name&&name!=='suara'&&name!=='utama'&&name!=='benturan')return
  enabled=!failed&&settings.suara&&settings.benturan>0
  label()
  listener?.setMasterVolume(volume('benturan'))
  if(!volume('benturan'))clear()
  else if(name)unlock()
 })
 for(const event of ['pointerdown','keydown'])window.addEventListener(event,unlock,{capture:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 window.addEventListener('pagehide',clear)
 const ready=()=>bank&&enabled&&volume('benturan')>0&&!document.hidden&&listener.context.state==='running'

 function play(type,p,gain,rate,delay=0,loop=false){
  const [first,count]=groups[type],last=previous[type]
  const take=last===undefined?Math.floor(Math.random()*count):(last+1+Math.floor(Math.random()*(count-1)))%count
  previous[type]=take
  const voice=emitter(T,listener,scene,type==='whistle'?pea??=blow(listener.context):bank,{near:4,far:40,rolloff:.8,volume:loop?0:gain,loop})
  const {node}=voice
  node.position.copy(p)
  node.offset=(first+take)*slot
  if(loop){
   node.offset+=.09
   node.setLoopStart(node.offset).setLoopEnd(node.offset+.72)
  }else node.duration=.86
  node.setPlaybackRate(rate)
  node.play(delay)
  node.updateMatrixWorld()
  voices.add(voice)
  node.source.addEventListener('ended',()=>{voices.delete(voice);voice.dispose()},{once:true})
  return node
 }
 function hit(type,p,force){
  if(!ready())return
  const strength=Math.min(1,force/11),gain=.19+.62*strength
  const pitch=1.04-.12*strength+(Math.random()-.5)*.09
  if(type==='bike'){
   // Soft contacts hit the fairing. Harder impacts bring the frame forward.
   const frame=T.MathUtils.smoothstep(force,3,9)
   play('plastic',p,gain*(1-.59*frame),pitch)
   if(frame>0)play('metal',p,gain*frame,pitch,.022)
  }else if(type==='car'){
   play(force<3.2?'light':force<7?'medium':'heavy',p,gain,pitch)
   // First rebound of the chassis after the panel gives way.
   if(force>=3.2)play('spring',p,gain*.24,pitch,.08)
  }else play(type,p,gain,pitch)
 }
 function release(node){
  node.setVolume(0)
  node.source.stop(node.context.currentTime+.075)
 }
 function rub(vehicle,type,speed){
  const p=vehicle.node.position,energy=Math.min(1,speed/13)
  const gain=(type==='slide'?.36:.23)*energy,rate=.78+.44*energy
  let track=loops.get(vehicle)
  if(track?.type!==type){
   if(track)release(track.node)
   track={type,node:play(type,p,gain,rate,0,true)}
   loops.set(vehicle,track)
  }
  track.idle=0
  track.node.position.copy(p)
  track.node.setPlaybackRate(rate)
  track.node.setVolume(gain)
 }
 function motion(dt,active,steering,braking,scrape,sliding){
  if(!ready())return
  // Steering lock shrinks with speed. Require sustained near-full input in
  // one direction as well as lateral load, not a quick correction at speed.
  if(!active||active.speed<10||Math.abs(steering)<.9)hardTurn=0
  else if(steering>0)hardTurn=Math.max(0,hardTurn)+dt
  else hardTurn=Math.min(0,hardTurn)-dt
  if(active){
   const speed=Math.abs(active.speed)
   const drift=Math.abs(hardTurn)>=.3&&speed*speed*Math.abs(Math.tan(active.steer))/active.wheelbase>7.5
   if(scrape>2)rub(active,'slide',scrape)
   else if(drift||braking&&speed>5)rub(active,'skid',speed)
  }
  for(const [v,u] of sliding)if(v.tumble?.landed)rub(v,'slide',Math.hypot(u.x,u.z))
  // Bridge short gaps in contact between physics steps, then fade out once.
  for(const [v,track] of loops){
   track.idle+=dt
   if(track.idle>.12){release(track.node);loops.delete(v)}
  }
 }
 return {hit,motion,clear}
}
