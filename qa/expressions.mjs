import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
const js=await build({stdin:{resolveDir:process.cwd(),contents:`
import {T} from './src/kit.js'
import {person} from './src/warga.js'
import {villager} from './src/villager.js'
import {face} from './src/psx.js'
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.05,1.05,.525,-.525,.1,15)
cam.position.set(0,1.54,5);cam.lookAt(0,1.395,0)
scene.background=new T.Color(0xa6c6bb)
const light=new T.DirectionalLight(0xffecd9,2.13);light.position.set(4,7,5)
scene.add(light,new T.HemisphereLight(0xfff8ee,0xa2b3d0,2))
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(960,480);document.body.append(renderer.domElement)
const models=[person(scene),villager(scene,0,0,0,0xb43225,0x28344b,true,2),person(scene,true)]
const cast=models.map((m,i)=>{
 const root=m.pivot||m.actor
 root.position.x=(i-1)*.664
 root.rotation.y=[.4,-.18,-.37][i]
 const head=m.head||m.rig.head
 return {head,who:{speech:[{text:'Halo, selamat pagi!',start:.35,end:2},{text:'Pagi, mampir dulu!',start:2.15,end:4},{text:'Monggo, silakan.',start:4.2,end:6}][i]},mesh:head.getObjectByName('Wajah · PSX')}
})
window.render=t=>{
 const frames=cast.map(({head,who,mesh},i)=>{
  head.rotation.set(0,.055*Math.sin(t*2.2+i),0)
  head.express(head,who,t>6.2?[3,4,5][i]:[1,1,2][i],t)
  return mesh.userData.frame
 })
 renderer.render(scene,cam)
 return {frames,jpg:renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]}
}
window.verify=()=>{
 const a=new T.Bone(),b=new T.Bone(),ma=face(a,0),mb=face(b,0)
 const x={speech:{start:0,end:2,text:'mau ke mana?'}},y={}
 let blink=0,separate=false,mouth=new Set(),tilt=0
 for(let i=0;i<500;i++){
  a.rotation.set(0,0,0);b.rotation.set(0,0,0)
  a.express(a,x,0,i/60);b.express(b,y,0,i/60)
  const f=ma.userData.frame,g=mb.userData.frame
  if(f%12>=8)blink++
  if(f%12>=8&&g%12<4)separate=true
  if(g%4||i>120&&f%4)throw Error('mouth overlap')
  mouth.add(f%4);tilt=Math.max(tilt,Math.abs(a.rotation.x))
 }
 return {blink,separate,mouth:mouth.size,tilt}
}
`},loader:{'.jpg':'binary','.bin':'binary','.glb':'binary'},define:{QA:'false'},bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.setContent('<body style="margin:0">')
 await page.addScriptTag({content:js.outputFiles[0].text})
 const test=await page.evaluate(()=>verify())
 console.log(test)
 assert(test.blink&&test.separate&&test.mouth===4&&test.tilt>.10)
 const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-pix_fmt','yuv420p','-movflags','+faststart','-c:v','libx264','-crf','16','Ekspresi-PSX.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(proc,'close')
 for(let i=0;i<192;i++){
  const {jpg,frames}=await page.evaluate(t=>render(t),i/24)
  const bytes=Buffer.from(jpg,'base64')
  if(i===23||i===161)writeFileSync('qa/ekspresi-'+i+'.jpg',bytes)
  if(!proc.stdin.write(bytes))await once(proc.stdin,'drain')
 }
 proc.stdin.end()
 assert.equal((await done)[0],0)
}finally{await browser.close()}
