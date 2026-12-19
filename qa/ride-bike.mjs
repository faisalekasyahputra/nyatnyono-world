import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {rideBike} from './src/ride-bike.js'
import {motorMerah} from './src/motor.js'
import {vespa} from './src/garasi.js'
const w=490,h=340
const r=new T.WebGLRenderer({antialias:true})
r.setSize(w,h);r.setClearColor(0xd2dedb)
const cam=new T.PerspectiveCamera(40,w/h,.01,30)
window.test=async()=>{
 const scene=new T.Scene()
 scene.add(new T.HemisphereLight(0xfffafa,0xffede2,2.15))
 const sun=new T.DirectionalLight(0xfff4eb,1.8)
 sun.position.set(2,4,3);scene.add(sun)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=w*3;canvas.height=h*2
 const log=[]
 for(const [i,kind] of ['beat','vespa'].entries()){
  const original=kind==='beat'?motorMerah():await vespa()
  const mesh=original.getObjectByProperty('isMesh',true)
  const coords=mesh.geometry.attributes.position.array.slice()
  const bike=await rideBike(kind),other=await rideBike(kind)
  scene.add(bike.model)
  for(const [j,[x,y,z,ty,tz,s]] of [[2.26,.69,.22,.64,0,0],[-1.78,.94,1.47,.6,0,-.4],[0,1.46,-.29,.99,.32,.24]].entries()){
   bike.spin(j*4.54,s,j*8)
   if(other.model.getObjectByName('Roda depan').rotation.x!==0)throw Error('shared pose')
   if(!coords.every((v,k)=>v===mesh.geometry.attributes.position.array[k]))throw Error('source changed')
   if(!j&&Math.abs(new T.Box3().setFromObject(bike.model,true).min.y)>1e-4)throw Error('not grounded')
   for(const name of ['Roda depan','Roda belakang']){
    const axle=bike.model.getObjectByName(name)
    if(axle.rotation.x!==j*4.54)throw Error('roll not absolute')
    if(Math.abs(axle.children[0].geometry.boundingBox.max.z-axle.children[0].geometry.boundingBox.min.z-2*bike.radius)>.001)throw Error('wrong wheel radius')
   }
   cam.position.set(x,y,z);cam.lookAt(0,ty,tz);cam.fov=j===2?56:40;cam.updateProjectionMatrix()
   r.render(scene,cam)
   if(!j)for(const c of [bike.model.getObjectByName('Roda depan'),bike.model.getObjectByName('Roda belakang'),bike.model.getObjectByName('Kemudi'),bike.model.getObjectByName('body')]){
    const g=c.isMesh?c.geometry:c.children[0].geometry,b=g.boundingBox
    log.push([kind,c.name,g.index.count/3,...b.min.toArray().map(n=>n.toFixed(3)),...b.max.toArray().map(n=>n.toFixed(3))])
   }
   ctx.drawImage(r.domElement,j*w,i*h,w,h)
  }
  scene.remove(bike.model)
 }
 return {log,url:canvas.toDataURL()}
}
`},loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl'},format:'iife',bundle:true,write:false})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 const {log,url}=await p.evaluate(()=>window.test())
 console.table(log)
 writeFileSync('qa/ride-bike.png',Buffer.from(url.split(',')[1],'base64'))
}finally{await b.close()}
