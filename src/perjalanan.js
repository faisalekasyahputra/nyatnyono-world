import {T} from './kit.js'
import {atUmiDoor,umiDoor} from './umi.js'
import {motorcycles,vehicleId} from './armada.js'
import {weekday,scheduleText,yard,eventAt,eventNames} from './kegiatan.js'
import {route as directions} from './navigator.js'
import {el} from './controls.js'
import {clockText,timeScale} from './routine.js'
import {rumahUmi} from './rumah-umi.js'
import {wakeDuration} from './bangun.js'
import {warungView,lotAngle} from './warung.js'
import {suasana} from './suasana.js'
import {strideCycle} from './pov.js'
import {settings,settingsScreen} from './setelan.js'
import {sites,shops} from './pintasan.js'

const key='nyatnyono-perjalanan-v1',dawn=340
// Present inside the Android and Windows apps only.
const app=window.NyatnyonoApp
const food={...warungView(true),title:'Warung terminal'}
const umi={...umiDoor,title:'Toko Umi'}
const mosque=sites.find(p=>p.site===0)
const price=8000,fare=25000
const rupiah=n=>'Rp'+n.toLocaleString('id-ID')
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))<5000
const stages=['rumah','sarapan','tawaran','antar','selesai']
const hints=[
 'Ambil motor di garasi Toko Umi.',
 'Ikuti rute ke warung di terminal. Turun dari motor dengan E dan dekati meja makan.',
 'Seorang peziarah menunggu di warung terminal. Temui dia untuk menerima pekerjaan.',
 'Antar penumpang ke Masjid Subulussalam. Berhenti di tepi jalan dekat masjid.',
 'Pengantaran selesai. Pulang dan tidur di Toko Umi untuk memulai pagi berikutnya.'
]
function atStall(p){
 const c=Math.cos(lotAngle),s=Math.sin(lotAngle)
 const u=(p.x-202.9)*c-(p.z+249.6)*s,v=(p.x-202.9)*s+(p.z+249.6)*c
 for(const left of [false,true]){
  const n=Math.round((-(left?13.13:10.7)-u)/5.1)
  if(n<0||n>=(left?6:12)||!left&&n===10)continue
  const across=u+(left?13.13:10.7)+n*5.1
  const depth=left?22.47-v:v+3.35
  if(Math.abs(across)<2.18&&depth>1.27&&depth<2.27)return true
 }
 return false
}
function read(){
 try{
  const p=JSON.parse(localStorage.getItem(key))
  if(p?.v===1&&validPoint(p.position)&&Number.isFinite(p.yaw)&&Number.isSafeInteger(p.day)&&p.day>0&&
    Number.isFinite(p.minutes)&&p.minutes>=0&&p.minutes<1440&&stages.includes(p.stage))return p
 }catch{}
}
export function perjalanan({camera,rides,position,mapUI,show,close,choice,warp,unstick,clear,buy,hit,getYaw,shirt}){
 const playing=!location.hash||location.hash==='#rumah-umi'
 const preview=location.hash==='#bangun-tidur'
 const saved=playing&&read()
 const state={minutes:playing||preview?dawn:690,day:1,stage:'rumah',owed:0}
 if(saved)Object.assign(state,{minutes:saved.minutes,day:saved.day,stage:saved.stage,
  owed:saved.owed===price?price:0})
 const audio=suasana(),roomSteps=strideCycle(),badge=el('journey')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let finished=false,home,indoors=false,asleep=false,shot=null,elapsed=0,meters=0,previous,loading=false
 function setShot(time){
  shot=time;dirty=true
  document.body.classList.toggle('waking',time!=null)
  document.body.classList.toggle('wakeShot',time!=null&&time>=0)
  el('view').style.opacity=''
 }
 let lastBadge='',lastPrompt='',lastAudio=1,lastDraw=0,dirty=true
 const area=()=>home.pos.x<-3?'Kamar':home.pos.x<3?'Ruang tamu':'Garasi'
 const target=()=>state.stage==='antar'?mosque:['sarapan','tawaran'].includes(state.stage)?food:umi
 const stop=()=>distance(position,mosque)<19
 const route=()=>mapUI.navigate(target())
 const clock=()=>clockText(state.minutes*60)
 function save(){
  if(!playing||loading||finished)return false
  const p=mapUI.goal
  const data={...state,v:1,position:{x:position.x,z:position.z},yaw:getYaw(),
   indoors,asleep,room:indoors?home.pos:null,meters,vehicle:rides.vehicle,parking:rides.parking(),
   passenger:!!rides.bike?.pillion,goal:p?{title:p.title,x:p.x,z:p.z}:null}
  try{localStorage.setItem(key,JSON.stringify(data));elapsed=0;return true}catch{return false}
 }
 function enter(sleep=false){
  warp({x:umi.x,z:umi.z},shops[1][2]);mapUI.navigate(null);el('rideNote').hidden=true
  home??=rumahUmi()
  roomSteps.reset()
  indoors=true;asleep=sleep;setShot(sleep?-1:null)
  Object.assign(home.pos,sleep?{x:-5.57,z:-1.83,yaw:-2.51,pitch:.095}:{x:1.25,z:2.53,yaw:.335,pitch:.188})
  document.body.classList.remove('panorama')
  document.body.classList.add('atHome')
  el('keys').textContent='WASD jalan · Seret untuk melihat · E interaksi · J perjalanan'
  lastPrompt='';dirty=true
 }
 function leave(){
  if(indoors){
   indoors=false;asleep=false;setShot(null)
   document.body.classList.remove('atHome')
  }
  // Fast travel ends a paid trip. The customer stays at the terminal.
  if(state.stage==='antar'&&!loading){
   state.stage='tawaran';meters=0;previous=null
   mapUI.navigate(null);rides.notice('Jemput kembali peziarah di terminal')
  }
 }
 function garage(){
  setShot(null);clear();roomSteps.reset()
  Object.assign(home.pos,{x:3.91,z:2.19,yaw:-.53,pitch:.328});dirty=true
 }
 function outside(){
  warp({x:umi.x,z:umi.z},-Math.PI/2);save()
 }
 function depart(to,point,kind=state.motor||'beat'){
  const next=directions(point,to,{drive:true}).find(p=>distance(p,point)>9)||to
  const yaw=Math.atan2(next.x-point.x,next.z-point.z)
  return rides.mount(kind,yaw,camera,false,false,{x:point.x,z:point.z,yaw})
 }
 async function collect(kind='beat'){
  if(loading)return
  outside()
  loading=true;rides.choosePassenger(false)
  await depart(food,{x:190.4,z:-131.4},kind)
  loading=false
  if(rides.bike){
   state.motor=kind
   if(state.stage==='rumah')state.stage='sarapan'
   if(state.stage!=='selesai')route()
  }else{
   // Going back inside clears the note, so repeat why the ride did not start.
   const why=el('rideNote').textContent
   enter();if(why)rides.notice(why)
  }
  save()
 }
 function rest(){
  // After midnight tick() has already started the day the player wakes up in.
  if(state.minutes>=dawn)state.day++
  state.minutes=dawn
  if(state.stage==='selesai')state.stage='rumah'
  enter(true);audio.wake();save()
 }
 function roomAction(){
  if(asleep){
   asleep=false;clear();audio.wake()
   setShot(reduced.matches?null:0);save();return
  }
  if(shot!=null){setShot(null);clear();return}
  if(home.pos.x>=3)return collect()
  if(home.pos.x<-3&&state.stage!=='selesai')return garage()
  const box=show('Rumah Toko Umi')
  choice(box,'Ke garasi motor',garage)
  choice(box,'Keluar ke jalan',outside)
  choice(box,'Tidur sampai besok pagi',rest)
 }
 function render(dt,renderer,u,v,light){
  // Still rooms need an occasional repaint for lighting and late textures.
  const now=performance.now()
  if(!dirty&&!u&&!v&&(shot==null||asleep)&&now-lastDraw<(asleep?65:200))return
  lastDraw=now;dirty=false
  if(asleep)shot=reduced.matches?-1:-1-now/1000
  else if(shot!=null){
   shot+=dt
   if(shot>=wakeDuration){setShot(null);clear()}
   else{
    const cut=wakeDuration-.19
    el('view').style.opacity=String(T.MathUtils.smoothstep(Math.abs(shot-cut),0,.19))
   }
  }
  const cinematic=shot!=null&&shot<wakeDuration-.19
  const {x,z}=home.pos
  home.step(dt,camera,shot==null?u:0,shot==null?v:0,light,cinematic?shot:null,shirt.color)
  if(shot==null&&(u||v)){
   const gait=roomSteps.update(dt,Math.hypot(home.pos.x-x,home.pos.z-z)/dt)
   if(gait.contact)audio.step('keramik',gait)
  }else roomSteps.reset()
  const label=area()
  const title=asleep?'Bangun pagi':shot!=null?'Lewati animasi':label==='Garasi'?'Ambil Honda BeAT':label==='Kamar'&&state.stage!=='selesai'?'Ke garasi':'Pilih kegiatan'
  if(title+label!==lastPrompt){
   lastPrompt=title+label
   el('area').textContent='Toko Umi · '+label
   el('prompt').textContent=(asleep?'Selamat pagi, Nyatnyono':label+' · Toko Umi')+'  ·  E'
   el('action').textContent=title;el('cta').hidden=false
  }
  renderer.render(home.scene,camera)
 }
 function action(){
  if(indoors||rides.active||loading)return
  if(playing&&atStall(position)){
   if(state.stage==='sarapan')return 'Beli sarapan'
   if(state.stage==='tawaran')return 'Temui peziarah'
  }
  if(atUmiDoor(position))return 'Masuk Toko Umi'
 }
 async function accept(){
  if(loading||state.stage!=='tawaran'||!atStall(position))return
  loading=true;rides.choosePassenger(true)
  await depart(mosque,position)
  loading=false;rides.choosePassenger(false)
  if(!rides.bike?.pillion)return
  state.stage='antar';meters=0;previous={...position}
  route();save()
 }
 function interact(title){
  if(indoors)return roomAction()
  if(!title||title!==action())return
  if(title==='Masuk Toko Umi'){enter();save();return}
  if(state.stage==='sarapan'){
   const box=show('Warung Makan · Terminal')
   const tab=buy.balance()<price
   box.innerHTML='<div class="funds"><span>Nasi kuning & teh hangat</span><strong>'+rupiah(price)+'</strong></div><p>Saldo '+rupiah(buy.balance())+(tab?' · Bayar dari ongkos ojek pertama.':'')+'</p>'
   choice(box,tab?'Bayar setelah mengantar':'Bayar dan sarapan',()=>{
    if(state.stage!=='sarapan')return
    if(tab)state.owed=price
    else if(!buy.change(-price))return
    state.stage='tawaran';mapUI.navigate(null);save()
    rides.notice('Sarapan selesai · Ada peziarah mencari ojek')
   })
  }else if(state.stage==='tawaran'){
   const box=show('Ojek peziarah')
   box.innerHTML='<p>“Mas, bisa antar saya ke Masjid Subulussalam? Saya mau ziarah.”</p><div class="funds"><span>Ongkos perjalanan</span><strong>'+rupiah(fare)+'</strong></div>'
   choice(box,'Terima dan berangkat',accept)
  }
 }
 function menu(){
  const box=show('Perjalanan · Hari '+state.day+' · '+weekday(state.day))
  box.innerHTML='<div class="funds"><span>'+clock()+' WIB</span><strong>'+rupiah(buy.balance())+'</strong></div><p></p>'
  box.querySelector('p').textContent=playing?hints[stages.indexOf(state.stage)]:'Mode kunjungan. Progres permainan utama tetap aman.'
  if(playing){
   if(indoors){
    if(shot!=null)choice(box,asleep?'Bangun pagi':'Lewati animasi',roomAction)
    else{
     choice(box,'Ke garasi',garage)
     choice(box,'Pilih motor untuk berangkat',()=>{
      const picker=show('Garasi Toko Umi')
      for(const [kind,name] of Object.entries({beat:'Honda BeAT',vespa:'Vespa',...motorcycles}))
       choice(picker,name,()=>collect(kind))
     })
     choice(box,'Keluar dari rumah',outside)
     choice(box,'Tidur sampai besok pagi',rest)
    }
   }else choice(box,'Tunjukkan rute · '+target().title,route)
   choice(box,'Simpan sekarang',()=>rides.notice(save()?'Permainan tersimpan':'Belum bisa menyimpan'))
  }else choice(box,'Buka permainan utama',()=>{location.hash='rumah-umi'})
  const event=eventAt(state.day,state.minutes)
  choice(box,event?eventNames[event]+' · Balai Desa':'Jadwal kegiatan warga',()=>{
   const agenda=show('Halaman Balai Desa')
   const text=document.createElement('p')
   text.textContent=weekday(state.day)+' · '+clock()+' WIB. '+scheduleText
   agenda.append(text)
   if(indoors&&shot==null||!indoors)choice(agenda,'Tunjukkan rute ke halaman',()=>{
    if(indoors)outside()
    mapUI.navigate(yard)
   })
   choice(agenda,'Kembali ke perjalanan',menu)
  })
  choice(box,'Pengaturan',options)
 }
 // ---------------------------------------------------------- pause screen
 function restart(){
  // Settings, registered homes and residents' memories stay.
  finished=true
  try{localStorage.removeItem(key);localStorage.removeItem('nw-belanja-1')}catch{}
  history.replaceState(null,'',location.pathname+location.search);location.reload()
 }
 function options(){
  settingsScreen(show,[
   ['Kembali ke jalan terdekat',()=>{close();unstick()}],
   ...(playing?[['Simpan sekarang',()=>save()?'Tersimpan ✓':'Belum bisa menyimpan'],
    ['Mulai permainan baru','ulang','Hapus progres dan uang? Ketuk lagi']]:[])
  ].map(([t,f,c])=>[t,f==='ulang'?restart:f,c]))
 }
 function pause(){
  const box=show('Jeda')
  choice(box,'Lanjutkan',()=>{}).classList.add('main')
  choice(box,'Pengaturan',options)
  choice(box,'Perjalanan dan tugas',menu)
  if(!indoors)choice(box,'Peta dan rute',()=>el('mapKey').click())
  if(playing)choice(box,'Simpan permainan',()=>rides.notice(save()?'Permainan tersimpan':'Belum bisa menyimpan'))
  if(!indoors)choice(box,'Kembali ke jalan terdekat',unstick)
  if(app)choice(box,'Keluar dari game',()=>{save();app.keluar()})
 }
 el('setKey').onclick=pause
 badge.onclick=menu
 el('returnHome').onclick=()=>{
  if(indoors||loading)return
  if(action()==='Masuk Toko Umi')interact('Masuk Toko Umi')
  else mapUI.navigate(umi)
 }
 function tick(dt){
  if(!asleep){
   state.minutes+=dt*timeScale/60
   if(state.minutes>=1440){state.minutes-=1440;state.day++}
  }
  if(state.stage==='antar'&&!loading){
   const bike=rides.bike
   if(bike?.pillion&&['drive','stop'].includes(rides.phase)){
    if(previous)meters+=Math.min(5,distance(previous,position))
    previous={x:position.x,z:position.z}
    if(stop()&&meters>=100&&Math.abs(bike.speed)<.9){
     const reward=fare-state.owed
     rides.dropPassenger();buy.change(reward)
     state.owed=0;state.stage='selesai';previous=null
     mapUI.navigate(null);save()
     rides.notice('Peziarah tiba · +'+rupiah(reward))
    }
   }else if(!bike){
    state.stage='tawaran';previous=null;route();save()
    rides.notice('Perjalanan terputus · Jemput kembali di terminal')
   }
  }
  const job=indoors?'Toko Umi':state.stage==='antar'?(stop()?'Berhenti di masjid':'Antar peziarah'):
   state.stage==='selesai'?'Ojek selesai':state.stage==='tawaran'?'Temui peziarah':
   state.stage==='sarapan'?(atStall(position)&&rides.active?'Turun untuk makan':'Beli sarapan'):'Garasi Umi'
  const label=playing?job:'Perjalanan'
  const stamp=clock()
  if(lastBadge!==stamp+label){
   badge.firstElementChild.textContent=stamp
   badge.lastElementChild.textContent=label;lastBadge=stamp+label
  }
  if((lastAudio+=dt)>.12){audio.update(state.minutes,indoors,rides.bike);lastAudio=0}
  if(playing&&(elapsed+=dt)>5){save();elapsed=0}
 }
 async function start(){
  if(!playing&&!preview)return
  if(!saved){enter(true);return}
  loading=true
  const {room,goal,parking}=saved
  const vehicle=vehicleId(saved.vehicle)
  saved.motor=vehicleId(saved.motor)
  if(['beat','vespa',...Object.keys(motorcycles)].includes(saved.motor))state.motor=saved.motor
  const slots=Array.isArray(parking)?parking.filter(p=>validPoint(p)&&Number.isFinite(p.yaw)).slice(0,11).map(p=>({...p,kind:vehicleId(p.kind)})):[]
  if(saved.indoors){
   enter(!!saved.asleep)
   if(!asleep&&validPoint(room)&&home.clear(room.x,room.z)&&Number.isFinite(room.pitch)&&Number.isFinite(room.yaw))
    Object.assign(home.pos,{x:room.x,z:room.z,yaw:room.yaw,pitch:room.pitch})
  }else{
   warp(hit(saved.position.x,saved.position.z)?umi:saved.position,saved.yaw)
  }
  await rides.restoreParking(slots)
  if(!indoors&&/^(beat|vespa|cub|pcx|drag|cafe|vario|lx|rz|kuhl|a90|bus[1-6]?|l300|truck([7-9]|1[0-3]))$/.test(vehicle)){
   rides.choosePassenger(!!saved.passenger)
   const near=rides.nearby()
   await rides.mount(vehicle,saved.yaw+Math.PI,camera,near?.kind===vehicle,false,
    {x:position.x,z:position.z,yaw:saved.yaw+Math.PI})
   rides.choosePassenger(false)
  }
  meters=Number.isFinite(saved.meters)?saved.meters:0
  if(!indoors&&validPoint(goal)&&typeof goal.title==='string')mapUI.navigate(goal)
  loading=false
 }
 addEventListener('resize',()=>{dirty=true})
 addEventListener('pagehide',save)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
 return {tick,start,render,action,interact,menu,pause,options,leave,save,state,step:audio.step,
  look(dx,dy){if(shot==null){dirty=true;home.pos.yaw-=dx*.0055;home.pos.pitch=T.MathUtils.clamp(home.pos.pitch+dy*.004,-1,1.19)}},
  get indoors(){return indoors},get loading(){return loading}}
}
