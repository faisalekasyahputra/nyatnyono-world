import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import vespaFile from '../Scooter-Vespa.glb'
import vanFile from '../L300-Starwagon.glb'
import {fleet,fleetNames} from './bussid.js'
import {motorMerah} from './motor.js'
import {el,icon} from './controls.js'

let scooter
export function vespa(){
 scooter??=new GLTFLoader().parseAsync(vespaFile.slice().buffer,'').then(({scene})=>{
 scene.traverse(m=>{
 if(!m.isMesh)return
 m.castShadow=m.receiveShadow=true
 m.material.roughness=.68
 m.material.map.magFilter=T.NearestFilter
 m.material.map.anisotropy=4
 })
 return scene
 })
 return scooter.then(m=>m.clone())
}

let van
export function omprengan(){
 van??=new GLTFLoader().parseAsync(vanFile.slice().buffer,'').then(gltf=>gltf.scene)
 return van.then(m=>m.clone())
}

export function garage(ride){
 document.body.insertAdjacentHTML('beforeend',`
 <button id="viewCars">${icon('Bus')}Garasi 3D</button>
 <dialog id="garage" aria-labelledby="modelName">
 <div class="garageHead"><div><div class="subhead">NYATNYONO　/　GARASI</div><h2 id="modelName">Honda BeAT</h2></div>
 <button id="garageClose"><i class="chev left"></i>Kembali</button></div>
 <canvas id="modelView" aria-label="Putar atau perbesar model kendaraan"></canvas>
 <div id="fleetBar" hidden><button id="previousUnit" aria-label="Model sebelumnya"><i class="chev left"></i></button>
 <select id="fleetChoice" aria-label="Pilih armada BUSSID"></select>
 <button id="nextUnit" aria-label="Model selanjutnya"><i class="chev"></i></button></div>
 <div id="vehicleBar"><button id="bikeView">BeAT merah</button><button id="vespaView">Vespa</button><button id="vanView">L300<span> Starwagon</span></button>
 <button id="busView">BUSSID</button><button id="garageReset">Atur ulang</button></div>
 <button id="takeRide">Kendarai <i class="chev"></i></button>
 <div id="modelHint">Seret untuk memutar · Cubit atau gulir untuk memperbesar</div>
 </dialog>`)
 const modal=el('garage'),canvas=el('modelView')
 let renderer,orbit,camera,stage,index=0
 const models=[],picker=el('fleetChoice')
 for(const [i,name] of fleetNames.entries()){
 const option=document.createElement('option');option.value=i
 option.textContent=(i<7?'Bus':'Truk')+' · '+name
 picker.add(option)
 }
 let units
 function switchUnit(i){
 picker.selectedIndex=(i+fleetNames.length)%fleetNames.length
 if(!units)return
 if(models[2])stage.remove(models[2])
 const m=units[picker.selectedIndex].clone()
 m.scale.setScalar(3.32/m.userData.length)
 models[2]=m;stage.add(m);show(index)
 }
 picker.onchange=()=>switchUnit(picker.selectedIndex)
 el('previousUnit').onclick=()=>switchUnit(picker.selectedIndex-1)
 el('nextUnit').onclick=()=>switchUnit(picker.selectedIndex+1)
 function render(){
 if(modal.open&&renderer)renderer.render(stage,camera)
 }
 function reset(){
 const d=1.7/Math.tan(Math.min(camera.fov*Math.PI/360,Math.atan(camera.aspect*Math.tan(camera.fov*Math.PI/360))))
 const dir=index===1||index===2?new T.Vector3(.99,.33,1):new T.Vector3(-1.36,.27,1)
 orbit.target.set(0,index===2?(models[2]?.userData.height??3.5)*(models[2]?.scale.x??.29)/2:index===1?.78:index===3?.985:1.13,0)
 camera.position.copy(orbit.target).addScaledVector(dir.normalize(),d*(camera.aspect<1?1.08:.986))
 orbit.update();render()
 }
 function size(){
 if(!renderer||!modal.open)return
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!(w&&h))return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();reset()
 }
 function init(){
 stage=new T.Scene()
 camera=new T.PerspectiveCamera(32,1,.03,55)
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 orbit=new OrbitControls(camera,canvas)
 orbit.enablePan=false;orbit.minDistance=2;orbit.maxDistance=21;orbit.maxPolarAngle=Math.PI*.498
 orbit.addEventListener('change',render)
 stage.add(new T.HemisphereLight(0xfffafa,0xd6dee9,2.1))
 for(const [x,y,z,intensity] of [[-4,7,4,2.2],[4,3,-5,1.4]]){
 const l=new T.DirectionalLight(0xfff4eb,intensity);l.position.set(x,y,z);stage.add(l)
 }
 const ground=document.createElement('canvas');ground.width=ground.height=128
 const c=ground.getContext('2d'),fade=c.createRadialGradient(64,64,2,64,64,64)
 fade.addColorStop(0,'#092219aa');fade.addColorStop(.54,'#09221966');fade.addColorStop(1,'#09221900')
 c.fillStyle=fade;c.fillRect(0,0,128,128)
 const contact=new T.Mesh(new T.PlaneGeometry(2.7,4.9),new T.MeshBasicMaterial({map:new T.CanvasTexture(ground),transparent:true,depthWrite:false}))
 contact.rotation.x=-Math.PI/2;stage.add(contact)
 for(const z of [-1.14,1.14]){
 const shadow=contact.clone()
 shadow.position.set(0,.001,z)
 shadow.scale.set(.16,.145,1)
 stage.add(shadow)
 }
 models[0]=motorMerah();models[0].scale.setScalar(1.9);stage.add(models[0])
 vespa().then(model=>{
 models[3]=model;model.scale.setScalar(1.80);stage.add(model);show(index)
 }).catch(()=>{el('modelHint').textContent='Vespa belum bisa dimuat.'})
 fleet().then(result=>{units=result;switchUnit(picker.selectedIndex)}).catch(()=>{el('modelHint').textContent='Armada belum bisa dimuat.'})
 omprengan().then(model=>{
 models[1]=model;model.scale.setScalar(.765);stage.add(model);show(index)
 }).catch(()=>{el('modelHint').textContent='Model L300 belum bisa dimuat.'})
 new ResizeObserver(size).observe(canvas)
 }
 function show(id){
 index=id
 models.forEach((m,i)=>m.visible=i===id)
 el('fleetBar').hidden=id!==2
 el('takeRide').hidden=document.body.classList.contains('riding')
 el('modelName').textContent=['Honda BeAT','L300 Starwagon 2004',picker.selectedIndex<6?'Bus Pariwisata':picker.selectedIndex===6?'Bus kota':'Truk','Scooter Vespa'][id]
 el('bikeView').setAttribute('aria-pressed',id===0)
 el('vespaView').setAttribute('aria-pressed',id===3)
 el('vanView').setAttribute('aria-pressed',id===1)
 el('busView').setAttribute('aria-pressed',id===2)
 el('modelHint').textContent=!models[id]?'Menyiapkan kendaraan…':id===1?'L300 · Parkir awal dekat Balai Desa':id===2&&picker.selectedIndex<7?'Bus · Parkir awal di akses terminal':id===2?'Truk · Parkir awal di akses terminal':'Seret untuk memutar · Cubit atau gulir untuk memperbesar'
 reset()
 }
 function open(id){
 modal.showModal()
 if(!renderer)init()
 size();show(id)
 }
 el('takeRide').onclick=()=>{
 const kind=index===3?'vespa':index===1?'l300':index===2?(picker.selectedIndex>=7?'truck':'bus')+(picker.selectedIndex||''):'beat'
 modal.close()
 if(ride)ride(kind)
 else location.assign('World.html#naik-'+kind)
 }
 el('viewCars').onclick=()=>open(0)
 el('bikeView').onclick=()=>show(0)
 el('vespaView').onclick=()=>show(3)
 el('vanView').onclick=()=>show(1)
 el('busView').onclick=()=>show(2)
 el('garageClose').onclick=()=>modal.close()
 el('garageReset').onclick=reset
 document.addEventListener('keydown',e=>{if(modal.open)e.stopImmediatePropagation()},true)
 if(location.hash==='#vespa')open(3)
 if(location.hash==='#bus')open(2)
 if(location.hash==='#motor'||location.hash==='#l300')open(Number(location.hash==='#l300'))
}
