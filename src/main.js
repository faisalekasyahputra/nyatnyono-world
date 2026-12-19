import {setupConsole} from './console.js'
import {T,V,C,scene,animate,batch,sin,cos,max,min,PI} from './kit.js'
import {atmosphere,terrain,terraces,greenery,skyColor} from './valley.js'
import {village,windows} from './village.js'
import {life} from './life.js'
import {controls,el} from './controls.js'
import {profiler} from '../qa/profile.mjs'

const canvas=el('scene'),loading=el('load')
function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(50,1,.17,610)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,1.65,Math.sqrt(3150000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 const hemi=new T.HemisphereLight(0xfff8ed,0xeac4a0,1.9)
 const sun=new T.DirectionalLight(0xffedd0,2.07)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-49,right:49,top:47,bottom:-47,near:1,far:200})
 sun.shadow.normalBias=.041;sun.shadow.bias=-.00022
 scene.add(hemi,sun)
 scene.fog=new T.FogExp2(0xe1f1dd,.0062)
 atmosphere();terrain();terraces();greenery();village();life();batch()
 function light(i){
 const [top,low,haze,tone,a,b,lamp,sky,base,dir]=[
 [0x4bb8ff,0xfff5d6,0xb8deda,0xffffff,1.42,2.64,0xfff0d7,0xe0f5ff,0xd0c6f7,[-66,71,23]],
 [0x9983bb,0xffc476,0xffc496,0xffb98f,1.51,2.45,0xff9b47,0xffe2f4,0xffbea6,[72,34,25]],
 [0x0a1639,0x435a90,0x375887,0x354e83,.89,.83,0xbcdcff,0x90b2ff,0x706296,[-47,62,-50]]][i]
 skyColor(C(low),C(top),C(tone));scene.fog.color.set(haze)
 hemi.intensity=a;hemi.color.set(sky);hemi.groundColor.set(base)
 sun.intensity=b;sun.position.set(...dir);sun.color.set(lamp)
 windows.emissive.set([0x000000,0xbd6725,0xffb547][i])
 renderer.shadowMap.needsUpdate=true;document.body.classList.toggle('night',i===2)
 }
 const shots=[
 [0,9.1,-1,66,.135,0,50],
 [5,8.5,-4,30,.178,-.35,48],
 [-2.1,3.1,13.8,11,.195,.45,57],
 [27,3.43,3,12.4,.234,.1,54],
 [-25,3.75,11,15,.398,-.71,59]]
 let pose=shots[0].slice(),from=pose.slice(),to=pose.slice(),progress=1,fov=pose[6],t=0
 function go(i){
 document.body.classList.toggle("closeup",i!==0)
 from=pose.slice();to=shots[i].slice();progress=0;fov=to[6]
 to[5]+=Math.round((from[5]-to[5])/(2*PI))*2*PI
 }
 function zoom(factor){fov=min(78,max(18,fov*factor))}
 const names=['Panorama','Masjid','Kampung','Sendang','Sawah']
 const ui=controls(names,go,zoom,light)
 document.body.insertAdjacentHTML('beforeend','<a id="backMap" href="index.html#peta"><i class="chev left"></i>Peta 3D</a>')
 setupConsole({art:true,sites:names.map((title,i)=>({title,symbol:title,i})),arrive:p=>ui.select(p.i),
 groups:[['Jelajah',['tour','backMap']],['Setelan',['time','menu','sound','full','reset','plus','minus']]]})
 function manual(){progress=1;ui.stop()}
 const points=new Map()
 function pinch(){
 const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);manual();points.set(e.pointerId,e)}
 canvas.onpointermove=e=>{
 const prev=points.get(e.pointerId);if(!prev)return
 if(points.size===2){
 const d=pinch();points.set(e.pointerId,e);zoom(d/max(1,pinch()))
 }else{
 pose[5]-=(e.x-prev.x)*.005;pose[4]=max(.085,min(1.34,pose[4]+(e.y-prev.y)*.004))
 points.set(e.pointerId,e)
 }
 }
 canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=e=>points.delete(e.pointerId)
 canvas.onwheel=e=>{e.preventDefault();manual();zoom(Math.exp(e.deltaY*.001))}
 const meter=QA?profiler(renderer):null
 if(QA)window.measure=()=>meter.report()
 let last=performance.now(),first=true
 function frame(now){
 const dt=min(.12,max(0,(now-last)*.001));last=now;t+=dt
 if(progress<1){
 progress=min(1,progress+dt*.62)
 const s=progress*progress*(3-2*progress)
 for(let j=0;j<6;j++)pose[j]=from[j]+(to[j]-from[j])*s
 }else if(ui.isTour())pose[5]+=dt*.027
 pose[6]+=(fov-pose[6])*(1-Math.exp(-9*dt))
 const [x,y,z,r,p,a,f]=pose,portrait=max(0,1-camera.aspect)
 const reach=r*(1+portrait*.52)
 camera.position.set(x+reach*cos(p)*sin(a),y+reach*sin(p)+sin(progress*PI)*9,z+reach*cos(p)*cos(a))
 camera.lookAt(x,y,z);camera.fov=f+portrait*8;camera.updateProjectionMatrix()
 el('needle').style.transform='rotate('+(-a)+'rad)'
 for(const fn of animate)fn(t,camera)
 if(QA)meter.frame(now,()=>renderer.render(scene,camera));else renderer.render(scene,camera)
 if(first){first=false;loading.style.opacity=0;performance.mark('nyatnyono-ready');setTimeout(()=>loading.remove(),480)}
 requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
try{start()}catch(err){loading.textContent='Desa 3D memerlukan WebGL 2. Aktifkan akselerasi grafis di browser lalu muat ulang.';throw err}
