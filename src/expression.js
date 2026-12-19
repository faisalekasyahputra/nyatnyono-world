import {respond} from './mocap.js'
import * as T from 'three'
import {createController} from './face-controller.mjs'

// Local-space rotations only. The existing IK still owns heading and travel.
function clip(name,duration,keys){
 const times=keys.map(k=>k[0]*duration)
 return new T.AnimationClip(name,duration,['x','y','z'].map((axis,i)=>
  new T.NumberKeyframeTrack('.rotation['+axis+']',times,keys.map(k=>k[i+1]),T.InterpolateSmooth)))
}
const clips=[
 clip('Idle',3.8,[[0,0,0,0],[.27,-.02,.034,.013],[.6,.014,-.023,-.018],[1,0,0,0]]),
 clip('Talk',1.07,[[0,0,0,0],[.16,.069,.021,-.031],[.37,-.046,.047,.009],[.64,.038,-.018,.035],[.83,-.024,-.042,.016],[1,0,0,0]]),
 clip('Nod',.72,[[0,0,0,0],[.32,.158,0,-.032],[.7,-.039,.018,.012],[1,0,0,0]]),
 clip('Startle',.68,[[0,0,0,0],[.21,-.14,-.045,.047],[.63,.058,.034,0],[1,0,0,0]])
]
export const moods=['Tenang','Senang','Fokus','Terkejut','Cemas','Lelah']
const time=()=>performance.now()/1000
export function say(person,text,delay=0,duration){
 if(!person)return
 const start=time()+delay
 person.speech={start,end:start+(duration??Math.min(3.5,.48+text.length*.061)),text}
}
export function react(person,mood,seconds=3){
 if(person)person.reaction={mood,end:time()+seconds}
}
export function feeling(person,now=time()){
 if(person?.reaction?.end>now)return person.reaction.mood
 const d=person?.data
 if(!d)return 0
 const e=d.events[0],age=e?(Date.now()-e.time)*.001:Infinity
 if(age>=0&&age<18){
  if(e.kind==='crash'||e.kind==='avoid')return age<1.2?3:4
  if(['chat','sale','greeting','purchase','pass'].includes(e.kind))return 1
 }
 const key=person.now?.key
 if(key==='pray')return 0
 if(key==='return'||d.activity.startsWith('Istirahat'))return 5
 if(key==='work'&&d.trait!=='Ramah')return 2
 if(key==='shop'||d.trait==='Ramah')return 1
 return d.trait==='Teliti'?2:0
}
function lip(line,now){
 const phase=(now-line.start)/(line.end-line.start)
 const word=line.text[Math.floor(phase*line.text.length)]||' '
 if(/[mbp\s.,!?]/i.test(word))return 0
 if(/[ou]/i.test(word))return 3
 if(/[a]/i.test(word))return 2
 return /[ei]/i.test(word)?1:Math.floor((now-line.start)*13)%2
}
export function expression(mesh,tiles){
 const proxy=new T.Bone()
 let mixer,person,previous=-1,blink=-1,nextBlink=0,startled=false,lastLine,seed=mesh.id
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function update(head,who,mood,now=time()){
  if(!mixer||who!==person){
   mixer?.dispose()
   person=who
   mixer=createController(proxy,clips,{fade:.13})
   mixer.update(random()*3.8)
   previous=now;blink=-1;nextBlink=now+.32+random()*3.4
   lastLine=null;startled=false
  }
  const dt=Math.min(.12,Math.max(0,now-previous));previous=now
  const line=who?.speech,talking=line&&now>=line.start&&now<line.end
  let emotion=who?.reaction?.end>now?who.reaction.mood:mood??feeling(who,now)
  if(talking&&emotion===0)emotion=1
  if(now>=nextBlink){
   blink=now;nextBlink=now+(random()<.09?.29:2.2+random()*3.7)
  }
  const elapsed=now-blink
  const lid=elapsed<.038?1:elapsed<.115?2:elapsed<.174?1:0
  const mouth=talking?lip(line,now):0
  mesh.geometry=tiles[emotion*12+lid*4+mouth]
  mesh.userData.frame=emotion*12+lid*4+mouth
  mixer.setLoop(talking?'Talk':'Idle')
  if(emotion===3&&!startled)mixer.once('Startle')
  if(talking)lastLine=line
  else if(lastLine&&now>=lastLine.end){mixer.once('Nod');lastLine=null}
  startled=emotion===3
  mixer.update(dt)
  if(talking)respond(head,line,now,emotion)
  const gain=talking?.38:emotion===2?.42:1
  head.rotation.x+=proxy.rotation.x*gain
  head.rotation.y+=proxy.rotation.y*gain
  head.rotation.z+=proxy.rotation.z*gain
 }
 return update
}
