import {T,sin,cos} from './kit.js'
import {buildRoom} from './ruang.js'
import {el} from './controls.js'

export function visit(renderer,ui,sites,selected){
 const cache={},keys=new Set(),camera=new T.PerspectiveCamera(65,1,.035,60)
 const clamp=T.MathUtils.clamp
 let current=null,yaw=0,pitch=0,fov=65,drag=null
 document.body.insertAdjacentHTML('beforeend',`
 <section id="inside" hidden aria-label="Jelajahi interior">
 <div id="look"></div>
 <div id="roomTitle"><small>NYATNYONO　 /　 REKONSTRUKSI 3D</small><div id="roomName"></div></div>

 <div id="views"><span id="roomHelp">Seret untuk melihat · WASD untuk berjalan</span><div id="angles"></div>
 <div id="steps"><button id="leave"><i class="chev left"></i>Keluar</button><button aria-label="Maju" data-key="w"><i class="chev up"></i></button><button aria-label="Mundur" data-key="s"><i class="chev down"></i></button></div></div>
 </section>`)
 const enter=el('enter'),inside=el('inside'),look=el('look'),angles=el('angles')
 function preset(i){
 const [,x,y,z,X,Y,Z,angle]=current.shots[i]
 camera.position.set(x,y,z)
 yaw=Math.atan2(X-x,z-Z);pitch=Math.atan2(Y-y,Math.hypot(X-x,Z-z));fov=angle
 Array.from(angles.children).forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
 }
 enter.onclick=()=>open(selected())
 function open(id){
 if(![0,3,4].includes(id))return
 ui.stop()
 current=cache[id]??=buildRoom(id)
 renderer.shadowMap.needsUpdate=true
 el('roomName').textContent=sites[id][4]
 angles.replaceChildren()
 current.shots.forEach(([title],i)=>{
 const b=document.createElement('button')
 b.textContent=title;b.onclick=()=>preset(i);angles.append(b)
 })
 preset(0);document.body.classList.add('indoors');inside.hidden=false
 el('leave').focus({preventScroll:true})
 }
 function exit(){
 current=null;keys.clear();drag=null
 inside.hidden=true;document.body.classList.remove('indoors')
 renderer.shadowMap.needsUpdate=true;(document.body.classList.contains('walking')?el('goInside'):enter).focus({preventScroll:true})
 }
 el('leave').onclick=exit
 const stepMap={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
 document.addEventListener('keydown',e=>{
 if(!current)return
 const k=e.key.toLowerCase()
 if(k==='escape'){exit();return}
 if(['+','=','-'].includes(k))fov=clamp(fov+(k==='-'?4:-4),32,90)
 if(stepMap[k]||['w','a','s','d'].includes(k)){
 keys.add(stepMap[k]||k);e.preventDefault()
 }
 })
 document.addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys.delete(stepMap[k]||k)})
 window.addEventListener('blur',()=>{keys.clear();drag=null})
 for(const b of el('steps').querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key)
 b.onclick=e=>{if(e.detail===0)move(.33,b.dataset.key==='w'?1:-1,0)}
 }
 look.onpointerdown=e=>{look.setPointerCapture(e.pointerId);drag=e}
 look.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.pointerId)return
 yaw-=(e.x-drag.x)*.0047;pitch=clamp(pitch+(e.y-drag.y)*.0047,-1.48,1.48);drag=e
 }
 look.onpointerup=look.onpointercancel=look.onlostpointercapture=()=>drag=null
 look.onwheel=e=>{e.preventDefault();fov=clamp(fov+e.deltaY*.033,32,90)}
 function move(dt,forward,side){
 const p=camera.position,[x1,x2,z1,z2]=current.bounds,d=dt*1.85
 const valid=(x,z)=>(!current.canWalk||current.canWalk(x,z))&&!current.blocks.some(([a,b,w,h])=>Math.abs(x-a)<w&&Math.abs(z-b)<h)
 const X=clamp(p.x+d*(sin(yaw)*forward+cos(yaw)*side),x1,x2)
 const Z=clamp(p.z+d*(-cos(yaw)*forward+sin(yaw)*side),z1,z2)
 if(valid(X,p.z))p.x=X
 if(valid(p.x,Z))p.z=Z
 }
 return {open,get active(){return !!current},render(dt,t){
 if(keys.size)move(dt,keys.has('w')-keys.has('s'),keys.has('d')-keys.has('a'))
 camera.aspect=innerWidth/innerHeight
 camera.fov=Math.min(108,fov+Math.max(0,1-camera.aspect)*44)
 camera.rotation.set(pitch,-yaw,0,'YXZ')
 camera.updateProjectionMatrix()
 current.tick?.(t)
 renderer.render(current.scene,camera)
 }}
}
