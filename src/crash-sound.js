import {T,scene} from './kit.js'
import {emitter} from './crash-emitter.mjs'
import {settings,setSetting,onSetting,volume} from './setelan.js'
const {sin,exp,PI}=Math
function sample(context,type){
 const rate=context.sampleRate,length=Math.ceil(rate*(type==='slide'?1.1:.85))
 const buffer=context.createBuffer(1,length,rate),data=buffer.getChannelData(0)
 let bass=0,low=0,last=0,peak=.01
 if(type==='whistle'){
  // A pea whistle: one long blow with a fast trill.
  for(let i=0;i<length;i++){const t=i/rate;data[i]=.55*sin(2*PI*2750*t+3.2*sin(2*PI*31*t))*Math.min(1,t*45,Math.max(0,.6-t)*18)*(.72+.28*sin(2*PI*31*t))+.05*(Math.random()*2-1)*(t<.6?1:0)}
  return buffer
 }
 const metal=type==='metal',slide=type==='slide',fall=type==='fall'
 for(let i=0;i<length;i++){
  const t=i/rate,noise=Math.random()*2-1
  low+=(noise-low)*.33;bass+=(low-bass)*.043
  const crack=low-last;last=low
  const thump=sin(2*PI*((metal?48:67)*t+1.86*(1-exp(-47*t))))*exp(-16*t)
  const ring=(sin(1789*t)+.54*sin(4304*t)+.3*sin(7209*t))*exp(-8*t)
  const rattle=exp(-95*Math.abs(t-.057))+.7*exp(-89*Math.abs(t-.107))+.35*exp(-64*Math.abs(t-.195))
  const crunch=(2.8*bass+.64*low+.19*crack)*(exp(-15*t)+rattle)
  const scrape=(low-bass+.38*crack)*(.68+.13*sin(64*t)+.15*sin(93*t))*(1-t/1.1)**2
  const signal=slide?scrape:fall?.72*thump+4*bass*exp(-19*t):.61*thump+crunch+(metal?.148:.066)*ring+.4*scrape
  data[i]=signal*Math.min(1,t*500,(length-i)/250);peak=Math.max(peak,Math.abs(data[i]))
 }
 for(let i=0;i<length;i++)data[i]*=.94/peak
 return buffer
}
export function crashSound(camera,button){
 let enabled=true,failed=false,listener
 const buffers=new Map(),voices=new Set()
 function unlock(){
  if(!enabled||!window.AudioContext)return
  try{
   if(!listener){
    listener=new T.AudioListener()
    camera.add(listener)
   }
   if(listener.context.state==='suspended')listener.context.resume().catch(()=>{})
  }catch{failed=true;enabled=false;label()}
 }
 const label=()=>{
  button.textContent=enabled?'Suara benturan · Aktif':'Suara benturan · Mati'
  button.setAttribute('aria-pressed',String(enabled))
 }
 function clear(){
  for(const close of [...voices])close()
 }
 button.onclick=()=>setSetting('benturan',settings.benturan?0:100)
 onSetting(()=>{
  const on=!failed&&settings.suara&&settings.benturan>0
  if(on===enabled&&button.textContent)return
  enabled=on;label()
  if(enabled)unlock();else clear()
 })
 for(const event of ['pointerdown','keydown'])window.addEventListener(event,unlock,{capture:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 window.addEventListener('pagehide',()=>{clear();buffers.clear()})
 return (type,p,strength)=>{
  if(!enabled||!listener||listener.context.state!=='running'||document.hidden)return
  if(!buffers.has(type))buffers.set(type,sample(listener.context,type))
  const buffer=buffers.get(type),anchor=new T.Object3D()
  anchor.position.set(p.x,p.y,p.z);scene.add(anchor)
  const voice=emitter(T,listener,anchor,buffer,{near:4,far:40,rolloff:.8,volume:Math.min(.94,(.14+strength*.065)*volume('benturan')*1.25),loop:false})
  voice.node.setPlaybackRate(.9+Math.random()*.15)
  const close=()=>{
   clearTimeout(timer);voices.delete(close)
   voice.dispose();anchor.removeFromParent()
  }
  const timer=setTimeout(close,buffer.duration*1250+150)
  voices.add(close)
  voice.start().catch(close)
 }
}
