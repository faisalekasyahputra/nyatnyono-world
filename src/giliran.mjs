import {overlaps,blocks,separation,touches,brakingZone} from './contact.mjs'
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
    // On the main road, turns() leads past whatever stands still.
    if(mainRoad.turns?.handles(v)||!overlaps(zone,v,.12))return false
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

// ---------------------------------------------------------------- narrow stretches
// Where the road bends, a truck cuts the corner and two of them no longer fit side
// by side. Such a stretch is used from one end at a time: whoever comes later waits
// in front of it. If drivers still end up waiting for each other, one of them backs
// up. mainRoad.turns is the one place that knows which stretch somebody waits for,
// and for whom, see waiting().
export const mainRoad={turns:null}
//   pose(s,dir,size): place on the road of a vehicle of that size
//   lane(s,dir,o): the same, o metres left of the middle
//   usual(s,size): that o, when nothing is in the way
export function turns({length,samples,pose,lane,usual,largest,world,avatar}){
 const count=Math.floor(length),places=new Map(),users=new Set(),zones=[],fixed=[]
 const place=(k,dir,size)=>{
  const key=size.width+'/'+dir
  if(!places.has(key))places.set(key,[])
  return places.get(key)[k]??=pose(k,dir,size)
 }
 // A driver needs .72 m before the bumper and .17 m beside it, see brake(). The
 // vehicles of the village do not keep to their line as strictly as the trucks.
 function apart(k,dir,a,b){
  const room=a.truck&&b.truck?.19:.27,p=place(k,dir,a),own={x:p.x+p.u*.38,z:p.z+p.v*.38,yaw:p.yaw,width:a.width,length:a.length+.76}
  const reach=Math.ceil((a.length+b.length)/2+1)
  for(let j=Math.max(0,k-reach);j<=Math.min(count,k+reach);j++){
   const q=place(j,-dir,b)
   if(overlaps(own,{x:q.x,z:q.z,yaw:q.yaw,width:b.width,length:b.length},room))return false
  }
  return true
 }
 for(let k=0;k<=count;k++){
  if(apart(k,1,largest,largest)&&apart(k,-1,largest,largest))continue
  const last=fixed.at(-1)
  if(last&&k-last.to<4)last.to=k
  else fixed.push({from:k,to:k,parts:new Map()})
 }
 // Small vehicles often do fit, or everywhere but in the sharpest corner. The part
 // of a stretch that is too narrow for two sizes, worked out once for each pair.
 function part(zone,a,b){
  const x=a.width+'/'+a.length,y=b.width+'/'+b.length,key=x<y?x+'|'+y:y+'|'+x
  if(!zone.parts.has(key)){
   let from,to
   for(let k=zone.from;k<=zone.to;k++)if(!beside(k,a,b)){from??=k;to=k}
   zone.parts.set(key,from===undefined?null:{from,to})
  }
  return zone.parts.get(key)
 }
 const beside=(k,a,b)=>apart(k,1,a,b)&&apart(k,-1,a,b)&&apart(k,1,b,a)&&apart(k,-1,b,a)
 // Distance ahead. The trucks drive in a ring, from one end back to the other.
 const along=(s,to,dir)=>{
  const d=((to-s)*dir%length+length)%length
  return d>length/2?d-length:d
 }
 // A vehicle that stands still on the shoulder or in the lane makes a narrow stretch
 // of its own. Everybody moves over just as far as needed and takes turns there.
 let stills=new Map(),jams=[],surveyed=-1
 // The ground is free of walls and posts up to 3.6 m from the middle. The vehicles of
 // the village do not swing out that far.
 const farthest=size=>size.truck?3.6-size.width/2:2
 // How far left of the middle a vehicle of that size gets past jam j. The usual
 // place if that is free, null if the road is closed.
 function goal(j,dir,size){
  const key=dir+'/'+size.width+'/'+size.length
  if(!j.goals.has(key)){
   const reach=(size.length+j.v.length)/2+.5,at=[],near=[...stills].filter(([,q])=>q.s!=null&&Math.abs(q.s-j.s)<20).map(([v,q])=>({x:q.x,z:q.z,yaw:q.yaw,width:v.width,length:v.length}))
   for(let s=j.s-reach;s<=j.s+reach;s+=.6)at.push(lane(Math.max(0,Math.min(length,s)),dir,0))
   const fits=(o,gap)=>at.every(p=>near.every(v=>!overlaps({x:p.x+o*p.v,z:p.z-o*p.u,yaw:p.yaw,...size},v,gap)))
   const first=usual(j.s,size),edge=farthest(size)
   let found=fits(first,.25)?first:null
   for(const gap of [.6,.25])for(let d=.1;found===null&&first-d>=-edge;d+=.1)found=fits(first-d,gap)?first-d:first+d<=edge&&fits(first+d,gap)?first+d:null
   j.goals.set(key,found)
  }
  return j.goals.get(key)
 }
 const shift=(j,dir,size)=>{const o=goal(j,dir,size);return Math.abs(usual(j.s,size)-(o??-farthest(size)))}
 // Metres a truck needs to move over by d, before and after the obstacle.
 const lead=d=>d>.01?7+5*d:0
 const handles=v=>jams.some(j=>j.v===v)
 // The player gets in beside the road and is about to pull out. Drivers on that side
 // stop short for a while, or they would pass right beside the door.
 let pulling=null
 function boarding(t){
  let mine=null
  if(avatar)world.some(null,v=>v.x===avatar.x&&v.z===avatar.z&&!v.traffic&&(mine=v))
  if(mine===pulling?.v)return
  pulling=null
  if(!mine)return
  const s=nearest(mine,64)?.s
  pulling={v:mine,s,dir:0,until:t+14}
  if(s!=null)for(const dir of [1,-1]){const p=lane(s,dir,0);if((mine.x-p.x)*p.v-(mine.z-p.z)*p.u>3)pulling.dir=dir}
 }
 function survey(t){
  if(t-surveyed<.5&&t>=surveyed)return
  surveyed=t;boarding(t)
  const next=new Map()
  world.some(null,v=>{
   if(v.traffic||v.velocity!=null||Math.abs(v.speed||0)>=.25)return false
   let q=stills.get(v)
   if(!q||Math.hypot(q.x-v.x,q.z-v.z)>.05||Math.abs(q.yaw-v.yaw)>.02)q={x:v.x,z:v.z,yaw:v.yaw,since:t,s:nearest(v,49)?.s}
   next.set(v,q)
   return false
  })
  stills=next
  const now=[]
  for(const [v,q] of stills){
   if(q.s==null||t-q.since<1)continue
   q.jam??={v,s:q.s,goals:new Map()}
   const d=Math.max(shift(q.jam,1,largest),shift(q.jam,-1,largest))
   if(d<.01)continue
   const span=(largest.length+v.length)/2+3+lead(d)
   now.push(Object.assign(q.jam,{from:Math.max(0,q.s-span),to:Math.min(count,q.s+span)}))
  }
  if(now.length===jams.length&&now.every((j,i)=>j===jams[i]))return
  jams=now;merge()
 }
 // The fixed stretches together with the jams. Who had entered or asked before
 // keeps the place in the queue.
 function merge(){
  const old=zones.splice(0),list=[...fixed.map(z=>({from:z.from,to:z.to,base:z})),...jams.map(j=>({from:j.from,to:j.to,jam:j}))].sort((a,b)=>a.from-b.from)
  for(const q of list){
   let z=zones.at(-1)
   if(!z||q.from-z.to>=4||!q.jam&&!z.jams.length)zones.push(z={from:q.from,to:q.to,base:[],jams:[],inside:new Map()})
   z.to=Math.max(z.to,q.to)
   if(q.base)z.base.push(q.base);else z.jams.push(q.jam)
  }
  for(const z of zones)for(const o of old)if(o.from<=z.to&&o.to>=z.from){
   const same=o.from===z.from&&o.to===z.to
   for(const [u,q] of o.inside){const was=z.inside.get(u);z.inside.set(u,{since:Math.min(q.since,was?.since??q.since),clear:same&&q.clear})}
   for(const u of users)if(u.turn?.wants.has(o))u.turn.wants.set(z,Math.min(u.turn.wants.get(o),u.turn.wants.get(z)??1e9))
  }
  for(const u of users)for(const o of old)u.turn?.wants.delete(o)
 }
 const entry=(z,dir)=>dir>0?z.from:z.to,exit=(z,dir)=>dir>0?z.to:z.from
 const live=(u,t)=>!u.taken&&u.turn&&t-u.turn.seen<1
 const unit=v=>v.traffic||v
 let now=0
 // A guard lets one direction through: who asked is kept in front of the stretch.
 const orders=new Map()
 const order=(guard,o)=>{if(o)orders.set(guard,o);else orders.delete(guard)}
 const stopped=(u,z)=>[...orders.values()].some(o=>o.dir!==u.turn.dir&&o.from<=z.to&&o.to>=z.from)
 function leave(u){
  for(const z of zones)z.inside.delete(u)
  u.turn.wants.clear()
 }
 // The part of a stretch that u and w cannot use together, unless w is through or
 // they have passed each other already.
 // Whether those two cannot be beside each other at jam j.
 const tight=(j,a,b)=>{
  const p=goal(j,a.dir,a.size),q=goal(j,b.dir,b.size)
  return p===null||q===null||p+q<(a.size.width+b.size.width)/2+.35
 }
 function pinch(z,a,b){
  let p=null
  const add=q=>{if(q)p={from:Math.min(p?.from??1e9,q.from),to:Math.max(p?.to??-1,q.to)}}
  for(const q of z.base)add(part(q,a.size,b.size))
  for(const j of z.jams)if(tight(j,a,b))add(j)
  return p
 }
 function clash(z,u,w){
  if(u.turn.dir===w.turn.dir||along(u.turn.s,w.turn.s,u.turn.dir)<-(u.turn.size.length+w.turn.size.length)/2)return null
  const p=pinch(z,u.turn,w.turn)
  return p&&along(w.turn.s,exit(p,w.turn.dir),w.turn.dir)>-.6?p:null
 }
 // Nobody enters without a place to stand beyond the far end. So a stretch always
 // empties again, however many wait behind it.
 function full(u,z,t){
  const me=u.turn,out=exit(z,me.dir),span=along(me.s,out,me.dir)
  for(const n of users){
   if(n===u||!live(n,t)||n.turn.dir!==me.dir||n.turn.side)continue
   const ahead=along(me.s,n.turn.s,me.dir)
   if(ahead<=0||ahead>span+45)continue
   let rest=along(out,n.turn.s,me.dir)
   if(!n.turn.hold&&n.velocity>.5){
    rest=1e3
    for(const y of zones)if(y!==z&&!y.inside.has(n)){
     const d=along(n.turn.s,entry(y,me.dir),me.dir)
     if(d>0&&d<90&&[...y.inside.keys()].some(w=>live(w,t)&&clash(y,n,w)))rest=Math.min(rest,along(out,entry(y,me.dir),me.dir)-.6)
    }
   }
   if(rest<(n.turn.size.length+me.size.length)/2+1.5)return n
  }
 }
 // Whom u has to wait for, and how far it may go until then.
 function denied(u,z,t,gap){
  const me=u.turn,mine=z.inside.get(u)
  let hold=null
  const wait=(by,room)=>{if(!hold||room<hold.room)hold={zone:z,by,room}}
  for(const [w,his] of z.inside){
   if(w===u||!live(w,t)||mine&&!his.clear&&his.since>mine.since)continue
   const p=clash(z,u,w)
   if(p)wait(w,Math.min(1e3,me.side?-1:along(me.s,entry(p,me.dir),me.dir)))
  }
  if(mine)return hold
  if(stopped(u,z))wait(null,gap)
  const n=full(u,z,t)
  if(n)wait(n,gap)
  const since=me.wants.get(z)??t
  for(const w of users)if(w!==u&&live(w,t)&&!z.inside.has(w)&&(w.turn.wants.get(z)??1e9)<since&&!w.turn.block&&!stopped(w,z)&&clash(z,u,w)&&!full(w,z,t))wait(w,gap)
  return hold
 }
 const stopping=v=>v*v/15+v*.15+.7
 // Call once per frame. at: {s,dir} on the main road, or null elsewhere. With side
 // the vehicle still stands in a side street and is about to turn in there.
 function follow(u,at,size,t){
  const again=u.turn,me=u.turn??={wants:new Map(),still:t}
  users.add(u);now=t;survey(t)
  if(!again||!at||me.dir&&me.dir!==at.dir)leave(u)
  Object.assign(me,{s:at?.s,dir:at?.dir,side:at?.side,size,seen:t,hold:null,avoid:null,near:false,past:null})
  const v=Math.abs(u.velocity)
  if(v>.15){me.still=t;me.block=me.wish=null}
  else if(t-me.still>1&&t>=(me.look||0)){me.look=t+.3;me.block=ahead(u)}
  if(at){
   const stop=stopping(v)
   const near=[]
   for(const z of zones){
    const d=along(at.s,entry(z,at.dir),at.dir)
    if(d<=stop+16&&d+z.to-z.from>=0)near.push({z,d})
    else{
     if(z.inside.size)z.inside.delete(u)
     if(me.wants.size)me.wants.delete(z)
    }
   }
   let open=!me.back
   // Out of a side street: first let those pass who are on the main road already,
   // unless our nose is in their way.
   if(at.side)for(const w of users)if(w!==u&&live(w,t)&&w.turn.dir===at.dir&&!w.turn.side&&!(w.turn.block&&unit(w.turn.block)===u)){
    const d=along(w.turn.s,at.s,at.dir),room=(size.length+w.turn.size.length)/2+1
    if(d>-room&&d<room+w.velocity*2){me.hold={by:w};open=false;break}
   }
   if(pulling?.dir===at.dir&&t<pulling.until&&!at.side){
    const d=along(at.s,pulling.s,at.dir)-(size.length+pulling.v.length)/2-1.5
    if(d>-1.5&&d<stop){me.hold={by:pulling.v};open=false}
   }
   for(const {z,d} of near.sort((a,b)=>a.d-b.d)){
    const mine=z.inside.get(u)
    // No way past, whatever the others do. Leave the stretch to them.
    const shut=z.jams.find(j=>along(at.s,j.s,at.dir)>0&&goal(j,at.dir,size)===null)
    if(shut){
     z.inside.delete(u);me.wants.delete(z);open=false
     if(d>0&&d<stop)me.hold={zone:z,still:shut.v}
     continue
    }
    if(!mine&&d<=0&&!at.side&&!me.wants.has(z)){z.inside.set(u,{since:t,clear:true});continue}
    // Whoever stands behind an obstacle does not keep the stretch closed.
    if((d>0||at.side)&&!open){z.inside.delete(u);me.wants.delete(z);continue}
    if((d>0||at.side)&&me.block&&t-me.still>2&&!unit(me.block).turn){
     z.inside.delete(u);me.wants.delete(z);open=false
     if(d<stop)me.hold={zone:z}
     continue
    }
    if(mine?.clear)continue
    const hold=denied(u,z,t,Math.max(0,d))
    if(!hold)z.inside.set(u,{since:mine?.since??t,clear:true})
    else{
     if(!me.wants.has(z))me.wants.set(z,t)
     // Up to the part which is really too narrow, both may be in the stretch.
     if(d<=0&&!at.side&&!mine)z.inside.set(u,{since:t})
     if(hold.room<stop)me.hold=hold
     open=false
    }
   }
  }
  // How to get past: the trucks move over (avoid), the others plan a bypass (past).
  let close=1e9
  if(at)for(const j of jams){
   const o=goal(j,at.dir,size),d=along(at.s,j.s,at.dir),reach=(size.length+j.v.length)/2+1
   if(o===null||d<-reach)continue
   if(!size.truck){if(!at.side&&o<usual(j.s,size)&&d>0&&d<reach+30&&d<(me.past?.d??1e9))me.past={by:j.v,d,reach}}
   // Also when that is the usual place: alone, a truck keeps nearer to the middle.
   else if(!me.hold&&d<close&&d<reach+2+lead(Math.abs(u.o-o))){close=d;me.avoid=o;me.near=d>0&&d<reach+3}
  }
  // A nose out of a side street is in our way. It goes back in.
  if(me.past&&!u.pass&&t-me.still>4){
   const w=[...users].find(w=>{
    if(w===u||!live(w,t)||!w.turn.side||w.turn.back||t-w.turn.still<3||t<(w.turn.tired||0))return false
    const d=along(at.s,w.turn.s,at.dir)
    return d>-size.length&&d<me.past.d+me.past.reach+3
   })
   if(w)w.turn.back={left:w.turn.size.length+1,by:u,since:t}
  }
  // It stands against our front corner. Neither forward nor sideways helps, so back
  // up a little.
  if(!(Math.abs(u.o-me.o)<.05)){me.o=u.o;me.slid=t}
  if(me.avoid!=null&&!me.back&&me.block&&handles(me.block)&&t-Math.max(me.still,me.slid)>3&&t>=(me.tired||0))me.back={left:2,by:me.block,since:t}
  // Whoever plans to swing out has room beside it. Stay behind, or back up again.
  if(at&&!at.side&&!me.back&&!u.pass&&jams.length)for(const w of users)if(w!==u&&live(w,t)&&w.turn.dir===at.dir&&w.turn.past&&!w.turn.side&&!w.pass&&!w.turn.back){
   const d=along(at.s,w.turn.s,at.dir),need=(size.length+w.turn.size.length)/2+1
   if(d<=0||d>need+stopping(v))continue
   me.hold??={by:w}
   if(d<need-.7&&t-me.still>2&&t>=(me.tired||0))me.back={left:need-d,by:w,since:t}
   break
  }
  if(me.yield){
   const {to,until}=me.yield,a=u.body||u,b=to.body||to
   const f=(b.x-a.x)*Math.sin(a.yaw)+(b.z-a.z)*Math.cos(a.yaw)
   if(t>until||!live(to,t)||f<-(a.length+b.length)/2||f>35)me.yield=null
   else me.hold??={by:to}
  }
  if(!me.back&&t-me.still>3)untie(u,t)
  return me
 }
 function ahead(u){
  const own=u.body||u,zone=brakingZone({x:own.x,z:own.z,yaw:own.yaw,width:own.width,length:own.length},.72)
  let found=null
  // wish: the next small step, which was refused because of somebody beside us.
  const wish=u.turn.wish
  world.some(own,v=>{
   const back=(v.x-own.x)*Math.sin(own.yaw)+(v.z-own.z)*Math.cos(own.yaw)<0
   if((back||!overlaps(zone,v,.17))&&!(wish&&blocks(own,v,back?-.03:.055,wish)))return false
   found=v;return true
  })
  return found
 }
 // Follow who waits for whom. A ring never dissolves by itself, so the driver with
 // the shortest way out of it reverses.
 function untie(u,t){
  const next=q=>q.turn.hold?.by||q.turn.block&&unit(q.turn.block),ring=[u]
  let q=next(u)
  while(q&&q!==u&&live(q,t)&&!q.turn.back&&t-q.turn.still>2&&!ring.includes(q)){ring.push(q);q=next(q)}
  if(q!==u||ring.length<2)return
  // Back to the nearest place where these two fit side by side.
  const way=w=>{
   const {s,dir,size,side}=w.turn,other=next(w).turn
   // Back into the side street.
   if(side)return size.length+1
   let d=0
   if(dir&&other.dir===-dir){
    while(d<200&&s-dir*d>0&&s-dir*d<count&&(!beside(Math.round(s-dir*d),size,other.size)||jams.some(j=>s-dir*d>=j.from&&s-dir*d<=j.to&&tight(j,w.turn,other))))d++
   }
   return Math.max(d+1.5,Math.min(9,size.length+3))
  }
  // A truck cannot reverse over the end of its round trip.
  const end=w=>{const s=w.turn.s-w.turn.dir*way(w);return w.turn.size.truck&&(s<0||s>count)}
  const cost=w=>way(w)+(t<(w.turn.tired||0)||end(w)?1e3:0)
  const w=ring.reduce((a,b)=>cost(b)<cost(a)?b:a)
  if(cost(w)>=1e3)return
  w.turn.back={left:way(w),by:next(w),since:t}
 }
 // Report a step backwards. by: what stands behind, when the step was not possible.
 function backed(u,metres,by,t){
  const me=u.turn,b=me.back
  b.left-=metres
  if(metres){b.since=t;me.still=t}
  const q=by&&unit(by)
  // The next in line has to make room first.
  if(q?.turn&&q!==b.by&&!q.turn.back&&live(q,t)&&t>=(q.turn.tired||0))q.turn.back={left:b.left+.5,by:b.by,since:t}
  if(b.left>0&&t-b.since<6)return
  if(b.left>0)me.tired=t+25
  else{
   // The other one goes first now.
   for(const z of zones)if(z.inside.has(u))z.inside.set(u,{since:t})
   me.yield={to:b.by,until:t+20}
  }
  me.back=null;me.still=t
 }
 // First thing that stands in the way of a step back to p. The one in front may
 // stay as close as it is.
 function behind(u,p){
  const own=u.body||u,area={x:p.x,z:p.z,yaw:p.yaw,width:own.width,length:own.length}
  if(avatar&&touches(avatar,area,.5))return avatar
  let found=null
  world.some(own,v=>{
   const back=(v.x-p.x)*Math.sin(p.yaw)+(v.z-p.z)*Math.cos(p.yaw)<0
   if(!overlaps(area,v,back?.3:0)||separation(area,v)>separation(own,v))return false
   found=v;return true
  })
  return found
 }
 // Who cannot go on because of u.
 const behindUs=u=>[...users].find(w=>w!==u&&live(w,now)&&w.turn.block&&unit(w.turn.block)===u)
 // Whether somebody comes the other way, also from behind the next bend.
 function oncoming(u,t){
  const {s,dir}=u.turn
  for(const w of users)if(w!==u&&live(w,t)&&w.turn.dir===-dir){
   const d=along(s,w.turn.s,dir)
   if(d>-14&&d<62)return true
  }
  return false
 }
 // Who waits where, for an officer or a sign: the stretch, the side, how long. still
 // is the parked vehicle that causes it, closed tells that there is no way past.
 function waiting(){
  const list=[]
  for(const u of users){
   const h=live(u,now)&&u.turn.hold
   if(h?.zone)list.push({from:h.zone.from,to:h.zone.to,dir:u.turn.dir,unit:u,for:h.by,since:u.turn.wants.get(h.zone)??u.turn.still,still:h.still||h.zone.jams[0]?.v,closed:!!h.still})
  }
  return list
 }
 // Where a vehicle of the village drives on the main road, or null beside it.
 const on=p=>nearest(p,9,.7)
 function nearest({x,z,yaw},near,straight=0){
  let best=null
  for(const q of samples){
   const t=Math.min(q.end-q.start,Math.max(0,(x-q.x)*q.dx+(z-q.z)*q.dz)),d=(x-q.x-t*q.dx)**2+(z-q.z-t*q.dz)**2
   if(d>=near)continue
   const along=Math.sin(yaw)*q.dx+Math.cos(yaw)*q.dz
   if(Math.abs(along)>=straight){near=d;best={s:q.start+t,dir:Math.sign(along)}}
  }
  return best
 }
 const within=s=>zones.some(z=>s>=z.from-1&&s<=z.to+1)
 // Nearest place on the main road, whatever the distance.
 const at=({x,z})=>nearest({x,z,yaw:0},1e9)
 merge()
 return {length,lane,at,order,zones,part,handles,follow,oncoming,backed,behind,behindUs,waiting,on,within}
}
