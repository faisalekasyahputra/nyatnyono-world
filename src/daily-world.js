import {say,react} from './expression.js'
import {T,scene,box,group,animate} from './kit.js'
import {pilgrim} from './ziarah.js'
import {floor,hall,outside} from './warga.js'
import {residents,remember} from './npc-memory.js'
import {wib,clockText,timeScale} from './routine.js'
import {walkers} from './parking.js'
import {eventAt,gathering,sweep} from './kegiatan.js'
import {level} from './setelan.js'
import {nearestStreet} from './roadside.js'
import {clearanceAt} from './lebar.js'

const palette=[0x205947,0x904538,0xa97a3c,0x3c5287,0xf3e3bf,0x863966,0x427c81,0x504364]
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// How far beside the middle of the road people walk: clear of two trucks that pass.
function verge({p,q}){
 const road=nearestStreet((p.x+q.x)/2,(p.z+q.z)/2,2)
 return road?Math.max(1.26,road.s.main?clearanceAt(road.s.half*2)+.2:road.s.half+.3):1.26
}
export function dailyWorld({position,hit,rides,travel,clerk,player,timeOfDay=wib,day=()=>1}){
 const meeting=gathering(position)
 const hud=document.getElementById('dayPreview'),[caption,next,exit]=hud.children
 let preview=null,lastSocial=0,lastMessage=0
 const pool=[],actors=new Map()
 // Whoever was placed at the bus terminal spends the working hours right there.
 const menunggu=walkers.filter(w=>/^(lot|terminal)-/.test(w.life.id))
 const hitung=T.Object3D.prototype.updateMatrixWorld
 for(const w of menunggu){
  w.life.station=w.actor;w.cincin=w.life.id.split('-').map(Number);w.hadap=w.actor.rotation.y;w.isyarat=0;w.panggul=w.actor.getObjectByName('Pelvis')
  w.panggul.updateMatrixWorld=function(f){if(!this.diam)hitung.call(this,f)}
 }
 let lensa
 animate.push((t,camera)=>lensa=camera)
 const titik=new T.Vector3(),arah=new T.Vector3()
 const terlihat=o=>!!lensa&&o.getWorldPosition(titik).sub(lensa.position).lengthSq()<60*60&&titik.dot(lensa.getWorldDirection(arah))>0
 // Waiting in a ring: everyone breathes and blinks, one at a time does the talking.
 let giliran=0
 function mengobrol(t){
  // Every other frame up close, every fourth further off: breathing needs no more.
  giliran++
  lensa?.getWorldDirection(arah)
  for(const [i,w] of menunggu.entries()){
   const {actor,origin,life,cincin,panggul}=w
   if(!origin||!life.now||!actor.visible||!actor.parent.visible)continue
   const jarak=near(life.now,position)
   const belakang=lensa&&(life.now.x-lensa.position.x)*arah.x+(life.now.z-lensa.position.z)*arah.z<-1
   // Between turns, out of reach and behind the camera the pose rests and costs nothing.
   if(panggul.diam=w.lalu!=null&&(belakang||jarak>26||(i+giliran)%(jarak<10?2:4)>0))continue
   const dt=Math.min(.1,t-(w.lalu??t)),disapa=conversation?.r===life;w.lalu=t
   w.isyarat=T.MathUtils.damp(w.isyarat,disapa||Math.floor(t/4.3+cincin.at(-2))%5===cincin.at(-1)?.8:0,4,dt)
   const putar=(disapa?Math.atan2(position.x-life.now.x,position.z-life.now.z)-actor.parent.rotation.y:w.hadap)-actor.rotation.y
   actor.rotation.y+=Math.atan2(Math.sin(putar),Math.cos(putar))*(1-Math.exp(-5*dt))
   actor.pose(i*.91,0,t+i*3.1,w.isyarat)
  }
 }
 const button=document.getElementById('greetNpc')
 let nearest,conversation,lastTime,lastPreview
 function greet(){
  if(!nearest||rides.active||conversation)return
  const r=nearest,now=performance.now()/1000
  const question='Halo, '+r.data.name.split(' ')[0]+'!'
  const reply=r.now?.key==='bersih'?'Ayo bantu sapu halaman!':r.now?.key==='kumpul'?'Monggo, ikut ngopi!':
   r.data.counts.greeting?'Ketemu lagi!':r.data.trait==='Ramah'?'Halo, mampir dulu!':'Monggo, Mas!'
  conversation={r,reply,answer:now+1.12,end:now+3.35}
  if(!preview)remember(r,'greeting','Bertukar salam di jalan dengan pemain')
  say(player.life,question,0,1);say(r,reply,1.12,1.88)
  react(player.life,1,3.3);react(r,1,4)
  rides.notice('Kamu · '+question)
 }
 button.onclick=greet
 function stop(){preview=null;hud.hidden=true}
 exit.onclick=stop
 next.onclick=()=>{
  const order=[1,2,5,6,7,8,9,10]
  visit(preview.r,order[(order.indexOf(preview.index)+1)%order.length])
 }
 function visit(r,index){
  stop()
  const day=r.day,entry=day.entries[index]
  if(index>0){
   preview={r,index,start:performance.now(),at:entry.at+(index===10?-3*timeScale:.05)}
   hud.hidden=false
  }
  let p=index===-1&&r.now?.slot!=null?r.now:day.state(preview?.at??(index===0?0:timeOfDay()))
  if(p.key==='work'&&r.station&&!day.service){r.station.getWorldPosition(titik);p={...p,x:titik.x,z:titik.z}}
  let spot
  for(const range of [3.6,2.8,2,1.2])for(let j=0;j<16&&!spot;j++){
   const a=p.yaw+Math.PI*.36+j*Math.PI/8
   const x=p.x+range*Math.sin(a),z=p.z+range*Math.cos(a)
   if(!rides.occupied({x,z})&&[.25,.5,.75,1].every(k=>!hit(p.x+(x-p.x)*k,p.z+(z-p.z)*k)))spot={x,z,a}
  }
  if(!spot){spot={...day.home,a:0}}
  if(p.key==='work'){
   if(r.id==='mart')spot={x:1019.21,z:-1092.57,a:-1.64}
   if(r.id==='hall')spot={...outside(0,1.43),a:hall.yaw-.21}
   if(r.id==='umi')spot={x:175.7,z:-130.6,a:Math.PI}
  }
  travel(spot)
  if(!preview)rides.notice(r.data.name+' · '+(index===0?'Rumah #'+day.home.id:p.label))
 }
 function exchange(list,now){
  const cells=new Map()
  for(const r of list){
   const p=r.now
   if(r.data.lastChat&&now-r.data.lastChat<600)continue
   if(!['shop','work','worship','shopping','out','return'].includes(p.key)||r.skip||r.until>now)continue
   const x=Math.floor(p.x/2),z=Math.floor(p.z/2)
   let peer
   for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    const b=cells.get(i+','+j)
    if(b&&!(b.until>now)&&!(b.lastPeer===r.id&&now-b.until<1200)&&near(b.now,p)<1.95)peer=b
   }
   if(!peer){cells.set(x+','+z,r);continue}
   const pair=[r,peer]
   say(r,p.key==='shop'?'Belanja apa?':'Monggo, mampir!',0,1.22)
   say(peer,p.key==='shop'?'Beli '+peer.day.item+'.':'Matur nuwun!',1.32,1.36)
   for(const a of pair){
    const other=a===r?peer:r
    a.data.lastChat=now
    a.peer=other;a.until=now+110;a.lastPeer=other.id
    const friends=a.data.friends??={}
    const count=friends[other.id]=(friends[other.id]||0)+1
    remember(a,'chat',(count===1?'Berkenalan dengan ':'Mengobrol lagi dengan ')+other.data.name)
   }
   if(near(p,position)<14&&now>lastMessage+5){
    lastMessage=now
    rides.notice(r.data.name+' · '+(p.key==='shop'?'Belanja apa?':'Monggo, mampir!')+'   /   '+peer.data.name+' · '+(p.key==='shop'?'Beli '+peer.day.item+'.':'Matur nuwun!'))
   }
  }
 }
 function frame(t){
  const now=Date.now()/1000
  const time=preview?Math.min(86399,preview.at+timeScale*(performance.now()-preview.start)/1000):timeOfDay()
  if(preview)caption.textContent=preview.r.data.name+' · '+clockText(time)+' · '+preview.r.day.state(time).label
  const seek=preview!==lastPreview||lastTime==null||time<lastTime||time-lastTime>timeScale*.2
  lastTime=time;lastPreview=preview
  const seconds=performance.now()/1000
  if(conversation){
   if(seconds>conversation.end)conversation=null
   else if(seconds>conversation.answer&&!conversation.shown){
    conversation.shown=true;rides.notice(conversation.r.data.name+' · '+conversation.reply)
   }
  }
  nearest=null
  let range=4.8
  const list=[],visible=[]
  meeting.update(preview?null:eventAt(day(),time/60),t)
  for(const r of residents.values()){
   if(!r.day)continue
   const model=actors.get(r)
   if(model){
    if(seek){model.at=time;model.last=null;model.w.x=model.w.z=0}
    else if(conversation?.r!==r){
     const dt=Math.max(0,Math.min(.1,t-model.last))
     model.at=Math.min(time,r.day.advance(model.at,dt,r.now.leg))
    }
   }
   const activity=meeting.activity(r)
   if(model&&r.now?.slot!==activity?.slot){model.at=time;model.last=null;model.w.x=model.w.z=0}
   let p=activity||r.day.state(model?.at??time)
   // Work with a body of its own: that is where this resident is, not at a building.
   const pos=!r.day.service&&r.station
   if(pos){
    const hadir=p.key==='work'&&!r.onBoard
    // Nobody pops up or vanishes in front of the player.
    if(hadir){pos.getWorldPosition(titik);p={...p,x:titik.x,z:titik.z}}
    const tampak=hadir&&near(position,p)<60
    if(pos.visible!==tampak&&(seek||!terlihat(pos)))pos.visible=tampak
    r.day.job=r.data.location
   }
   r.now=p
   const gap=near(position,p)
   if(!rides.active&&!r.onBoard&&(gap<range||preview?.r===r&&gap<4.8)&&!['pray','home'].includes(p.key)&&!(/^(route|terminal)-/.test(r.id)&&p.key==='work')){
    range=preview?.r===r?0:gap;nearest=r
   }
   r.skip=r.onBoard||p.key==='home'||(p.key==='work'&&(r.day.service||!!pos||r.id.startsWith('route-')&&preview?.r!==r))
   if(!preview){
    const previous=r.lastStage
    if(previous&&previous!==p.key){
     const log={work:'Tiba di '+r.day.job,shop:'Membeli '+r.day.item+' di '+r.day.shopName,pray:'Beribadah di Masjid Subulussalam',home:'Pulang ke rumah'}
     if(log[p.key])remember(r,p.key,log[p.key])
     if(p.key==='shop'){
      const seller=residents.get(r.day.shopName==='SM Mart'?'mart':'umi')
      if(seller&&seller!==r&&seller.day?.state(time).key==='work'){
       remember(seller,'sale','Melayani '+r.data.name+' membeli '+r.day.item)
       remember(r,'purchase','Dilayani '+seller.data.name+' di '+r.day.shopName)
      }
     }
    }
    r.lastStage=p.key
   }
   if(r.skip)continue
   list.push(r)
   if(near(position,p)<72)visible.push(r)
  }
  button.hidden=!nearest||!!conversation
  if(!button.hidden){
   const label='Sapa '+nearest.data.name.split(' ')[0]+' · G'
   if(button.textContent!==label)button.textContent=label
  }
  if(!preview&&now-lastSocial>=1){lastSocial=now;exchange(list,now)}
  for(const w of walkers)if(w.life?.day&&!w.daily&&w.life.station!==w.actor)w.actor.visible=false
  const pemilik=residents.get('umi');if(pemilik?.station&&pemilik.now)pemilik.station.visible=pemilik.now.key==='work'
  mengobrol(t)
  const cashier=residents.get('mart');if(cashier?.station&&cashier.now?.key!=='work')cashier.station.visible=false
  clerk.pivot.visible=!residents.get('hall')?.now||residents.get('hall').now.key==='work'
  visible.sort((a,b)=>a===preview?.r?-1:b===preview?.r?1:near(position,a.now)-near(position,b.now))
  const active=new Set(visible.slice(0,level('warga',[14,28,42])))
  for(const [r,model] of actors)if(!active.has(r)){
   model.actor.visible=false;pool.push(model);actors.delete(r)
  }
  const placed=[]
  for(const r of active){
   const p=r.now,n=r.day.n
   let model=actors.get(r)
   if(!model){
    const style=r.id==='mart'?8:r.id==='umi'?9:n%8
    const k=pool.findIndex(m=>m.style===style)
    if(k<0){
     model=pilgrim(scene,0,0,0,style===8?0xc72022:style===9?0x953e36:palette[style],style===8?0x24354c:palette[(style+3)%8],style>=8||style%2===0,true)
     model.style=style
     const bag=model.bag=group(model.hands[1],.018,-.215,.008)
     box(bag,0xecc890,0,0,0,.23,.29,.16)
     for(const side of [-1,1])box(bag,0xaf7e42,.045*side,.18,0,.014,.11,.014)
     model.w={daily:true,actor:model.actor,space:.65,look:.86,patience:.4,wait:0,reaction:11,x:0,z:0}
     walkers.push(model.w)
    }else model=pool.splice(k,1)[0]
    model.last=null;model.at=time;model.walk=0;model.gesture=0;model.distance=0
    model.actor.life=r
    Object.assign(model.w,{life:r,x:0,z:0,alert:false,wait:0,nextMemory:0})
    actors.set(r,model)
   }
   const {actor,step,w}=model
   w.preview=!!preview
   w.space=Math.min(.92,.55+(r.data.counts.avoid||0)*.025)
   w.look=Math.min(1.25,.72+(r.data.counts.avoid||0)*.04)
   let x=p.x,z=p.z
   const moving=p.leg!=null
   const clear=(x,z)=>!hit(x,z)&&!rides.occupied({x,z})&&placed.every(q=>(q.x-x)**2+(q.z-z)**2>.54**2)
   if(moving){
    const leg=r.day.legs[p.leg],edge=leg.edges.find(e=>e.end>=p.dist),room=Math.min(p.dist,leg.length-p.dist)*.5
    if(edge)for(const wide of [edge.verge??=verge(edge),1.26]){
     const side=Math.min(wide,room),u=p.x+side*Math.cos(p.yaw),v=p.z-side*Math.sin(p.yaw)
     if(clear(u,v)){x=u;z=v;break}
    }
   }
   if(!clear(x,z)){
    outer:for(let radius=.58;radius<4.6;radius+=.58)for(let i=0;i<12;i++){
     const a=i*Math.PI/6,u=x+radius*Math.sin(a),v=z+radius*Math.cos(a)
     if(clear(u,v)){x=u;z=v;break outer}
    }
   }
   // A corner, a different free shoulder or a vehicle sidestep must not
   // turn into a sprint. Keep the base route separate from fleet avoidance.
   const reset=model.last==null
   const dt=reset?0:Math.min(.1,Math.max(0,t-model.last))
   const dx=x-model.x,dz=z-model.z
   const gap=reset?0:Math.hypot(dx,dz)
   const delta=Math.min(gap,dt*(r.day.speed+.16))
   // Caught behind a corner: after two seconds take the straight way back.
   if(gap<.3)model.caught=0
   if(gap>delta){
    x=model.x+dx*delta/gap;z=model.z+dz*delta/gap
    // They wait beside a vehicle, or walk round it.
    const inside=rides.occupied(model),stop=(x,z)=>hit(x,z)&&!(model.caught>2)||!inside&&rides.occupied({x,z})
    if(stop(x,z)){
     if(!stop(x,model.z))z=model.z
     else if(!stop(model.x,z))x=model.x
     else{x=model.x;z=model.z}
    }
   }
   const travel=reset?0:Math.hypot(x-model.x,z-model.z)
   if(!(model.caught>2))model.caught=travel<delta*.3?(model.caught||0)+dt:0
   model.x=x;model.z=z;model.last=t
   placed.push({x,z,r})
   const velocity=dt?Math.min(1,travel/dt/.81):Number(moving)
   model.distance+=travel
   model.walk=reset?velocity:T.MathUtils.damp(model.walk,velocity,12,dt)
   actor.visible=true;actor.position.set(x,floor(x,z),z)
   const chatting=!preview&&r.until>now+107&&r.peer?.now&&near(r.peer.now,p)<3
   const facing=placed.find(v=>v.r===r.peer)||r.peer?.now
   let heading=chatting?Math.atan2(facing.x-x,facing.z-z):p.yaw
   model.bag.visible=['shop','worship','return'].includes(p.key)
   if(conversation?.r===r)heading=Math.atan2(position.x-x,position.z-z)
   const praying=p.key==='pray'
   if(praying)actor.position.y=4.65
   const sweeping=p.key==='bersih'&&conversation?.r!==r
   const phase=sweeping?t*(2.57+.081*p.slot)+1.69*p.slot:0
   const bow=sweeping?.22+.063*Math.sin(phase):praying?T.MathUtils.smoothstep(Math.sin((model.at-p.at)*.66/timeScale),.3,.91):0
   const change=heading-actor.rotation.y
   actor.rotation.y=reset?heading:actor.rotation.y+Math.atan2(Math.sin(change),Math.cos(change))*(1-Math.exp(-8*dt))
   const gesture=chatting||conversation?.r===r?1:p.key==='kumpul'?.4+.38*Math.sin(t*1.8+p.slot):p.key==='shop'?.56:0
   model.gesture=T.MathUtils.damp(model.gesture,gesture,7,dt)
   actor.surface=praying?null:floor
   step(model.distance,model.walk,t+n%12,model.gesture,bow,model.bag.visible)
   sweep(model,phase,sweeping)
  }
 }
 return {frame,visit,stop,greet}
}
