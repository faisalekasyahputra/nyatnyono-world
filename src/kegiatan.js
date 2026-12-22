import {T,scene,group,box,blob,pole,rod,V} from './kit.js'
import {outside,floor,hall} from './warga.js'
import {say,react} from './expression.js'
import {residents} from './npc-memory.js'

const days=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']
export const weekday=day=>days[(day-1)%7]
export const yard={...outside(-3.7,9.13),title:'Halaman Balai Desa'}
export const scheduleText='Kumpul warga setiap Senin 05.40–08.00, Rabu dan Sabtu 16.00–18.00. Kerja bakti setiap Minggu 06.00–09.00.'
export function eventAt(day,minutes){
 const d=(day-1)%7
 if(d===6&&minutes>=360&&minutes<540)return 'bersih'
 if(d===0&&minutes>=340&&minutes<480||(d===2||d===5)&&minutes>=960&&minutes<1080)return 'kumpul'
}
export const eventNames={bersih:'Kerja bakti',kumpul:'Kumpul warga'}
export function previewEvent(hash){
 if(hash==='#kerja-bakti')return {day:7,minutes:437}
 if(hash==='#kumpul-warga')return {day:3,minutes:986}
}
function refreshments(){
 const g=group(scene,yard.x,floor(yard.x,yard.z),yard.z,hall.yaw)
 for(const x of [-.54,.54])for(const z of [-.22,.22])box(g,0x794829,x,.34,z,.082,.7,.082)
 for(let i=-1;i<=1;i++)box(g,i?0x975f35:0xb67d43,0,.712,i*.234,1.36,.064,.23)
 box(g,0x2e7a79,.192,.753,0,.35,.019,.69)
 for(let i=0;i<5;i++){
  const x=-.46+i*.218,z=i%2?.207:-.162
  pole(g,0xf3eed7,x,.766,z,.095,.019)
  pole(g,i%2?0x215748:0xeddfb1,x,.825,z,.063,.113)
  pole(g,0x602d18,x,.883,z,.052,.003)
 }
 pole(g,0xa53627,.51,.951,.071,.093,.412)
 pole(g,0xe2dfcf,.51,1.162,.071,.076,.04)
 pole(g,0xc99043,-.11,.769,.012,.187,.034)
 for(let i=-1;i<=1;i++)blob(g,0xe8ae4b,-.11+i*.088,.809,.014,.063,.048,.087)
 return g
}
function cleaning(){
 const g=group(scene)
 for(const s of [-1,1]){
  const {x,z}=outside(-3.7+s*2.83,8.46),a=group(g,x,floor(x,z),z)
  blob(a,0x345146,0,.32,0,.34,.38,.332)
  pole(a,0x415b50,0,.683,0,.137,.19,true).rotation.x=Math.PI
  pole(a,0xd8b161,0,.616,0,.094,.031)
  pole(a,0x23587a,-s*.51,.184,.15,.194,.368)
  pole(a,0x122f39,-s*.51,.369,.15,.17,.006)
 }
 for(let j=0;j<36;j++){
  const x=yard.x+Math.sin(j*4.1)*(1.91+j%4*.18),z=yard.z+.83*Math.cos(j*2.96)
  blob(g,[0xb67637,0xbf8e32,0x819240,0x907439][j%4],x,floor(x,z)+.026,z,.084,.022,.046).rotation.y=j
 }
 return g
}
// The shaft pivots in the right palm. Its tip follows the sloping courtyard.
function broom(actor){
 const g=group(actor)
 rod(g,0xa76b30,[0,-.58,0],[0,.79,0],.022)
 for(let i=-3;i<=3;i++)rod(g,i%2?0xb48945:0xdab368,[i*.012,.688,0],[i*.059,1,0],.028)
 pole(g,0x973726,0,.719,0,.078,.039)
 return g
}
const up=V(0,1,0),tip=V(),palm=V()
export function sweep(model,t,active){
 if(!active){if(model.broom)model.broom.visible=false;return}
 const {actor,hands,arms,forearms}=model
 const tool=model.broom??=broom(actor)
 tool.visible=true
 arms[1].rotation.set(-.48+.09*Math.cos(t),.11,.15+.22*Math.sin(t))
 forearms[1].rotation.x=-.44
 actor.updateWorldMatrix(true,true)
 actor.worldToLocal(hands[1].getWorldPosition(palm))
 tip.set(.22+.507*Math.sin(t),0,.81+.086*Math.cos(t))
 actor.localToWorld(tip)
 tip.y=floor(tip.x,tip.z)+.023
 actor.worldToLocal(tip)
 tool.position.copy(palm)
 tip.sub(palm)
 tool.scale.y=tip.length()
 tool.quaternion.setFromUnitVectors(up,tip.normalize())
}

const talk=['Monggo, tehnya masih hangat.','Nanti mampir ke warung, ya.','Ramai juga terminal hari ini.','Minggu kita bersih-bersih, yuk.']
const work=['Daunnya kumpulkan di sini, ya.','Saya sapu sebelah sana.','Karungnya sudah siap.','Matur nuwun, Pak!']
export function gathering(position){
 let active,props,team=[],last=-10,speaker=0
 const models={}
 function update(key,t){
  if(active!==key){
   active=key
   if(props)props.visible=false
   props=key?(models[key]??=key==='bersih'?cleaning():refreshments()):null
   team=[];last=-10
  }
  if(!key)return
  if(team.length<6){
   // Reuse local walkers with their identities, greetings and histories.
   team=Array.from(residents.values()).filter(r=>r.day&&!r.onBoard&&r.id.startsWith('stroll-')).slice(0,6)
  }
  const d=Math.hypot(position.x-yard.x,position.z-yard.z)
  props.visible=d<68
  if(d<16&&t-last>6.4&&team.length){
   const r=team[speaker%team.length]
   if(r.now?.key===key){
    say(r,(key==='bersih'?work:talk)[speaker%4],0,2.6);react(r,1,2.8)
    speaker++;last=t
   }
  }
 }
 function activity(r){
  const i=team.indexOf(r)
  if(i<0||!active||r.onBoard)return
  const clean=active==='bersih',a=(i-2.5)*.875
  const x=clean?(i%3-1)*2.04+(i>2?.32:-.32):1.55*Math.sin(a)
  const z=clean?(i>2?1.15:-1.12):-1.19*Math.cos(a)
  const yaw=hall.yaw+(clean?(i>2?Math.PI:0)+.22*(i%3-1):Math.atan2(-x,-z))
  return {...outside(-3.7+x,9.13+z),yaw,key:active,label:eventNames[active],slot:i,dist:0}
 }
 return {activity,update}
}
