import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
const js=await build({stdin:{resolveDir:process.cwd(),contents:`
import {T,box,group} from './src/kit.js'
import {person} from './src/warga.js'
import {villager} from './src/villager.js'
import {face} from './src/psx.js'
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.86,1.86,1.05,-1.05,.1,15)
cam.position.set(0,1.37,5);cam.lookAt(0,.90,0)
scene.background=new T.Color(0xa6c6bb)
const light=new T.DirectionalLight(0xffecd9,2.13);light.position.set(4,7,5)
scene.add(light,new T.HemisphereLight(0xfff8ee,0xa2b3d0,2))
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(960,542);document.body.append(renderer.domElement)
const player=person(scene,true),a=villager(scene,0,0,.58,0x256d66,0x252e45,false,1),b=villager(scene,1.16,0,-1.34,0xb43225,0x28344b,true,2)
player.pivot.position.x=-1.16;player.pivot.rotation.y=.72
box(scene,0x7e9787,0,-.061,0,15,.12,5)
const bag=group(b.hands[1],.018,-.215,.008)
box(bag,0xecc890,0,0,0,.23,.29,.16)
for(const side of [-1,1])box(bag,0xaf7e42,.045*side,.18,0,.014,.11,.014)
const smooth=T.MathUtils.smoothstep
let dist=0
a.actor.life={speech:{start:0,end:2,text:'Selamat pagi'}}
b.actor.life={speech:{start:6,end:8,text:'Belum, maaf'}}
window.render=t=>{
 performance.now=()=>t*1000
 const run=smooth(t,3.7,4.2)-smooth(t,5.1,5.5)
 const mix=smooth(t,2,2.6)-smooth(t,5.4,6.1)
 dist+=mix*1.3/24
 player.update(1/24,t,(1.6+3*run)*mix)
 a.step(dist,mix,t,smooth(t,.4,1)-smooth(t,1.45,2),0,false,run)
 b.step(dist,mix,t+1,0,0,true)
 renderer.render(scene,cam)
 return {jpg:renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]}
}
window.verify=()=>{
 const p=new T.Vector3()
 let drift=0,min=Infinity,max=0
 for(let i=0;i<400;i++){
  a.step(i*.01,i<160?0:1,i/60)
  for(const [j,[hip,knee,shoe]] of a.legs.entries()){
   shoe.getWorldPosition(p);a.actor.worldToLocal(p)
   if(i<160)drift=Math.max(drift,Math.abs(p.y-.071),Math.abs(p.x-(j?1:-1)*.121))
   const bend=hip.quaternion.angleTo(knee.quaternion.clone().premultiply(hip.quaternion))
   min=Math.min(min,bend);max=Math.max(max,bend)
  }
 }
 return {drift,min,max}
}
`},loader:{'.jpg':'binary','.bin':'binary','.glb':'binary'},define:{QA:'false'},bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.setContent('<body style="margin:0">')
 await page.addScriptTag({content:js.outputFiles[0].text})
 const test=await page.evaluate(()=>verify())
 console.log(test)
 assert(test.drift<.001&&test.min>.12&&test.max<2.2)
 const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-pix_fmt','yuv420p','-movflags','+faststart','-c:v','libx264','-crf','16','Mocap-PSX.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(proc,'close')
 for(let i=0;i<192;i++){
  const {jpg,frames}=await page.evaluate(t=>render(t),i/24)
  const bytes=Buffer.from(jpg,'base64')
  if(i===24||i===85||i===115)writeFileSync('qa/mocap-'+i+'.jpg',bytes)
  if(!proc.stdin.write(bytes))await once(proc.stdin,'drain')
 }
 proc.stdin.end()
 assert.equal((await done)[0],0)
}finally{await browser.close()}
