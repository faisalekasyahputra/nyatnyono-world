import {vehicleId} from './armada.js'
import {whenPainted} from './load-model.js'
import {cycle,quality} from './hari.js'
import {perjalanan} from './perjalanan.js'
import {dailyWorld} from './daily-world.js'
import {previewEvent,yard} from './kegiatan.js'
import {warungView} from './warung.js'
import {routine,reserveHomes} from './routine.js'
import {schedule,residents,startLife,resident,remember,directory} from './npc-memory.js'
import {survey,streetURL} from './survey.js'
import {shopSite,atMart,martHit} from './mart.js'
import {shopping} from './shopping.js'
import {locomotion} from './locomotion.js'
import {atlas} from './atlas.js'
import {onLand} from './coast.js'
import {consoleUI,sites,coastalSites,shops as shopPoints,gateway,placeName} from './pintasan.js'
import {scooters} from './scooters.js'
import {footsteps} from './pov.js'
import {T,scene,group,V,PI,cos,sin,batch,animate,mesh,texture} from './kit.js'
import {buildGeo,elevation,data,updateStreets,pavingAt} from './geo.js'
import {landAt} from './tanam.js'
import {guardAt} from './medan.js'
import {stairFloor} from './tangga.js'
import {polygon,trunk,collect,blocked,screens,obstacle} from './halang.js'
import {forest} from './pohon.js'
import {settings,setSetting,onSetting} from './setelan.js'
import {nearestRoad,lotIndex,distanceTo} from './tapak.js'
import {streetLamps,headlamp} from './lampu.js'
import {edgeDistance} from './coast.js'
import {mainTraffic} from './traffic.js'
import {villageTraffic} from './lalu-lintas.js'
import {linmas} from './linmas.js'
import {tokoHit} from './umi.js'
import {bayAt} from './cars.js'
import {balai,person,hall,outside,inside,floor,model,tileAt} from './warga.js'
import {registration,el,local,reachable} from './registry-ui.js'
import {profiler} from '../qa/profile.mjs'
const clamp=T.MathUtils.clamp,hypot=Math.hypot
schedule(routine,reserveHomes)
startLife()
const clerkLife=resident('hall','Petugas desa','Balai Desa','Mengurus administrasi','Rina Utami')
const shopLife=resident('mart','Kasir','SM Mart','Melayani transaksi','Laras Wati')
const view=el('view'),panel=el('panel')
el('storage').textContent=document.body.hasAttribute('data-server')?'SQLite lokal':'Mode mandiri'
const renderer=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance'})
const camera=new T.PerspectiveCamera(57,1,.065,760)
// Dropping the caster updates every material. Switching the whole shadow map
// off would leave the last shadows frozen on the ground.
let shade=true
const graphics=quality(renderer,on=>{shade=on;if(sun)sun.castShadow=on&&settings.bayangan})
var sun
let story
function resize(){
 graphics.resize();camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<1?71:56;camera.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
function roomHit(x,z){
 const p=inside(x,z),a=Math.abs(p.x),b=p.z
 if(a>12||b>12||b< -5.7)return false
 if(p.x>3.37&&p.x<11.58&&Math.abs(b-9.05+.39*(p.x-7.41))<.49)return true
 if(p.x>6.3&&p.x<10.55&&b>5.37&&b<7.97)return true
 if(a>8.61||b>6.49)return false
 if(b< -4.42||a>7.75&&b<3.35||a>.51&&Math.abs(b-3.13)<.48||p.x>4.33&&b<6.25&&b>3.1)return true
 if(a<3.26&&b<-.52&&b>-2.48)return true
 if((Math.abs(a-2.18)<.55||Math.abs(p.x+8.04)<.56)&&Math.abs(b-5.25)<.54)return true
 return false
}
buildGeo({polygon,collect,coast:true});batch(undefined,scene,425)
const clerk=balai(collect),actor=person(scene)
const woods=forest({renderer,coast:true,occupied:(x,z,r)=>bayAt(x,z,r)||blocked(x,z,r)||tokoHit(x,z)||martHit(x,z)||roomHit(x,z),trunk,elevation,mode:()=>graphics.mode})
actor.pivot.life={}
clerk.pivot.life=clerkLife
const lamps=streetLamps({trunk,occupied:(x,z,r)=>woods.trodden(x,z,1.05)||bayAt(x,z,r)||blocked(x,z,r)||tokoHit(x,z)||martHit(x,z)||roomHit(x,z),keep:(x,z)=>edgeDistance(x,z)<0})
const beam=headlamp()
const steps=footsteps(actor.shirt,()=>settings.goyang)
sun=new T.DirectionalLight(0xffe5bd,2.03)
const sky=new T.HemisphereLight(0xe8f8ff,0xffdeb9,1.78)
scene.add(sun,sun.target,sky)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{top:21,bottom:-21,left:-21,right:21,near:1,far:110})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.025;sun.shadow.bias=-.00017
scene.fog=new T.FogExp2(0xc7e0de,.0038)
const dome=mesh(scene,new T.SphereGeometry(725,24,15),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 horizon,zenith; varying float y;void main(){gl_FragColor=vec4(mix(horizon,zenith,smoothstep(-.04,.54,y)),1.);
 #include <colorspace_fragment>
 }`}))
dome.castShadow=false;dome.renderOrder=-10
const daylight=cycle(scene,sun,sky,dome)
const shadow=mesh(scene,new T.PlaneGeometry(1.25,.78),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(64,64,c=>{
 const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#24180799');g.addColorStop(1,'#24180700');c.fillStyle=g;c.fillRect(0,0,64,64)
})}))
shadow.rotation.x=-PI/2;shadow.castShadow=false
const position=outside(0,14.8)
const motion=locomotion({position,canStep:(x,z)=>!hit(x,z,false)&&!rides.occupied({x,z})&&!rides.fleet.bumps(x,z)&&Math.abs(floor(x,z)-floor(position.x,position.z))<.47})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let routeYaw=null
let lift=0,rise=0,settle=0
let mode=0,follow=true,arm=0,groundY,lookSpeed=0
let yaw=hall.yaw,pitch=.09,distance=4.65,facing=yaw+PI,fast=false,joyX=0,joyY=0,drag=null,pointer=null,records=[],clock=0
const keys=new Set(),models=new Map()
function update(rows){
 records=rows.filter(h=>h.status!=='Ditolak')
 for(const [key,m] of models){
 if(!records.some(h=>identity(h)===key)){
 scene.remove(m.node);m.node.traverse(o=>{if(o.geometry?.type==='BufferGeometry')o.geometry.dispose()});models.delete(key)
 }
 }
 for(const row of records){
 const k=identity(row)
 if(models.has(k))continue
 const {x,z}=local(row),p=inside(x,z)
 const mapped=tokoHit(x,z)||blocked(x,z,3.6)||Array.from(models.values()).some(m=>!m.mapped&&Math.abs(x-m.x)<6.5&&Math.abs(z-m.z)<6.5)||Math.abs(p.x)<13&&Math.abs(p.z)<12||nearRoad(x,z)
 models.set(k,{x,z,mapped,node:model(row,x,z,mapped)})
 }
 if(hit(position.x,position.z,false))go({...position})
}
function identity(h){return [h.lat,h.lon,h.status,h.warna,h.lantai].join('/')}
function nearRoad(x,z){
 for(const [,type,p] of data.ways)for(let i=1;i<p.length;i++){
 const [a,b]=p[i-1],[c,d]=p[i],u=c-a,v=d-b
 const f=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
 if(hypot(x-a-u*f,z-b-v*f)<(type==='tertiary'?6.5:5))return true
 }
 return false
}
// soft=false lets the player onto verandas. Everyone else walks around them.
function hit(x,z,soft=true){
 if(martHit(x,z)||!onLand(x,z)||tokoHit(x,z)||roomHit(x,z)||blocked(x,z,.33,soft))return true
 for(const m of models.values())if(!m.mapped&&Math.abs(x-m.x)<3.33&&Math.abs(z-m.z)<3.33)return true
 return false
}
const sight=(x,z,soft=true)=>martHit(x,z)||!onLand(x,z)||tokoHit(x,z)||roomHit(x,z)||screens(x,z,soft)
// Roofs reach about a metre beyond the walls. Above head height they hide the player.
const eaves=(x,z)=>{const p=inside(x,z);return Math.abs(p.x)<9.6&&p.z<6.8&&p.z>-6||!!obstacle(x,z,1.05,false,.5)}
function clear(){
 motion.reset();lookSpeed=0
 if(document.pointerLockElement===view)document.exitPointerLock()
 rides.stopInput()
 keys.clear();joyX=joyY=0;drag=pointer=null;el('stick').firstElementChild.style.transform=''
}
function show(title){
 clear();el('heading').textContent=title;const main=el('content');main.replaceChildren()
 if(!panel.open)panel.showModal()
 panel.scrollTop=0;return main
}
function close(){panel.close();clear()}
el('close').onclick=close
panel.onclose=clear
function warp(p,angle=hall.yaw){
 story?.leave();lastAction=''
 routeYaw=null;lift=rise=settle=0;rides.end();clear();streetCam(false);selectedPoint=null;focusHome=null;Object.assign(position,p);yaw=angle;facing=yaw+PI;pitch=.09;distance=4.65;arm=0;groundY=undefined
}
let focusHome=null,selectedPoint,lastAction=''
function go(p){
 for(let r=11;r<=60;r+=2)for(let i=0;i<24;i++){
 const a=i*PI/12,x=p.x+sin(a)*r,z=p.z+cos(a)*r
 if(!hit(x,z)&&Array.from({length:7},(_,k)=>k+1).every(d=>!hit(x+sin(a)*d,z+cos(a)*d))){
 warp({x,z},a);pitch=.022;return
 }
 }
 warp(outside(0,12.55))
}
function atHallDoor(){
 const {x,z}=inside(position.x,position.z)
 return Math.abs(x)<.735&&z>=3.12&&z<4.34
}
function desk(){
 close()
 if(atHallDoor())warp(outside(0,.91))
 else mapUI.navigate({...outside(0,3.87),title:'Pintu Balai Desa'})
}
function atDesk(){
 const {x,z}=inside(position.x,position.z)
 return Math.abs(x)<1.11&&z<1.24&&z>=.17
}
const rides=scooters({camera,actor,position,hit,sight,eaves,clear,shadow,onFoot(a){
 clear();streetCam(false);yaw=a+PI;pitch=.04;facing=a;distance=4.45;groundY=undefined;arm=0;lastAction=''
}})
mainTraffic(elevation,position,rides.fleet)
const localTraffic=villageTraffic(position,rides.fleet,hit)
const guards=linmas({position,rides,hit})
const review=survey({show,position,hit,visit(p){
 close();warp({x:p.x,z:p.z},p.yaw);streetCam(true)
 selectedPoint=p
}})
el('survey').onclick=review
const timeOfDay=()=>story.state.minutes*60
const village=dailyWorld({position,rides,hit,clerk,player:actor.pivot,timeOfDay,day:()=>story.state.day,travel(p){
 close();warp({x:p.x,z:p.z},p.a);streetCam(true);pitch=.14
}})
el('directory').onclick=()=>directory(show('Kabar warga'),village.visit,timeOfDay())
const buy=shopping(show,()=>remember(shopLife,'sale','Melayani belanja pemain'))
el('bag').onclick=()=>buy(false)
const reg=registration({show,close,go:p=>{go(p);focusHome=p},desk,atDesk,position,update})

let street=false,panorama=false
const labels=['Ikuti avatar','Mata avatar','Dekat bahu','Pandangan jauh']
function streetCam(b,next=b?1:0){
 steps.reset();motion.turn();street=b;panorama=false;mode=next
 distance=[4.65,0,2.48,7.4][mode];arm=0
 el('camera').textContent='Kamera · '+labels[(mode+1)%4]
 document.body.dataset.view=mode
}
function setFollow(b){
 follow=b;motion.turn()
 el('followCam').textContent=follow?'Arah kamera · Otomatis':'Arah kamera · Bebas'
 el('followCam').setAttribute('aria-pressed',follow)
}
el('followCam').onclick=()=>{setSetting('ikut',!follow);rides.notice(el('followCam').textContent)}
onSetting(name=>{
 if(!name||name==='grafis')graphics.set(settings.grafis)
 sun.castShadow=shade&&settings.bayangan
 if(follow!==settings.ikut||!name)setFollow(settings.ikut)
 el('fps').hidden=!settings.fps
 document.body.classList.toggle('quietKeys',!settings.petunjuk)
})
streetCam(false)
function shop(index){
 const [,p,a]=shopPoints[index];warp(p,a);streetCam(true);panorama=true;pitch=[-.052,.023,-.032,-.021][index];Array.from(el("angles").children).forEach((b,k)=>b.setAttribute("aria-pressed",k===index))
}
el('toko').onclick=()=>shop(0)
for(const [i,name] of ['Simpang','Teras','Samping','Gang'].entries()){
 const b=document.createElement('button')
 b.textContent=name;b.onclick=()=>shop(i);el('angles').append(b)
}
if(location.hash==='#toko-umi')shop(0)
el('camera').onclick=()=>{
 if(story?.indoors)return rides.notice('Seret layar untuk menoleh')
 if(rides.active)return rides.switchCamera()
 const next=panorama?0:(mode+1)%4
 streetCam(next===1,next);pitch=clamp(pitch,-.14,.66);rides.notice(labels[mode])
}

function choice(box,title,fn){
 const b=document.createElement('button');b.className='choice';b.textContent=title
 b.onclick=()=>{close();fn()};box.append(b);return b
}
function gateView(){
 const p=gateway()
 warp({x:p.x,z:p.z},p.yaw);streetCam(true);pitch=-Math.atan2(3.1,p.distance)
 selectedPoint={...p,title:'Gapura utama'}
}
function ride(kind,here=false,start=false){
 if(story?.indoors||story?.loading)return rides.notice('Gunakan garasi di rumah')
 if(rides.active||lift>0||rise>0)return
 routeYaw=null
 const heading=yaw+PI
 streetCam(false);focusHome=null
 rides.mount(kind,heading,camera,here,start)
}
el('rideChooser').onclick=()=>el('viewCars').click()
function quickMotor(){
 if(story.indoors||story.loading)return
 if(rides.active||lift>0||rise>0)return
 routeYaw=null;streetCam(false);focusHome=null
 rides.quickMotor(camera,yaw+PI)
}
el('quickMotor').onclick=quickMotor
el('rideCamera').onclick=()=>rides.switchCamera()
el('dismount').onclick=()=>rides.dismount(camera)
const selector=consoleUI({ride,
 world:true,groups:[['Jelajah',['rideChooser','camera','followCam','pillion','crashSound','toko','toMap','survey','real']],['Warga',['returnHome','wardrobe','directory','bag','my','markHome']]],
 pause:clear,gate:gateView,
 start(){streetCam(false);pitch=.04},
 arrive(p){
 reg.clear()
 if(p.gate)return gateView()
 if(p.shop!=null)return shop(p.shop)
 if(p.group||hit(p.x,p.z))go(p)
 else warp({x:p.x,z:p.z},p.yaw)
 if(p.id==='mart'){streetCam(true);pitch=-.095}
 if(p.id==='coast')pitch=.29
 selectedPoint={...position,title:p.title,id:p.id}
 if(p.id==='bus'&&camera.aspect<1)yaw=.855
 }
})
const mapUI=atlas({position,clear,rides,hit,records:()=>records,faceRoute(p){
 if(!follow)return
 panorama=false;motion.reset()
 routeYaw=Math.atan2(position.x-p.x,position.z-p.z)
}})
// Put a stuck player back on open tarmac, facing along the street.
function unstick(){
 if(story?.indoors)return rides.notice('Pilih Keluar ke jalan di menu Perjalanan')
 const p={...position}
 for(let r=0;r<140;r+=2)for(let i=0;i<(r?14:1);i++){
  const a=i*PI/7,road=nearestRoad(p.x+sin(a)*r,p.z+cos(a)*r,30)
  if(!road||road.s.half<1.4||hit(road.x,road.z)||rides.occupied(road)||![0,1,2,3,4,5].every(k=>!hit(road.x+sin(k*PI/3),road.z+cos(k*PI/3))))continue
  // A rider keeps the motorcycle, the passenger and the paid trip.
  if(rides.bike&&rides.phase==='drive'){
   if(!rides.relocate({x:road.x,z:road.z,yaw:Math.atan2(road.s.dx,road.s.dz)}))continue
  }else warp({x:road.x,z:road.z},Math.atan2(-road.s.dx,-road.s.dz))
  rides.notice('Kembali ke jalan');return
 }
}
story=perjalanan({camera,rides,position,mapUI,show,close,choice,warp,unstick,clear,buy,hit:(x,z)=>hit(x,z,false),getYaw:()=>yaw,shirt:actor.shirt})
story.start()
const eventPreview=previewEvent(location.hash)
if(eventPreview){
 Object.assign(story.state,eventPreview)
 warp(outside(-3.7,13.9),hall.yaw);streetCam(true);pitch=.159
 selectedPoint=yard
}
if(['#hutan','#laut'].includes(location.hash))selector.arrive(coastalSites[location.hash==='#laut'?1:0])
if(location.hash==='#sm-mart')selector.arrive(shopSite)
if(location.hash==='#rumah-penduduk'){
 warp({x:1403.6,z:716.88},-1.01);streetCam(true);pitch=-.035
}
if(location.hash==='#rumah-terawat'){
 warp({x:1438.18,z:586.41},-1.15);streetCam(true);pitch=-.082
}
if(location.hash==='#terminal')selector.arrive(sites.find(p=>p.id==='bus'))
if(location.hash==='#warung-terminal'){
 const {x,z,yaw}=warungView()
 warp({x,z},yaw);streetCam(true);pitch=-.101
 selectedPoint={x,z,title:'Warung · Terminal Nyatnyono'}
}
if(location.hash==='#survei')review()
if(location.hash==='#rute')el('mapKey').click()
if(/^#naik-(beat|vespa|supra|aerox|rxking|mio|veloz|innova|cub|pcx|drag|cafe|vario|lx|rz|kuhl|a90|l300|bus[1-6]?|truck(?:[7-9]|1[0-3]))$/.test(location.hash))ride(vehicleId(location.hash.slice(6)),false,true)
function setShirt(c){
 actor.shirt.color.set(c)
 try{localStorage.setItem('nw-shirt',c)}catch{}
}
const outfits={'Hijau pinus':'#147560','Merah bata':'#a83825','Biru laut':'#265597','Kunyit':'#d89825','Gading':'#fff0c8'}
try{const c=localStorage.getItem('nw-shirt');if(Object.values(outfits).includes(c))setShirt(c)}catch{}
el('wardrobe').onclick=()=>{
 const box=show('Pakaian avatar')
 for(const [title,c] of Object.entries(outfits)){
 const b=choice(box,title,()=>setShirt(c))
 b.insertAdjacentHTML('beforeend','<span class="swatch" style="background:'+c+'"></span>')
 }
 box.insertAdjacentHTML('beforeend','<p>Seret kamera untuk melihat avatar dari depan. Gunakan joystick atau WASD untuk berjalan. Pilih Lari atau tahan Shift untuk mempercepat.</p>')
}
function interact(){
 if(lift>0||rise>0||story.loading||panorama&&!story.indoors)return
 const task=story.action()
 if(story.indoors||task)return story.interact(task)
 if(rides.active)return rides.dismount(camera)
 const bike=rides.nearby()
 if(bike&&!panorama)return ride(bike.kind,true)
 if(atMart(position))return buy()
 if(atDesk()){remember(clerkLife,'desk','Menyambut pemain di loket');reg.form()}
 else if(atHallDoor())desk()
}
el('action').onclick=interact
el('markHome').onclick=()=>{if(!rides.active)reg.mark()}
const stick=el('stick')
function push(e){
 if(pointer!==e.pointerId)return
 const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
 const radius=b.width*.31,f=Math.max(radius,hypot(x,y))
 joyX=x/f;joyY=y/f
 stick.firstElementChild.style.transform='translate('+joyX*radius+'px,'+joyY*radius+'px)'
}
stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);push(e)}
stick.onpointermove=push
stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
 if(e.pointerId===pointer){pointer=null;joyX=joyY=0;stick.firstElementChild.style.transform=''}
}
function footSurface(x,z,localHall){
 if(tileAt(x,z,localHall))return 'keramik'
 if(stairFloor(x,z,-Infinity)>-Infinity)return 'paving'
 const paved=pavingAt(x,z)
 if(paved)return paved
 // Roads and raised floors take priority over streams at crossings.
 const stream=nearestRoad(x,z,.48,true)
 if(stream&&guardAt(x,z)<.5)return stream.gap<-.15?'air':'lumpur'
 if(woods.trodden(x,z))return edgeDistance(x,z)>0?'tanah':'paving'
 const land=landAt(x,z)
 if(land===3||edgeDistance(x,z)>0)return 'daun'
 if(land===6||lotIndex.at(x,z,2).some(r=>distanceTo(r,x,z)<2))return 'tanah'
 return 'rumput'
}
function leap(){
 if(!story.indoors&&!rides.active&&!lift&&!rise&&!settle&&!panorama)rise=3.45
}
el('leap').onclick=leap
el('run').onclick=()=>{fast=!fast;el('run').setAttribute('aria-pressed',fast)}
function look(dx,dy){
 const k=settings.kamera/100
 dx*=k;dy*=settings.balik?-k:k
 if(story.indoors)return story.look(dx,dy)
 routeYaw=null
 if(rides.active)return rides.orbit(dx,dy)
 motion.turn()
 yaw-=dx*.0055;pitch=clamp(pitch+dy*.004,street?-.98:-.2,street?1.16:1.03)
}
view.ondblclick=async e=>{
 if(e.pointerType==='touch'||!matchMedia('(pointer:fine)').matches||!view.requestPointerLock)return
 try{await view.requestPointerLock()}catch{rides.notice('Seret layar untuk menoleh')}
}
document.addEventListener('pointerlockchange',()=>{
 drag=null
 if(document.pointerLockElement===view)rides.notice('Mouse mengatur kamera · Esc untuk lepas')
})
view.onpointerdown=e=>{if(!document.pointerLockElement){view.setPointerCapture(e.pointerId);drag=e}}
view.onpointermove=e=>{
 if(document.pointerLockElement===view)return look(e.movementX,e.movementY)
 if(e.pointerId!==drag?.pointerId)return
 look(e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e
}
view.onpointerup=view.onlostpointercapture=view.onpointercancel=()=>drag=null
view.onwheel=e=>{e.preventDefault();if(rides.active)return rides.zoom(e.deltaY);distance=clamp(distance+e.deltaY*.004,2.2,7.6)}
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',clear)
const controls={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowRight:'KeyD',ArrowLeft:'KeyA'}
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return
 const code=controls[e.code]||e.code
 if(code==='Escape'&&!e.repeat&&!story.loading){e.preventDefault();return story.pause()}
 if(code==='KeyJ'&&!e.repeat)story.menu()
 if(story.indoors&&['KeyG','KeyV','KeyT','KeyB','KeyC','Space'].includes(code))return
 if(code==='KeyG'&&!e.repeat)village.greet()
 if(code==='KeyE'&&!e.repeat){e.preventDefault();interact()}
 if(code==='KeyT'&&!e.repeat)quickMotor()
 if(code==='KeyB'&&!e.repeat&&!rides.active)el('rideChooser').click()
 if(code==='Space'){
  if(!rides.active&&!e.repeat)leap()
  if(rides.active)keys.add(code)
  e.preventDefault()
 }
 if(code==='KeyC'&&!e.repeat)rides.lookInside()
 if(code==='KeyV'&&!e.repeat)el('camera').click()
 if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyR','ShiftLeft','ShiftRight'].includes(code)){keys.add(code);e.preventDefault()}
})
window.addEventListener('keyup',e=>keys.delete(controls[e.code]||e.code))
function move(dt){
 const u=keys.has('KeyD')-keys.has('KeyA')+joyX
 const v=keys.has('KeyS')-keys.has('KeyW')+joyY
 if(routeYaw!==null){
  const delta=Math.atan2(sin(routeYaw-yaw),cos(routeYaw-yaw))
  if(drag||hypot(u,v)>.13||Math.abs(delta)<.003)routeYaw=null
  else{
   const mix=reduced.matches?1:1-Math.exp(-dt*7)
   yaw+=delta*mix
   facing+=Math.atan2(sin(routeYaw+PI-facing),cos(routeYaw+PI-facing))*mix
   pitch+=(.11-pitch)*mix
  }
 }
 const run=fast||keys.has('ShiftLeft')||keys.has('ShiftRight')
 const result=motion.update({dt,u,v,run,yaw,facing,follow:follow&&!drag&&!document.pointerLockElement,street})
 yaw=result.yaw;facing=result.facing
 return result.speed
}
function draw(){
 rides.drawMirror(renderer,clock)
 renderer.render(scene,camera)
 if(street&&!panorama&&!rides.active)steps.draw(renderer,camera)
}
let last=performance.now(),tick=0,radarTime=0,beats=0,beatTime=0
function nextFrame(){
 if(!tick++){el('loading').remove();performance.mark('world-ready')}
 requestAnimationFrame(frame)
}
const meter=QA?profiler(renderer):null
if(QA){
 window.residents=residents;window.village=village
 window.guards=guards
 window.measure=()=>meter.report()
 window.footLevel=floor
 window.checkStreet=(x,z)=>!onLand(x,z)?-1:Number(hit(x,z))
}
function frame(now){
 const dt=clamp((now-last)/1000,.0001,.1);last=now
 if(document.hidden||((panel.open||el('shortcuts').open||el('garage').open||mapUI.open)&&tick>1)){meter?.pause();requestAnimationFrame(frame);return}
 clock+=dt
 if(settings.fps){beats++;if(now-beatTime>500){el('fps').textContent=Math.round(beats*1000/(now-beatTime))+' FPS';beats=0;beatTime=now}}
 story.tick(dt)
 if(el('welcome').open&&selectedPoint?.distance!==gateway().distance)gateView()
 const turn=keys.has('KeyR')-keys.has('KeyQ')
 lookSpeed+=(turn-lookSpeed)*(1-Math.exp(-dt*17))
 if(Math.abs(lookSpeed)>.02)look(lookSpeed*385*dt,0)
 if(story.indoors){
  const u=keys.has('KeyD')-keys.has('KeyA')+joyX,v=keys.has('KeyS')-keys.has('KeyW')+joyY
  story.render(dt,renderer,u,v,daylight(story.state.minutes,0,0,0))
  nextFrame();return
 }
 graphics.sample(dt)
 const speed=rides.active?0:move(dt)
 if(rides.active){lift=rise=settle=0;shadow.scale.setScalar(1)}
 if(rides.active)rides.frame(dt,camera,keys,joyX,joyY,!!drag||!!document.pointerLockElement||!!turn)
 const {x,z}=position,y=floor(x,z)
 clerk.update(dt,clock*clerkLife.rate)
 if(rides.active){
 yaw=rides.heading
 }else{
 actor.pivot.position.set(x,y,z);actor.pivot.rotation.y=facing
 shadow.position.set(x,y+.028,z)
 const jumping=lift>0||rise>0
 if(jumping){
  lift=Math.max(0,lift+rise*dt-4.905*dt*dt);rise-=9.81*dt
  if(!lift){rise=0;settle=.18}
 }else settle=Math.max(0,settle-dt)
 const air=T.MathUtils.smoothstep(lift,0,.47)
 const landing=sin(PI*settle/.18)
 const gait=actor.update(dt,clock,speed,air,landing)
 actor.pivot.position.y+=lift
 shadow.scale.setScalar(1-.25*lift)
 const cp=inside(x,z)
 // On touchdown replace the normal stride, including its short recovery.
 if(!lift&&(jumping||!settle&&gait.contact))story.step(footSurface(x,z,cp),gait,jumping)
 const under=Math.abs(cp.x)<9.6&&cp.z<6.8&&cp.z>-6
 const smooth=reduced.matches?1:1-Math.exp(-dt*15)
 groundY=groundY===undefined||Math.abs(y-groundY)>1?y:groundY+(y-groundY)*smooth
 if(!street){
 const goal=under?Math.min(distance,3.25):distance
 const offset=mode===2&&!under?.56:0
 const target=groundY+(reduced.matches?0:.6*lift)+(mode===2?1.47:1.26)
 const dx=sin(yaw)*cos(pitch)+cos(yaw)*offset/goal,dz=cos(yaw)*cos(pitch)-sin(yaw)*offset/goal
 const dy=sin(pitch)+(under?.59:.67)/goal
 let radius=goal
 for(let d=.24;d<=goal+.12;d+=.12){
  const cx=x+dx*d,cz=z+dz*d
  if(sight(cx,cz,false)||rides.blocksView({x:cx,z:cz})||floor(cx,cz)>target+d*dy-.18){radius=Math.max(.15,d-.21);break}
 }
 arm=arm?Math.min(radius,arm+(radius-arm)*smooth):radius
 actor.pivot.visible=arm>1.04
 camera.position.set(x+dx*arm,target+dy*arm,z+dz*arm)
 if(under)camera.position.y=Math.min(camera.position.y,hall.y+2.39)
 const shift=offset*arm/goal
 camera.lookAt(x+cos(yaw)*shift,target+.19*arm/goal,z-sin(yaw)*shift)
 }
 if(street&&speed>.01)panorama=false
 const atBus=selectedPoint?.id==='bus'&&hypot(x-selectedPoint.x,z-selectedPoint.z)<2
 const fov=atBus&&camera.aspect<1?(street?108:88):panorama?(camera.aspect<1?85:x>179&&z> -118?67:58):camera.aspect<1?71:street?65:56
 const wanted=fov+(panorama||atBus?0:settings.pandang)+(reduced.matches||!settings.goyang||panorama?0:clamp(speed-2.25,0,4))
 if(Math.abs(camera.fov-wanted)>.02){camera.fov+=(wanted-camera.fov)*smooth;camera.updateProjectionMatrix()}
 document.body.classList.toggle('panorama',panorama)
 if(street){
 actor.pivot.visible=false;shadow.visible=false

 const eyeY=groundY+(panorama?2.52:1.68)+(reduced.matches?0:lift-.06*landing)
 camera.position.set(x,eyeY,z)
 camera.lookAt(x-sin(yaw),eyeY-Math.tan(pitch),z-cos(yaw))
 steps.update(camera,dt,speed*(1-air))
 }else shadow.visible=true
 rides.walkingCamera(camera,dt)
 }
 const beacon=el('beacon')
 beacon.hidden=true
 if(focusHome){
 const p=focusHome
 if(hypot(x-p.x,z-p.z)>80||!records.some(h=>hypot(local(h).x-p.x,local(h).z-p.z)<.1))focusHome=null
 else{
 camera.updateMatrixWorld()
 const v=V(p.x,elevation(p.x,p.z)+8,p.z).project(camera)
 if(v.z<1&&v.z>0&&Math.abs(v.x)<1){
 beacon.hidden=false;beacon.style.left=clamp((v.x+1)*innerWidth/2,64,innerWidth-64)+'px'
 beacon.style.top=clamp((1-v.y)*innerHeight/2,124,innerHeight-135)+'px'
 }
 }
 }
 dome.position.copy(camera.position)
 const light=daylight(story.state.minutes,x,y,z)
 beam(rides.vehicleBody,1-T.MathUtils.smoothstep(light,.18,.62))
 updateStreets(x,z,14)
 for(const fn of animate)fn(clock,camera)
 village.frame(clock)
 rides.fleet.avoid(dt)
 if(!lastAction||now>=radarTime){
 radarTime=now+95
 const gaze=camera.getWorldDirection(V())
 mapUI.update(Math.atan2(-gaze.x,-gaze.z))
 const dist=hypot(x-hall.x,z-hall.z)
 const bike=panorama?null:rides.nearby()
 const task=panorama||lift>0||rise>0?null:story.action()
 const state=panorama||lift>0||rise>0?'road':task||(rides.active?'drive':bike?(bike.staffed?'take':'')+bike.kind:atMart(position)?'mart':atDesk()?'counter':atHallDoor()?'hall':'road')
 if(lastAction!==state){
 lastAction=state
 el('cta').classList.toggle('mission',!!task)
 el('cta').hidden=state==='road'||state==='drive';el('markHome').hidden=state!=='road'||!reachable(x,z)
 el('keys').textContent=rides.active?'W gas · S rem / mundur · A D belok · Spasi rem · V kamera · C penumpang · E keluar':'WASD jalan · T motor · B garasi · Spasi lompat · V kamera · M peta · F layar penuh'
 el('action').textContent=bike?(bike.staffed?'Rebut ':'Naik ')+rides.nameOf(bike):state==='mart'?'Belanja di SM Mart':state==='counter'?'Daftarkan rumah':state==='hall'?'Ke loket warga':'Tandai rumah di sini'
 el('prompt').textContent=bike?(bike.staffed?'Ambil alih kemudi · E':bike.car?'Pintu sopir · E':'Motor parkir · E'):state==='mart'?'Kasir · E':state==='counter'?'Petugas Balai Desa':state==='hall'?(matchMedia('(pointer: coarse)').matches?'Masuk ke kantor':'Masuk ke kantor · E'):'Bawa titik ini ke Balai Desa'
 if(task){
  el('action').textContent=task
  el('prompt').textContent=(task==='Masuk Toko Umi'?'Rumah':'Terminal Nyatnyono')+' · E'
 }
 }
 const nearest=data.places.reduce((a,b)=>hypot(x-a[1],z-a[2])<hypot(x-b[1],z-b[2])?a:b)
 const shopDist=hypot(x-177,z+128)
 const inLane=hypot(x-178,z+113)<8
 const customView=inLane||dist<23||shopDist<=16
 const byShop=shopDist<dist&&shopDist<16&&(panorama||shopDist<9||dist>19)
 const link=inLane?'-7.1492549,110.385601&heading=311':byShop?(x<173?'-7.1490413,110.3855367&heading=160':x<183?'-7.1490698,110.3856631&heading=232':'-7.1490332,110.3857061&heading=232'):'-7.1490332,110.3857061&heading=357'
 el('real').href=selectedPoint?.street&&hypot(x-selectedPoint.x,z-selectedPoint.z)<3?selectedPoint.street:customView?'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+link:streetURL(position,Math.atan2(-gaze.x,-gaze.z))
 el('area').textContent=!reachable(x,z)?(selectedPoint?.id==='coast'?'Tebing laut':'Hutan pesisir')+' · Nyatnyono':inLane?'Gang musala · Nyatnyono':byShop?'Toko Umi · Jl. Hasan Munadi':dist<19?'Balai Desa · Simulasi':selectedPoint&&hypot(x-selectedPoint.x,z-selectedPoint.z)<26?selectedPoint.title:placeName(nearest[0])+' · Balai Desa '+Math.round(dist)+' m'
 }
 if(QA)meter.frame(now,draw);else draw()
 if(QA)window.worldRide={position:{x,z},phase:rides.phase,pov:rides.pov,progress:rides.progress,vehicle:rides.name,yaw,facing,mode,speed,arm,lift}
 nextFrame()
}
// Let the driver build all shaders side by side before the first picture.
renderer.debug.checkShaderErrors=location.search.includes('shader')
camera.position.set(position.x,floor(position.x,position.z)+2.2,position.z)
camera.updateMatrixWorld();daylight(story.state.minutes,position.x,floor(position.x,position.z),position.z)
for(const fn of animate)fn(0,camera)
Promise.all([renderer.compileAsync(scene,camera).catch(()=>{}),whenPainted(el('loading'))]).then(()=>requestAnimationFrame(frame))
