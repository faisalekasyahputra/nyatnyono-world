import {routeMenu} from './ruas.js'
import {footsteps} from './pov.js'
import {T,PI,min,max,sin,cos} from './kit.js'
import {el,icon} from './controls.js'
import {itinerary} from './lintasan.js'
import {elevation,data} from './geo.js'
const clamp=T.MathUtils.clamp
export function walking(ui,camera,openRoom,leave){
 const steps=footsteps()
 const trip=itinerary(elevation)
 const {approach,trail,back,legs,office,returnOffice,spring,final:length,at}=trip
 const {marks,stops}=trail,offset=approach.length
 const breaks=[-offset,office,...marks,returnOffice,length]
 const [border,turn,stayMain,mosqueTurn]=approach.distances.map(d=>d-offset)
 const names=['Masjid','Makam','Sendang']
 document.body.insertAdjacentHTML('beforeend',`
 <section id="walking" hidden aria-label="Jalur peziarah">
 <div id="eye"></div>
 <div id="street"><small id="legTitle"></small><div id="roadname"></div></div>
 <dialog id="turns">
 <div class="routeHeading"><h2>Rute jalan kaki</h2><button id="hideTurns" aria-label="Tutup daftar rute">×</button></div>
 <p id="routeIntro"></p>
 <div id="legs"></div>
 <p>Jarak diukur pada peta simulasi. Pilih Street View untuk membandingkan titik saat ini. Letak tangga, pelataran dan tempat berhenti di terminal merupakan perkiraan.</p>
 </dialog>

 <div id="walkMap"><svg viewBox="-80 -80 160 160"><g id="track"></g><circle cx="0" cy="0" r="7" fill="#ffbb51" stroke="white" stroke-width="3"/><path id="facing" fill="none" stroke="#ffdc98" stroke-width="4" d="M-7 -12L0 -19L7 -12"/></svg><span id="travelled"></span></div>
 <div id="walkbar">
 <button id="goInside">Masuk</button>
 <div id="walkhint">Tahan W / S untuk berjalan · Seret untuk melihat</div>
 <div id="walkActions"><button id="endWalk"><i class="chev left"></i>Peta</button><button id="walkJump">Tujuan</button><button id="routeList" aria-haspopup="dialog">Rute <i class="chev down"></i></button><a id="walkView" target="_blank" rel="noopener">Street View <i class="chev"></i></a></div>
 <div id="journey">
 <div id="stations"><button id="toGate">${icon("Gapura")}Gapura</button></div>
 <input aria-label="Posisi sepanjang rute" id="distance" type="range" min="0" max="${length}" step="any" value="0">
 <div id="walkingTools">
 <button id="reverse" aria-label="Mundur" title="Tahan untuk mundur"><i class="chev down"></i></button>
 <button id="move" aria-label="Maju" title="Tahan untuk maju"><i class="chev up"></i></button>
 <button id="autoWalk">Otomatis</button>
 <button id="speed" aria-label="Ubah kecepatan">1×</button>
 <span id="remaining"></span>
 </div></div></div></section>`)
 const slider=el('distance'),keys=new Set(),eye=el('eye'),auto=el('autoWalk')
 let active=false,s=0,run=false,look=0,tilt=0,side=0,drag=null,speed=1,heading=0,snap=true,room=-1,lastS=-1
 const finish=at(length)
 const mapLine=[...approach.samples,...trail.samples,...back.samples].map(p=>p.x+','+p.z).join(' ')+' '+finish.x+','+finish.z
 el('track').innerHTML='<polyline fill="none" stroke="#ffe19f" stroke-width="5" points="'+mapLine+'"/>'
 slider.min=-offset
 const turns=el('turns')
 const showRoute=routeMenu(trip,seek)
 el('routeList').onclick=()=>{clear();showRoute(s)}
 el('hideTurns').onclick=()=>turns.close()
 el('toGate').onclick=()=>seek(-offset)
 el('walkView').onclick=()=>clear()
 function pause(){run=false;auto.textContent='Otomatis';auto.setAttribute('aria-pressed',false)}
 function clear(){keys.clear();drag=null;pause()}
 function center(){look=tilt=side=0;snap=true}
 function seek(v){steps.reset();s=clamp(v,-offset,length);clear();center();lastS=-1}
 for(const [i,name] of names.entries()){
 const b=document.createElement('button')
 b.innerHTML=icon(name)+name
 b.onclick=()=>seek(marks[i]);el('stations').append(b)
 }
 const terminal=document.createElement('button')
 terminal.innerHTML=icon('Bus')+'Terminal';terminal.onclick=()=>seek(length);el('stations').append(terminal)
 slider.oninput=()=>{const v=+slider.value;seek(breaks.find(p=>Math.abs(p-v)<1.3)??v)}
 function start(gate=false,travelled=0){
 ui.stop();seek(gate?travelled-offset:0);active=true;document.body.classList.add('walking')
 el('walking').hidden=false;el('autoWalk').focus({preventScroll:true})
 }
 function end(){
 clear();active=false;el('walking').hidden=true;document.body.classList.remove('walking')
 leave(s>=length-8?'bus':Math.abs(s-office)<12||s>spring+240?'office':s<0?6:s<marks[1]*.5?0:s<marks[1]+74?3:s<485?0:4)
 }
 function toggle(){
 if(run){pause();return}
 if(s>=length-.01)seek(-offset)
 run=true;auto.textContent='Jeda';auto.setAttribute('aria-pressed',true)
 look=tilt=side=0
 }
 el('endWalk').onclick=end;auto.onclick=toggle
 el('speed').onclick=()=>{speed=speed===1?2:speed===2?4:speed===4?8:speed===8?16:1;el('speed').textContent=speed+'×'}
 el('goInside').onclick=()=>{if(room>=0){clear();openRoom(stops[room])}}
 eye.onpointerdown=e=>{eye.setPointerCapture(e.pointerId);drag=e}
 eye.onpointermove=e=>{
 if(e.pointerId!==drag?.pointerId)return
 look-=(e.x-drag.x)*.005;tilt=clamp(tilt+(e.y-drag.y)*.005,-1,1);drag=e
 }
 eye.onpointerup=eye.onlostpointercapture=eye.onpointercancel=()=>drag=null
 eye.ondblclick=center
 const keymap={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
 function press(k){pause();keys.add(k)}
 for(const [id,k] of [['move','w'],['reverse','s']]){
 const b=el(id)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(k)}
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>keys.delete(k)
 b.onclick=e=>{if(!e.detail)seek(s+(k==='w'?1:-1))}
 }
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 document.addEventListener('keydown',e=>{
 if(!active||turns.open||document.body.classList.contains('indoors'))return
 const k=e.key.toLowerCase()
 if(k==='escape'){end();return}
 if(k===' '&&e.target.tagName!=='BUTTON'){if(!e.repeat)toggle();e.preventDefault()}
 if(k==='r')center()
 if(e.target===slider&&keymap[k])return
 if(keymap[k]||['w','a','s','d'].includes(k)){press(keymap[k]||k);e.preventDefault()}
 })
 document.addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(keymap[k]||k)})
 function frame(dt){
 const oldS=s,oldSide=side
 const forward=run?1:keys.has('w')-keys.has('s')
 const next=breaks.find(d=>d>s+.00001)??length
 const attempted=s+forward*dt*1.61*speed
 if(attempted>=next&&run){s=next;pause()}else s=clamp(attempted,-offset,length)
 const lateral=keys.has('d')-keys.has('a')
 side=clamp(side+lateral*dt*1.2,-.76,.76)
 const lower=s>spring?spring:s>marks[1]?marks[1]:-offset
 const upper=s<=marks[1]?marks[1]:s<=spring?spring:length
 const pos=at(s,side),a=at(max(s-2.8,lower)),b=at(min(s+2.8,upper))
 let target=Math.atan2(b.x-a.x,a.z-b.z)
 const incline=Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))
 if(s===0)target=-1.6
 if(s===marks[1])target=-1.73
 if(s===spring)target=-1.94
 if(s===office||s===returnOffice)target=-.05
 if(s===length)target=camera.aspect<1?-.855:-1.02
 const delta=target-heading
 heading=snap?target:heading+Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*6.8))
 snap=false
 camera.position.set(pos.x,pos.y+1.64,pos.z)
 camera.rotation.set(clamp(tilt+incline*.64-.045+(s===marks[1]?.23:0)+.13*clamp(1-(s+offset)/18,0,1),-1.38,1.38),-heading-look,0,'YXZ')
 steps.update(camera,dt,Math.hypot(s-oldS,side-oldSide)/Math.max(dt,.0001))
 camera.fov=camera.aspect<1?87+21*clamp(1-(length-s)/8,0,1):69;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const bearing=(Math.round((heading+look)*180/PI)%360+360)%360
 el('facing').setAttribute('transform','rotate('+bearing+')')
 el('walkView').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+(data.lat-pos.z/data.sz).toFixed(7)+','+(data.lon+pos.x/data.sx).toFixed(7)+'&heading='+bearing
 el('track').setAttribute('transform','translate('+(-pos.x)+' '+(-pos.z)+')')
 if(s!==lastS){
 lastS=s;slider.value=s
 slider.style.setProperty('--at',((s+offset)/(offset+length)*100)+'%')
 const index=max(0,legs.findLastIndex(l=>s>=l.start))
 const leg=legs[index]
 if(el('legTitle').dataset.leg!==String(index)){
 el('legTitle').dataset.leg=index
 el('legTitle').innerHTML='RUAS 0'+(index+1)+' / 05　 '+leg.from+' <i class="chev"></i> '+leg.to
 }
 el('travelled').textContent=Math.round(s-leg.start)+' / '+Math.round(leg.end-leg.start)+' m'
 slider.setAttribute('aria-valuetext',leg.from+' ke '+leg.to+', '+Math.round(s-leg.start)+' meter')
 const found=marks.findIndex(m=>Math.abs(s-m)<3.2)
 room=found
 el('goInside').hidden=found<0
 if(found>=0)el('goInside').innerHTML='Masuk '+names[found]+' <i class="chev"></i>'
 el('roadname').textContent=found>=0?['Masjid Subulussalam','Makam Syekh Hasan Munadi','Sendang Kalimah Toyyibah'][found]:s<0?(s<-offset+32?'Gapura Desa Religi Nyatnyono':s<border?'Jl. Yos Sudarso':s<turn-39?'Jl. Hasan Munadi':s<=turn?'Belok kanan · Jl. Hasan Munadi':s<stayMain-37?'Jl. Hasan Munadi':s<=stayMain+7?'Lurus · Jl. Hasan Munadi':s<mosqueTurn-28?'Jl. Hasan Munadi':s<=mosqueTurn?'Belok kiri · Masjid dan makam':'Menuju Masjid Subulussalam'):trail.landmarks.filter(([d])=>s>=d).at(-1)[1]
 if(s>=spring+3.2)el('roadname').textContent=trip.landmarks.findLast(([d])=>d<=s)[1]
 if(Math.abs(s-office)<10)el('roadname').textContent='Kantor Desa Nyatnyono'
 el('remaining').textContent=s>=length-.01?'Tiba di terminal':max(1,Math.round(leg.end-s))+' m ke '+(index===0||index===3?'kantor':index===4?'terminal':index===1?'makam':'sendang')
 Array.from(el('stations').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===0?s<-offset+32:i===4?s>=length-3:found>=0&&i===found+1))
 }
 return pos
 }
 return {start,clear,end,frame,draw:steps.draw,get active(){return active}}
}
