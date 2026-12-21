import {consoleUI,placeName,sites as shortcuts} from './pintasan.js'
import {T,scene,V,C,batch,animate,mesh,group,blob,rand,pick,PI,sin,cos,min,max} from './kit.js'
import {buildGeo,elevation,data,updateStreets,warm} from './geo.js'
import {streetLife} from './life.js'
import {mainTraffic} from './traffic.js'
import {el,controls,icon} from './controls.js'
import {balai} from './warga.js'
import {polygon,trunk,collect,blocked} from './halang.js'
import {forest} from './pohon.js'
import {tokoHit} from './umi.js'
import {martHit} from './mart.js'
import {walking} from './jalan.js'
import {gatePoint,gateYaw,itinerary} from './lintasan.js'
import {visit} from './kunjungan.js'
import {whenPainted} from './load-model.js'
import {profiler} from '../qa/profile.mjs'
const canvas=el('scene'),loading=el('load')
const clamp=T.MathUtils.clamp
const sites=[
 ['Masjid',-35,-85,13.7,'Masjid Subulussalam','-7.149401,110.3836886',173],
 ['Jalan',-51,-87,3,'Jalan menuju gapura','-7.149401,110.3836886',245],
 ['Gapura',-69,-76,5.9,'Gapura peziarah','-7.149401,110.3836886',242],
 ['Makam',-144,-74,12.2,'Makam Syekh Hasan Munadi','-7.1499624,110.3826652',8],
 ['Sendang',-249,-144,7,'Sendang Kalimah Toyyibah','-7.148764,110.3822907',247]
]
const osm='https://www.openstreetmap.org/'
function decor(){
 document.body.insertAdjacentHTML('beforeend',`<div id="labels"></div>
 <div id="modes"><button id="walk"><svg viewBox="0 0 24 24"><circle cx="14" cy="4" r="2"/><path d="m5 13 2-4 5-2 4 5 4 1M12 7l-2 7 5 3 1 5M10 14l-2 4-4 3"/></svg>Jalan kaki</button><button id="iso"><svg viewBox="0 0 24 24"><path d="m12 2 10 5-10 5L2 7zM2 7v10l10 5 10-5V7M12 12v10"/></svg>Isometrik</button><button id="portal">${icon('Gapura')}Gapura utama</button></div>
 <div id="guide"><button id="help"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Cari titik</button><a id="art" href="Ilustrasi.html">${icon('Panorama')} Ilustrasi desa</a><a id="openWorld" href="World.html#balai-desa">Nyatnyono World <i class="chev"></i></a></div>
 <aside id="location"><span id="site"></span><button id="area">Kawasan</button><a id="compare" target="_blank" rel="noopener">Street View <i class="chev"></i></a><button id="walkGate" hidden>Mulai jalan <i class="chev"></i></button><button id="enter">Masuk <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></aside>
 <footer id="credit"><a title="Buka pusat tampilan di OpenStreetMap" id="coords" target="_blank" rel="noopener"></a> · <a href="${osm}copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a><button id="info">Info</button></footer>
 <dialog id="search"><h2>Cari titik di Nyatnyono</h2>
 <form id="lookup"><label for="query">Tempel koordinat lintang dan bujur dari Google Maps atau OpenStreetMap.</label>
 <input id="query" type="text" required placeholder="-7.150258, 110.384016" autocomplete="off">
 <div id="feedback" role="status"></div>
 <div class="actions"><button type="submit">Tampilkan</button><button type="button" id="cancel">Batal</button></div></form></dialog>
 <dialog id="dialog"><h2>Peta 3D Nyatnyono</h2>
 <p><b>Jalan kaki</b> mengikuti jalur dari masjid melalui Jl. Buntu, naik ke makam, lalu kembali melewati simpang masjid dan Jl. Hasan Munadi ke Gang Mawar. Tahan tombol maju atau mundur, gunakan WASD atau pilih Otomatis. Ketuk dua kali untuk melihat ke depan. Jarak simulasi termasuk akses tangga. <a href="https://www.google.com/maps/dir/?api=1&origin=Masjid+Subulussalam+Nyatnyono&waypoints=Makam+Waliyulloh+Hasan+Munadi+Nyatnyono&destination=Sendang+Kalimah+Toyyibah+Nyatnyono&travelmode=walking" target="_blank" rel="noopener">Bandingkan rute Google Maps</a>.</p>
 <p>Pilih Isometrik untuk melihat desa dari sudut tetap, lalu geser dan perbesar peta. Pilih Gapura utama lalu Mulai jalan untuk rute 2,9 km dari Jl. Yos Sudarso melalui Jl. Hasan Munadi. Setelah Toko Umi, tetap di jalan utama sampai simpang masjid. Tekan Street View untuk membandingkan panorama terdekat. Tinggi jalan, letak pilar, tangga, sambungan gang dan pelataran belum diukur di lapangan.</p>
 <p>Geser peta dengan satu jari atau tombol kiri tetikus. Gunakan dua jari atau roda tetikus untuk memperbesar. Seret dengan tombol kanan atau gunakan tombol panah untuk memutar dan memiringkan kamera.</p>
 <p>Pilih nama dusun untuk mendekat. Klik koordinat di bawah untuk membandingkan titik tengah dengan OpenStreetMap. Kompas menghadap ke utara saat ditekan.</p>
 <p>Di masjid, makam, atau sendang, tekan <b>Masuk</b>. Seret untuk melihat sekeliling, gunakan WASD atau panah untuk berjalan. Pilih sudut pandang di bawah. Tekan Keluar atau Esc untuk kembali.</p>
 <p>Jalan, aliran air, lahan, nama tempat, dan tapak bangunan berasal dari <a href="${osm}copyright" target="_blank" rel="noopener">OpenStreetMap (ODbL)</a>. Relief memakai <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">AWS Terrain Tiles</a> dengan jarak sampel sekitar 30 m.</p>
 <p>Peta mencakup Nyatnyono dan sekitarnya. Titik wisata menggunakan acuan foto Google Maps dan Street View 2021–2026. Interior dibangun sebagai tiga ruang terpisah. Ukuran, sambungan, ornamen, dan bangunan di sekitarnya merupakan perkiraan dari beberapa tahun pemotretan. Serambi, geometri jalan, kios, dan fasad merupakan interpretasi visual. Bentuk kompleks makam dan lokasi persis gapura masih perkiraan. Warna, tinggi bangunan, pepohonan, serta aktivitas warga merupakan ilustrasi. Mode ilustrasi desa memiliki tata letak tersendiri.</p>
 <button id="dismiss">Tutup</button></dialog>`)
 el('info').onclick=()=>el('dialog').showModal()
 el('help').onclick=()=>{el('search').showModal();el('query').focus()}
 el('cancel').onclick=()=>el('search').close()
 el('dismiss').onclick=()=>el('dialog').close()
 const top=document.createElement('button');top.className='pane';top.id='flat';top.title='Tampilan dari atas';top.textContent='2D'
 document.querySelector('.right').prepend(top)
 return [...sites,...data.places].map(([name,x,z,height])=>{
 const item=document.createElement('button')
 item.className='place'+(height<20?' holy':'')+(name==='Nyatnyono'?' main':'')
 item.innerHTML=icon(height<20?name:"pin")+placeName(name);el('labels').append(item)
 return {name,item,x,z,pos:V(x,elevation(x,z)+(height<20?height:4),z)}
 })
}
// Roadside lights are decorative, spaced by route length.
function lamps(){
 const vertices=[]
 for(const [,type,p] of data.ways){
 if(type!=='tertiary'&&type!=='residential')continue
 let next=17
 for(let i=1;i<p.length;i++){
 const [x,z]=p[i-1],[X,Z]=p[i],d=Math.hypot(X-x,Z-z)
 while(next<d){
 const side=type==='tertiary'?3.75:2.52
 const u=x+((X-x)*next+(Z-z)*side)/d,v=z+((Z-z)*next-(X-x)*side)/d
 vertices.push(u,elevation(u,v)+3.8,v);next+=type==='tertiary'?37:63
 }
 next-=d
 }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const mat=new T.ShaderMaterial({uniforms:{warm},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(9200./max(1.,-p.z),5.,62.);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform float warm;void main(){float r=length(gl_PointCoord-.5)*2.;float v=exp(-r*5.)+.74*exp(-r*r*110.);gl_FragColor=vec4(1.,.55,.15,v*warm);}`})
 const lights=new T.Points(geo,mat)
 scene.add(lights);animate.push(()=>lights.visible=warm.value>.1)
}
function traffic(){
 const routes=data.ways.filter(([id,t,p])=>['tertiary','residential'].includes(t)&&p.length>4)
 .map(([id,type,p])=>{
 const distances=[0];let d=0
 for(let i=1;i<p.length;i++){
 d+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);distances.push(d)
 }
 return {id,p,d,distances,type,near:min(...p.map(([x,z])=>Math.hypot(x,z)))}
 }).filter(r=>r.d>135).sort((a,b)=>a.near-b.near)
 const road=routes.find(r=>r.id===1166531011)
 const trucksReady=mainTraffic(elevation)
 streetLife((g,j,speed,lane,step)=>{
 const route=!step&&j%3===0?road:routes[j%routes.length],{p,d,distances,type}=route
 const travel=Math.abs(speed)*(step?1:1.6)
 const offset=step?(type==='tertiary'?2.75:1.91):.83
 animate.push((t,cam)=>{
 if(!step&&route===road&&trucksReady()){g.visible=false;return}
 const u=(travel*t+d*(.15+j*.211))%(d*2),s=min(u,2*d-u),dir=u>d?-1:1
 let i=1;while(i<p.length-1&&distances[i]<s)i++
 const [x,z]=p[i-1],[X,Z]=p[i],a=Math.atan2(X-x,Z-z),r=s-distances[i-1]
 const xx=x+sin(a)*r+dir*cos(a)*offset,zz=z+cos(a)*r-dir*sin(a)*offset
 const y=elevation(xx,zz)
 g.visible=cam.position.distanceToSquared(g.position)<(step?390:920)**2||!g.userData.moved
 g.userData.moved=true;g.position.set(xx,y+.09,zz);g.rotation.order='YXZ';g.rotation.y=a+(dir<0?PI:0)
 if(step)step(t);else g.rotation.x=-Math.atan(dir*(elevation(xx+sin(a),zz+cos(a))-y))
 })
 })
}
function start(){
 const labels=decor(),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(46,1,.19,15000)
 function resize(){
 renderer.setPixelRatio(min(devicePixelRatio,1.7,Math.sqrt(3200000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<1?57:46;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 const light=new T.DirectionalLight(),ambient=new T.HemisphereLight()
 scene.add(light,ambient,light.target)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 light.castShadow=true;light.shadow.mapSize.set(2048,2048)
 light.shadow.normalBias=.032;light.shadow.bias=-.000095
 buildGeo({polygon,collect});batch(undefined,scene,425);traffic();lamps()
 const petugas=balai(collect)
 forest({renderer,coast:false,occupied:(x,z,r)=>blocked(x,z,r)||tokoHit(x,z)||martHit(x,z),trunk,elevation})
 animate.push(t=>petugas.update(.016,t))
 const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{base:{value:C(0xffffff)},high:{value:C(0xffffff)}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 base,high; varying vec3 d;
 void main(){gl_FragColor=vec4(mix(base,high,smoothstep(.01,.39,normalize(d).y)),1.);
 #include <colorspace_fragment>
 }`})
 const dome=mesh(scene,new T.SphereGeometry(12500,32,18),sky);dome.castShadow=false;dome.renderOrder=-10
 const flock=group(scene)
 const wingGeo=new T.BufferGeometry()
 wingGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,-.18,0,0,.16,.38,.12,.03, 0,0,-.18,.38,.12,.03,.41,.12,-.11, .41,.12,-.11,.38,.12,.03,.82,.07,-.22],3))
 const feathers=new T.MeshBasicMaterial({color:0x253c44,side:T.DoubleSide})
 for(let j=0;j<13;j++){
 const bird=group(flock),l=mesh(bird,wingGeo,feathers),r=mesh(bird,wingGeo,feathers)
 l.scale.x=-1;blob(bird,0x253c44,0,0,0,.07,.055,.245)
 animate.push(t=>{const a=t*.083+j*.053
 bird.position.set(58*cos(a),34+j*.86+2*sin(a*5),56*sin(a)+j*2)
 bird.rotation.y=-a;r.rotation.z=.55*sin(t*6+j);l.rotation.z=-r.rotation.z})
 }
 scene.fog=new T.FogExp2(0xc7e5ed,.00035)
 let direction=V(),night=false
 function lighting(i){
 const [base,high,sun,hemi,lower,strength,fill,v]=[
 [0xceeaf3,0x50bdfa,0xffefd5,0xe6f5ff,0xf0d8c9,2.14,1.76,[.78,1,-.63]],
 [0xffc792,0xac87ba,0xffae5c,0xffddd3,0xdaaeac,2.56,1.22,[-1,.56,.41]],
 [0x364e79,0x081b3e,0xacc6ff,0x799bda,0x686287,1,.86,[.5,1,-.7]]][i]
 night=i===2;warm.value=[0,.32,1.4][i];sky.uniforms.base.value.set(base);sky.uniforms.high.value.set(high)
 scene.fog.color.set(base);ambient.color.set(hemi);ambient.groundColor.set(lower);ambient.intensity=fill
 light.color.set(sun);light.intensity=strength;direction.set(...v).normalize()
 document.body.classList.toggle('night',night);renderer.shadowMap.needsUpdate=true
 }
 // East, south, range, pitch and bearing. One world unit is one metre.
 const overview=[-125,-103,innerWidth<780?640:417,.68,.25,0,46]
 const destinations=[
 [-35,-85,18.7,-.12,3.308,5.05,55],
 [-51,-87,18.4,-.046,2.06,3.22,66],
 [-69,-76,16,-.077,2.11,1.78,55],
 [-144,-74,25,.12,1.76,3.85,55],
 [-249,-144,20,-.054,1.925,2.82,55],
 overview
 ]
 const districts={0:[-37,-82,62,.6,2.39,5,54],3:[-144,-74,65,.62,1.44,2,52],4:[-245,-145,64,.64,2.43,1,54]}
 let district=false
 function setArea(active){
 district=active;el('area').textContent=active?'Depan':'Kawasan'
 }
 el('area').onclick=()=>{
 ui.stop()
 setArea(!district)
 const target=district?districts[selected].slice():frameSite(selected)
 if(district&&innerWidth<780)target[6]=77
 fly(target)
 }
 const frameSite=i=>{
 const target=destinations[i].slice()
 if(innerWidth<780&&i<sites.length){target[6]=68;target[2]*=i===0?1.13:1.18}
 return target
 }
 let view=frameSite(0),from=view.slice(),to=view.slice(),f=1,t=0,flat=false,selected=0,iso=false
 const names=[...sites.map(s=>s[0]),'Peta Desa']
 function fly(dest){
 from=view.slice();to=dest.slice();to[5]??=0;to[6]??=46;f=0;to[4]+=Math.round((from[4]-to[4])/(2*PI))*PI*2
 }
 const routePoints=[]
 const trip=itinerary(elevation),{approach:incoming,trail:pilgrimage}=trip
 // The return from the shrine already draws the shared road to the mosque junction.
 for(const [route,end] of [[incoming,incoming.distances[3]],[pilgrimage,pilgrimage.length],[trip.back,trip.back.length]]){
 for(let s=0;s<end;s+=3.5){
 const {x,y,z}=route.at(s);routePoints.push(x,y+.4,z)
 }
 }
 const guide=group(scene)
 const dots=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(routePoints,3))
 for(const [size,color] of [[6,0x164635],[3.9,0xffdc72]]){
 const layer=new T.Points(dots,new T.PointsMaterial({color,size,sizeAttenuation:false,depthWrite:false,depthTest:false,transparent:true,opacity:.93,fog:false}))
 layer.renderOrder=20-size;guide.add(layer)
 }
 guide.visible=false
 function isometric(b){
 guide.visible=b
 iso=b
 el('iso').setAttribute('aria-pressed',b)
 el('iso').lastChild.textContent=b?'Kembali 3D':'Isometrik'
 }
 function setFlat(b){
 isometric(false)
 flat=b;el('flat').textContent=b?'3D':'2D';el('flat').title=b?'Tampilan miring':'Tampilan dari atas'
 }
 function go(i){
 selected=i;el('walkGate').hidden=true;el('compare').hidden=false;setFlat(false);setArea(false);el('area').hidden=!districts[i]
 if(i<sites.length){
 el('enter').hidden=![0,3,4].includes(i)
 const s=sites[i];el('site').textContent=s[4]
 el('compare').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+s[5]+'&heading='+s[6]
 }
 fly(frameSite(i))
 }
 function zoom(factor){ui.stop();fly([to[0],to[1],clamp(to[2]*factor,6,3500),...to.slice(3)])}
 const ui=controls(names,go,zoom,lighting,true)
 const rooms=visit(renderer,ui,sites,()=>selected)
 const walk=walking(ui,camera,rooms.open,i=>{
 if(typeof i==='string'){selector.arrive(shortcuts.find(p=>p.id===i));view=to.slice();f=1;return}
 if(i===6){el('portal').click();view=to.slice();f=1}
 else ui.select(i)
 })
 el('walkGate').onclick=()=>walk.start(true)
 el('walk').onclick=()=>{setFlat(false);walk.start(selected===6);renderer.shadowMap.needsUpdate=true}
 el('portal').onclick=()=>{
 manual();setFlat(false);selected=6;setArea(false)
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',false))
 el('site').textContent='Gapura Desa Religi Nyatnyono'
 el('area').hidden=el('enter').hidden=true
 el('compare').hidden=el('walkGate').hidden=false
 el('compare').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1342645,110.3981034&heading=224'
 fly([...gatePoint,max(18,13.7*innerHeight/innerWidth),-.16,gateYaw,4.92,58])
 }
 let saved
 const isoPitch=Math.asin(1/Math.sqrt(3))
 el('iso').onclick=()=>{
 manual()
 if(iso){isometric(false);fly(saved);return}
 saved=view.slice();setFlat(false);isometric(true)
 fly([-135,-110,innerWidth<780?540:220,isoPitch,3*Math.PI/4,0,46])
 }
 if(location.hash==='#isometrik'||document.body.hasAttribute('data-iso')){el('iso').click();view=to.slice();f=1}
 if(location.hash==='#jalur-makam'){
 if(!iso)el('iso').click()
 const aspect=innerWidth/innerHeight
 view=to=[75,-127,Math.max(195,207/aspect),isoPitch,3*PI/4,0,46];f=1
 }
 if(location.hash==='#dari-toko-umi')walk.start(true,incoming.distances[2]-18)
 if(location.hash==='#peta'){ui.select(5);view=to.slice();f=1}
 if(location.hash==='#gapura')walk.start(true)
 if(location.hash==='#jalan-kaki')el('walk').click()
 function manual(){ui.stop();f=1;to=view.slice()}
 for(const p of labels)p.item.onclick=()=>{
 if(names.includes(p.name))return ui.select(names.indexOf(p.name))
 manual();selected=5;fly([p.x,p.z,185,iso?isoPitch:flat?PI/2-.0001:.53,view[4]])
 }
 const marker=document.createElement('button')
 marker.className='place custom';marker.textContent='Titik pilihan ×';marker.hidden=true;el('labels').append(marker)
 const picked={name:'Titik pilihan',item:marker,pos:V(),hidden:true}
 labels.unshift(picked)
 marker.onclick=()=>{picked.hidden=true;marker.hidden=true}
 el('lookup').onsubmit=e=>{
 e.preventDefault()
 const raw=el('query').value.trim()
 const match=raw.match(/(-?\d+(?:\.\d+)?)\s*[,/ ]\s*(110(?:\.\d+)?)/)
 if(!match){el('feedback').textContent='Gunakan format -7.150258, 110.384016';return}
 const x=(Number(match[2])-data.lon)*data.sx,z=(data.lat-Number(match[1]))*data.sz
 if(x< -1620||x>1620||z< -1990||z>825){el('feedback').textContent='Titik berada di luar area peta Nyatnyono.';return}
 el('search').close();el('feedback').textContent=''
 picked.pos.set(x,elevation(x,z),z);picked.hidden=false
 manual();fly([x,z,105,iso?isoPitch:flat?PI/2-.0001:.67,view[4]])
 }
 el('reset').title='Hadapkan ke utara'
 el('reset').onclick=()=>{manual();if(iso)isometric(false);fly([...view.slice(0,4),0])}
 let last3D
 el('flat').onclick=()=>{
 manual()
 if(!flat){last3D=view.slice();setFlat(true);fly([view[0],view[1],max(125,view[2]),PI/2-.0001,0])}
 else{setFlat(false);fly(last3D&&Math.hypot(view[0]-last3D[0],view[1]-last3D[1])<1?last3D:[view[0],view[1],view[2],.54,1.44])}
 }
 const overviewButton=document.createElement('button')
 overviewButton.id='overview';overviewButton.innerHTML=icon('Peta Desa')+'Peta desa';overviewButton.onclick=()=>ui.select(5)
 document.body.append(overviewButton)
 const routeButton=document.createElement('button')
 routeButton.id='allLegs';routeButton.innerHTML=icon('Jalan')+'Rute lengkap'
 routeButton.onclick=()=>{setFlat(false);walk.start(true);el('routeList').click()}
 document.body.append(routeButton)
 const selector=consoleUI({
 groups:[['Jelajah',['walk','allLegs','tour','portal','overview','iso','openWorld','art']],['Setelan',['time','menu','sound','full','flat','reset','plus','minus','help','info']]],
 pause(){walk.clear()},
 gate(){
 if(walk.active)walk.end()
 el('portal').click()
 view=to.slice();f=1
 },
 start(){walk.start(true)},
 arrive(p){
 if(walk.active)walk.end()
 if(p.gate)return el('portal').click()
 if(p.site!=null)return ui.select(p.site)
 manual();selected=5
 if(p.group){
 fly([p.x,p.z,155,iso?isoPitch:flat?PI/2-.0001:.61,view[4]])
 }else{
 setFlat(false)
 const d=p.shop!=null?7:10,pitch=p.id==='bus'?.064:[-.052,.023,-.032,-.021][p.shop]??-.105
 const bus=p.id==='bus',busPhone=bus&&camera.aspect<1,yaw=bus?56.13*PI/180:p.yaw
 // Match the supplied Jan 2025 panorama. Avatar and walking route still arrive at the place pin.
 const px=bus?(110.3858334-data.lon)*data.sx:p.x,pz=bus?(data.lat+7.1480513)*data.sz:p.z
 const x=px-d*sin(yaw)*cos(pitch),z=pz-d*cos(yaw)*cos(pitch)
 const eye=elevation(px,pz)+2.52
 fly([x,z,d,pitch,yaw,eye-elevation(x,z)-sin(pitch)*d,busPhone?95:bus?57:63])
 }
 ui.notify(p.title)
 }
 })
 if(location.hash==='#terminal'){
 selector.arrive(shortcuts.find(p=>p.id==='bus'));view=to.slice();f=1
 }
 if(location.hash==='#rute')routeButton.click()
 if(location.hash==='#ke-terminal')walk.start(true,incoming.length+trip.returnOffice)
 el('walkJump').onclick=()=>selector.open()
 const pts=new Map()
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{manual();pts.set(e.pointerId,e);canvas.setPointerCapture(e.pointerId)}
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>pts.delete(e.pointerId)
 const pair=()=>{const [a,b]=pts.values();return [Math.hypot(a.x-b.x,a.y-b.y),Math.atan2(a.y-b.y,a.x-b.x)]}
 function limit(){
 view[0]=clamp(view[0],-1620,1620);view[1]=clamp(view[1],-1990,825)
 view[2]=clamp(view[2],6,3500);view[3]=clamp(view[3],-.18,PI/2-.0001);to=view.slice()
 }
 canvas.onpointermove=e=>{
 const last=pts.get(e.pointerId);if(!last)return
 const dx=e.x-last.x,dy=e.y-last.y
 if(pts.size===2){
 const [d,a]=pair();pts.set(e.pointerId,e);const [D,A]=pair()
 view[2]*=d/max(D,1);if(!iso)view[4]+=a-A
 }else if(e.buttons===2||e.shiftKey){setFlat(false);view[4]-=dx*.005;view[3]+=dy*.005}
 else{
 const k=2*view[2]*Math.tan(camera.fov*PI/360)/innerHeight,a=view[4],v=dy/max(.36,sin(view[3]))
 view[0]-=k*(dx*cos(a)+v*sin(a));view[1]-=k*(-dx*sin(a)+v*cos(a))
 }
 pts.set(e.pointerId,e);limit()
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.00155,-.6,.6)))}
 document.addEventListener('keydown',e=>{
 if(rooms.active||walk.active||el('search').open||el('dialog').open)return
 if(!e.key.startsWith('Arrow'))return
 manual();setFlat(false)
 view[4]+=(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.075
 view[3]+=(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*.047;limit()
 })
 let tick=0,last=performance.now(),shadowX=Infinity,shadowZ=Infinity,shadowD=1
 const meter=QA?profiler(renderer):null
 if(QA)window.measure=()=>meter.report()
 function drawWalk(){
 renderer.render(scene,camera)
 walk.draw(renderer,camera)
 }
 function frame(now){
 if(tick===0){
 loading.style.opacity=0;performance.mark('nyatnyono-ready');setTimeout(()=>loading.remove(),480)
 }
 const dt=min(.1,(now-last)*.001);last=now;t+=dt
 if(el("garage").open){meter?.pause();requestAnimationFrame(frame);return}
 if(rooms.active){meter?.pause();rooms.render(dt,t);requestAnimationFrame(frame);return}
 if(walk.active){
 const {x,y,z}=walk.frame(dt)
 scene.fog.density=.0017
 updateStreets(x,z,19)
 dome.position.copy(camera.position)
 if(tick++%6===0||Math.hypot(x-shadowX,z-shadowZ)>5||renderer.shadowMap.needsUpdate){
 shadowX=x;shadowZ=z;shadowD=19
 light.target.position.set(x,y,z);light.position.copy(light.target.position).addScaledVector(direction,70)
 Object.assign(light.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:150})
 light.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
 }
 for(const fn of animate)fn(t,camera)
 if(QA)meter.frame(now,drawWalk);else drawWalk()
 requestAnimationFrame(frame);return
 }
 if(f<1){
 f=min(1,f+dt*(Math.hypot(from[0]-to[0],from[1]-to[1])<1&&from[3]===to[3]?3.7:.63))
 const q=f*f*(3-2*f)
 view=from.map((v,i)=>v+(to[i]-v)*q)
 view[2]+=sin(f*PI)*Math.hypot(from[0]-to[0],from[1]-to[1])*.51
 }else if(ui.isTour())view[4]+=dt*(selected<sites.length?.013:.065)
 if(el('welcome').open)view[2]=max(18,13.7/camera.aspect)
 const [x,z,d,p,a,dy,fov]=view,y=elevation(x,z)+dy,r=d*cos(p)
 camera.fov=fov+(camera.aspect<1&&fov<60?10:0)
 const activeSite=!iso&&!flat&&d<80&&(selected===6?Math.hypot(x-gatePoint[0],z-gatePoint[1])<25:selected<sites.length&&Math.hypot(x-sites[selected][1],z-sites[selected][2])<20)
 el('location').hidden=!activeSite
 document.body.classList.toggle('detail',activeSite)
 const X=x+sin(a)*r,Z=z+cos(a)*r
 camera.position.set(X,max(y+sin(p)*d,elevation(X,Z)+max(1.8,d*.075)),Z)
 camera.lookAt(x,y,z);camera.updateMatrixWorld();
 if((flat||iso)&&(f>=1||from[3]===to[3]&&from[4]===to[4])){
 const hh=d*Math.tan(camera.fov*PI/360),ww=hh*camera.aspect
 if(iso){camera.position.set(x,y,z).addScaledVector(V(sin(a)*cos(p),sin(p),cos(a)*cos(p)),Math.max(560,d));camera.lookAt(x,y,z);camera.updateMatrixWorld()}
 camera.projectionMatrix.makeOrthographic(-ww,ww,hh,-hh,1,15000)
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 }else camera.updateProjectionMatrix();dome.position.copy(camera.position)
 scene.fog.density=iso?.00013:.00018+.39/(d+185)
 el('needle').style.transform='rotate('+a+'rad)'
 if(f===1&&d<70&&tick%6===0||Math.hypot(x-shadowX,z-shadowZ)>shadowD*.36||d>shadowD*1.55||d<shadowD*.61||renderer.shadowMap.needsUpdate){
 shadowX=x;shadowZ=z;shadowD=d
 const s=clamp(d*1.28,29,1320)
 light.target.position.set(x,y,z);light.position.copy(light.target.position).addScaledVector(direction,s*2.5)
 Object.assign(light.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:1,far:s*5})
 light.shadow.camera.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
 }
 updateStreets(x,z,d)
 const occupied=[]
 for(const {item,pos,hidden} of labels){
 if(hidden)continue
 const pt=pos.clone().project(camera),u=(pt.x+1)*innerWidth/2,v=(1-pt.y)*innerHeight/2
 let visible=(d>70||item===marker)&&pt.z<1&&pt.z>(iso||flat?-1:0)&&u>51&&u<innerWidth-50&&v>95&&v<innerHeight-90&&!(u<445&&v<235)&&!(u>innerWidth-240&&v<150)&&!occupied.some(([i,j])=>Math.abs(u-i)<116&&Math.abs(v-j)<60)
 if(visible){
 item.style.transform='translate('+Math.round(u)+'px,'+Math.round(v-20)+'px) translate(-50%,-100%)'
 occupied.push([u,v])
 }
 item.hidden=!visible
 }
 if(tick%6===0){
 const lat=(data.lat-z/data.sz).toFixed(6),lon=(data.lon+x/data.sx).toFixed(6)
 el('coords').textContent=lat+', '+lon;el('coords').href=osm+'?mlat='+lat+'&mlon='+lon+'#map='+clamp(Math.round(18-Math.log2(d/130)),14,19)+'/'+lat+'/'+lon
 }
 for(const fn of animate)fn(t,camera)
 if(QA)meter.frame(now,()=>renderer.render(scene,camera));else renderer.render(scene,camera)
 tick++
 requestAnimationFrame(frame)
 }
 // Let the driver build all shaders side by side before the first picture.
 renderer.debug.checkShaderErrors=location.search.includes('shader')
 const [x0,z0,d0,p0,a0]=view,r0=d0*cos(p0)
 camera.position.set(x0+sin(a0)*r0,elevation(x0,z0)+sin(p0)*d0+2,z0+cos(a0)*r0);camera.lookAt(x0,elevation(x0,z0),z0);camera.updateMatrixWorld()
 for(const fn of animate)fn(0,camera)
 Promise.all([renderer.compileAsync(scene,camera).catch(()=>{}),whenPainted(loading)]).then(()=>requestAnimationFrame(frame))
}
try{start()}catch(e){loading.textContent='Peta 3D memerlukan WebGL 2. Aktifkan akselerasi grafis lalu muat ulang.';throw e}
