import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import file from '../BUSSID-Nyatnyono.glb'

// Offline assembly and credit information live in qa/import-bussid.mjs and LICENSES.txt.
export const fleetNames=['Semangat Laju','Maju Terus','Cahaya Malam','Pulang Pergi','Doa Mertua','Bintang Raya','TransJakarta','Tangki cokelat','Bak merah','Tangki biru','Bak biru','Bak hitam','Tronton','Kontainer']
let ready
export function fleet(){
 ready??=new GLTFLoader().parseAsync(file.slice().buffer,'').then(({scene})=>{
 if(scene.children.length!==fleetNames.length)throw Error('Koleksi kendaraan tidak lengkap')
 const materials=new Map()
 return scene.children.map((unit,i)=>{
 const g=new T.Group()
 g.name=fleetNames[i];g.userData={...unit.userData}
 unit.position.set(0,0,0)
 unit.traverse(m=>{
 if(!m.isMesh)return
 const original=m.material
 if(!materials.has(original)){
 const {name,map,color,side}=original
 if(map){map.magFilter=T.NearestFilter;map.anisotropy=4}
 materials.set(original,new T.MeshLambertMaterial({name,map,color,side}))
 }
 m.material=materials.get(original)
 m.castShadow=m.receiveShadow=true
 })
 g.add(unit.clone())
 return g
 })
 })
 return ready
}
// Keep 11.4 m containers and intercity buses out of the village lanes.
export async function trafficModels(){
 return (await fleet()).slice(7,13).map(m=>m.clone())
}
