import {overlaps} from './contact.mjs'
const names=['Darto','Wati','Bayu','Rini','Joko','Ayu','Budi','Tari','Adi','Sari','Agus','Ratna']
export function driver(id){
 return {name:names[id%names.length],pace:5.6+(id*7%13)*.1,patience:1+(id%4)*.45,experience:0}
}
export function passingPose(car,s,lane){
 const p=lane(s),plan=car.pass
 if(!plan)return p
 const d=(s-plan.start)*car.dir
 const t=Math.max(0,Math.min(1,d/16,(plan.length-d)/16))
 // From our own place on the road to the middle of the other lane.
 const across=(p.o??1.56)+1.56
 const shift=across*t*t*(3-2*t)
 const angle=Math.atan(across*6*t*(1-t)/16)*(d<16?-1:1)
 const yaw=p.yaw+angle
 return {...p,x:p.x-shift*p.v,z:p.z+shift*p.u,yaw,u:Math.sin(yaw),v:Math.cos(yaw)}
}
// Reserve a clear stretch on the opposite lane before leaving our own.
export function coordinator(fleet,road,world){
 const say=(car,message,event)=>world.talk?.(car,car.mind.name+' · '+message,event)
 return function negotiate(car,lane,dt){
  const mind=car.mind
  if(car.pass){
   if((car.s-car.pass.start)*car.dir>=car.pass.length){
    car.pass=null;mind.experience=Math.min(5,mind.experience+1)
    say(car,'Sudah lewat, silakan jalan.','pass')
   }
   return false
  }
  for(const other of fleet){
   if(!other.pass||other.taken||other.dir===car.dir)continue
   const gap=(car.s-other.pass.start)*other.dir-other.pass.length
   if(gap>0&&gap<21){
    if(car.yieldTo!==other)say(car,'Siap, saya tunggu di sini.','yield')
    car.yieldTo=other
    return true
   }
  }
  car.yieldTo=null
  car.check=(car.check||0)-dt
  if(car.check>0)return !!car.waitingFor
  car.check=.24
  const own=car.body||car
  let target
  for(let d=0;d<=27;d+=2){
   const zone={...lane(car.s+car.dir*d),width:own.width,length:own.length}
   if(world.some(own,v=>{
    if(!overlaps(zone,v,.12))return false
    if(!v.traffic&&!v.dir&&Math.abs(v.speed||0)<.25)target=v
    return true
   }))break
  }
  if(!target){car.waitingFor=null;car.delay=0;return false}
  if(car.waitingFor!==target){
   car.waitingFor=target;car.delay=0
   say(car,mind.experience?'Seperti tadi, kita bergantian.':'Ada kendaraan berhenti. Boleh lewat dulu?')
  }
  car.delay+=.24
  if(car.delay<mind.patience-.1*mind.experience||car.velocity>.1)return true
  const length=46+target.length
  const end=car.s+car.dir*length
  if(Math.min(car.s,end)<6||Math.max(car.s,end)>road.length-6)return true
  for(const other of fleet){
   if(other===car||other.taken)continue
   const d=(other.s-car.s)*car.dir
   if(d>-14&&d<length+12&&(other.dir!==car.dir||d>0))return true
  }
  car.pass={start:car.s,length}
  for(let d=0;d<=length+.5;d+=.5){
   const p=passingPose(car,car.s+car.dir*d,lane)
   if(!world.clearLane(car,p)){car.pass=null;return true}
  }
  car.waitingFor=null
  say(car,'Jalur kanan kosong, saya lewat pelan.')
  return false
 }
}
