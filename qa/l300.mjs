import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync('C:/Users/ASUS/Downloads/mitsubishi_l300_1993_lowpoly.glb').toString('base64')
const bundle=await build({stdin:{contents:`
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import * as T from 'three'
import {convert} from './qa/starwagon.js'
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(900,610);renderer.setClearColor(0xc7d6d5)
document.body.append(renderer.domElement)
const scene=new T.Scene()
scene.add(new T.HemisphereLight(0xfffafa,0xd6dee9,2))
const sun=new T.DirectionalLight(0xfff4eb,2.1)
sun.position.set(4,6,4);scene.add(sun)
const cam=new T.PerspectiveCamera(32,900/610,.05,50)
window.create=async data=>{
 const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,'')
 const o=gltf.scene
 o.getObjectByName('Object_63').removeFromParent()
 o.updateMatrixWorld()
 const b=new T.Box3().setFromObject(o,true),size=b.getSize(new T.Vector3()),mid=b.getCenter(new T.Vector3())
 const scale=4.38/size.z
 const source=new T.Group()
 o.position.set(-mid.x,-b.min.y,-mid.z)
 source.add(o);source.scale.setScalar(scale)
 source.updateMatrixWorld(true)
 const round=p=>p.toArray().map(x=>x.toFixed(3)).join(' ')
 source.traverse(m=>{if(m.isMesh){const box=new T.Box3().setFromObject(m,true);console.log(m.name,m.material.name,round(box.min),round(box.max))}})
 const van=convert(source)
 scene.add(van)
 window.snap=(x,z)=>{
 cam.position.set(x,2.15,z);cam.lookAt(0,1,0);renderer.render(scene,cam)
 return renderer.domElement.toDataURL('image/png').split(',')[1]
 }
 const bytes=await new GLTFExporter().parseAsync(van,{binary:true})
 const r=new FileReader()
 return new Promise(resolve=>{r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob([bytes]))})
}`,resolveDir:process.cwd()},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text().slice(0,150)))
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const result=await page.evaluate(s=>window.create(s),source)
 writeFileSync('L300-Starwagon.glb',Buffer.from(result,'base64'))
 for(const [i,x,z] of [['depan',4.67,4.42],['belakang',-5.23,-3.52]]){
 const frame=await page.evaluate(([x,z])=>window.snap(x,z),[x,z])
 writeFileSync('qa/l300-'+i+'.png',Buffer.from(frame,'base64'))
 }
}finally{await browser.close()}
