import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import fleetFile from '../Armada-Desa.glb'

export const motorcycles={pcx:'Honda PCX',cub:'Honda Super Cub',drag:'Honda Vario LED Drag',cafe:'Café Racer',vario:'Honda Vario PSX',lx:'Vespa LX 125'}
export const mpvs={rz:'Toyota Supra RZ 1997',kuhl:'KUHL GR Supra 2024',a90:'KUHL GR Supra A90 2025'}
const legacy={supra:'cub',aerox:'pcx',mio:'vario',rxking:'cafe',veloz:'rz',innova:'a90'}
export const vehicleId=id=>Object.hasOwn(legacy,id)?legacy[id]:id
export const armada={...motorcycles,...mpvs}

// The meshes and per-model atlases are shared. Only the animated nodes are cloned.
// A tiny fixed sky and roadside reflection, shared by every vehicle. No
// second camera or live reflection pass is needed on the village map.
function reflection(satin=false){
 // A broad highlight on the curved fairings avoids a sharp reflected skyline
 // that looks like a crease. Glass keeps the crisper horizon.
 const skyColors=satin?
  [[0,'#94b2d1'],[.24,'#c4def2'],[.36,'#ebf5fc'],[.41,'#eef4f6'],[.5,'#9ca8ac'],[.6,'#556060'],[.72,'#434b4b'],[1,'#3d3e41']]:
  [[0,'#94b2d1'],[.33,'#c4def2'],[.44,'#fffbf3'],[.475,'#56655a'],[.55,'#25302a'],[.58,'#595a53'],[1,'#3d3e41']]
 const face=i=>{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d'),sky=ctx.createLinearGradient(0,0,0,64)
  for(const [t,color] of skyColors)sky.addColorStop(t,color)
  ctx.fillStyle=i===2?'#94b2d1':i===3?'#3d3e41':sky
  ctx.fillRect(0,0,64,64)
  return canvas
 }
 const map=new T.CubeTexture(Array.from({length:6},(_,i)=>face(i)))
 map.colorSpace=T.SRGBColorSpace
 map.needsUpdate=true
 return map
}
const envMap=reflection(),satinMap=reflection(true)
const lens=new T.MeshPhongMaterial({color:0x9bbdd1,transparent:true,opacity:.27,depthWrite:false,specular:0xfafaff,shininess:64,envMap,combine:T.MixOperation,reflectivity:.34})
const windows=new T.MeshPhongMaterial({color:0x354654,transparent:true,opacity:.53,side:T.DoubleSide,
 depthWrite:false,shininess:68,specular:0x7e8790,envMap,combine:T.MixOperation,reflectivity:.18})
const templates=new Map()
export const painted=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(fleetFile.slice().buffer,'').then(({scene})=>{
 for(const model of scene.children){
  let paint,trim
  const satin=['pcx','kuhl','a90'].includes(model.name)
  model.position.set(0,0,0)
  for(const mesh of model.children){
   const map=mesh.material.map
   mesh.name=mesh.name.slice(model.name.length+1)
   if(mesh.name==='lens'){mesh.material=lens;continue}
   if(/glass$/i.test(mesh.name)){mesh.material=windows;continue}
   map.anisotropy=4
   const car=!!mpvs[model.name]
   paint??=new T.MeshPhongMaterial({map,vertexColors:true,alphaTest:mesh.material.alphaTest,side:T.DoubleSide,
    shininess:satin?24:36,specular:0x35373b,envMap:satin?satinMap:envMap,combine:T.MixOperation,reflectivity:car?.068:.022})
   if(/^(front|rear)/.test(mesh.name)){
    trim??=new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,shininess:14,specular:0x242628})
    mesh.material=trim
   }else mesh.material=paint
   mesh.castShadow=mesh.receiveShadow=true
  }
  templates.set(model.name,model)
 }
})
function instantiate(kind){
 const model=templates.get(kind).clone()
 const exterior=model.getObjectByName('far')
 model.remove(exterior)
 exterior.scale.setScalar(1)
 exterior.visible=false
 return {model,exterior}
}
export function makeBike(kind){
 const {model,exterior}=instantiate(kind)
 const {radius,front:f,rear:b,grips,seat,feet}=model.userData,[,y,z]=grips
 const pivot=new T.Vector3(0,y,z),axis=new T.Vector3(0,y-radius,z-f).normalize()
 const steering=new T.Group(),fork=model.getObjectByName('fork')
 const front=model.getObjectByName('front'),rear=model.getObjectByName('rear')
 steering.name='Kemudi';steering.position.copy(pivot)
 steering.add(fork,front);model.add(steering)
 front.position.sub(pivot);fork.position.sub(pivot)
 front.name='Roda depan';rear.name='Roda belakang'
 function spin(roll,steer){
  front.rotation.x=rear.rotation.x=roll
  steering.quaternion.setFromAxisAngle(axis,steer)
 }
 const rearSeat=({cub:.875,drag:.955,pcx:.933,cafe:.896,vario:.937,lx:.913})[kind]
 return {model,exterior,spin,pivot,axis,seat,grips,feet,rearSeat,wheelbase:f-b,radius}
}
export function driveMPV(kind){
 const {model,exterior}=instantiate(kind)
 const {radius,front,rear,hinge,post,h,w,L}=model.userData
 const wheels=['frontR','frontL','rearR','rearL'].map((id,i)=>{
  const m=model.getObjectByName(id)
  m.name=i<2?'Roda depan':'Roda belakang'
  return m
 })
 function doorPanel(s){
  const node=new T.Group(),mesh=model.getObjectByName(s<0?'driver':'exit')
  node.name=s<0?'Pintu pengemudi':'Pintu penumpang'
  node.position.set(s*(kind==='rz'?.865:.89),0,hinge)
  const window=model.getObjectByName(mesh.name+'Glass')
  for(const panel of [mesh,window]){
   panel.position.sub(node.position)
   node.add(panel)
  }
  model.add(node)
  return node
 }
 const driver=doorPanel(-1),exit=doorPanel(1),glass=model.getObjectByName('glass')
 const brakes=model.children.filter(m=>m.name.startsWith('brake'))
 const spin=(roll,steer)=>{
  wheels.forEach((m,i)=>m.rotation.set(roll,i<2?steer:0,0,'YXZ'))
  for(const caliper of brakes)caliper.rotation.y=steer
 }
 // The low coupe roof sits at 1.24 m. Leave space for the driver's cap.
 const seat=[-.343,kind==='rz'?.343:.31,-.217]
 return {model,exterior,mpv:true,length:L*2,width:w*2,height:h,front,rear,radius,
  doorX:driver.position.x,doorZ:(post+hinge)/2,doorWidth:hinge-post,sill:.205,seat,eyes:[seat[0],seat[1]+.593,seat[2]+.066],
  spin,door:t=>driver.rotation.y=T.MathUtils.clamp(t,0,1)*1.31,cabin:pov=>glass.visible=!pov,exit}
}
