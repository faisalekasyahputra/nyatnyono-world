import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const bundle=await build({stdin:{contents:`
import {motorMerah} from './src/motor.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import * as T from 'three'
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(1024,850)
document.body.style.margin=0
document.body.append(renderer.domElement)
const model=motorMerah(),scene=new T.Scene()
scene.add(model,new T.HemisphereLight(0xfffafa,0xd6dee9,2.14))
const sun=new T.DirectionalLight(0xfff4eb,2.15)
sun.position.set(4,6,4);scene.add(sun)
const cam=new T.PerspectiveCamera(30,1024/850,.05,20)
window.snap=(x,z)=>{
 cam.position.set(x,1.01,z);cam.lookAt(0,.604,0);renderer.render(scene,cam)
 return renderer.domElement.toDataURL('image/png').split(',')[1]
}
window.save=async()=>{
 const bytes=await new GLTFExporter().parseAsync(model,{binary:true})
 const blob=new Blob([bytes])
 const r=new FileReader()
 return new Promise(resolve=>{r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})
}
console.log('Triangles',model.geometry.attributes.position.count/3)`,resolveDir:process.cwd()},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text().slice(0,240)))
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 for(const [i,x,z] of [['kanan',-2.67,1.89],['kiri',2.67,1.89],['depan',0,3.26]]){
 const frame=await page.evaluate(([x,z])=>window.snap(x,z),[x,z])
 writeFileSync('qa/motor-'+i+'.png',Buffer.from(frame,'base64'))
 }
 writeFileSync('Motor-Merah.glb',Buffer.from(await page.evaluate(()=>window.save()),'base64'))
}finally{await browser.close()}
