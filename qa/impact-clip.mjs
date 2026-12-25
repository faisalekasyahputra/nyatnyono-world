import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const work=mkdtempSync(join(tmpdir(),'nyatnyono-clip-'))
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{
 name:'replay',setup(api){
 api.onLoad({filter:/scooters\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return {fleet,drawMirror',`
 window.placePair=()=>{
  const a=active,b=cars.find(v=>v.kind==='l300'&&!v.traffic)
  Object.assign(a,office,offset(office,0,-7),{speed:10.6,grade:0,steer:0})
  Object.assign(b,offset(office,.52,.52+a.length*.5+b.width*.5),{yaw:office.yaw+Math.PI*.5,speed:0})
  align(a);align(b);follow=a.yaw;freeYaw=tilt=0;camBlend=1
  window.peek=()=>phase
 }
 return {fleet,drawMirror`)}))
 api.onLoad({filter:/world\.js$/},({path})=>({contents:readFileSync(path,'utf8')
 .replace('function frame(now){','window.stepWorld=()=>frame(last+1000/24,true);function frame(now,manual){if(window.fixed&&!manual)return;')}))
 api.onLoad({filter:/crash-sound\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('node.play(delay)',`
  const hz=node.buffer.sampleRate,from=Math.round(node.offset*hz)
  const length=Math.round((node.duration??node.loopEnd-node.loopStart)*hz)
  window.samples.push({frame:window.tick+delay*24,rate:hz*node.getPlaybackRate(),gain:gain*listener.getMasterVolume(),
   samples:Array.from(node.buffer.getChannelData(0).subarray(from,from+length))})
  node.play(delay)`)}))
 }
}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1024,height:640}})
 page.on('pageerror',console.error)
 await page.route('http://localhost/replay',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/replay#naik-beat')
 await page.waitForFunction(()=>window.worldRide?.phase==='drive')
 await page.keyboard.press('Shift')
 await page.evaluate(()=>{window.fixed=true;window.samples=[];placePair()})
 await page.keyboard.down('w')
 const n=139
 const states=new Set()
 for(let i=0;i<n;i++){
  const [phase,img]=await page.evaluate(i=>{
   window.tick=i
   stepWorld()
   return [peek(),document.querySelector('#view').toDataURL('image/jpeg',.955).split(',')[1]]
  },i)
  if(i===19)await page.keyboard.up('w')
  if(!states.has(phase)){console.log(i,phase);states.add(phase)}
  writeFileSync(join(work,i+'.jpg'),Buffer.from(img,'base64'))
 }
 assert(states.has('fall')&&states.has(''))
 const audio=new Float32Array(n*2000)
 for(const {frame,rate,gain,samples} of await page.evaluate(()=>window.samples)){
  const start=Math.round(frame*2000)
  for(let i=0;i*rate/48000<samples.length&&start+i<audio.length;i++)audio[start+i]+=samples[Math.floor(i*rate/48000)]*gain
 }
 assert(audio.some(v=>Math.abs(v)>.1))
 writeFileSync(join(work,'clip.raw'),Buffer.from(audio.buffer))
 execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','24','-i',join(work,'%d.jpg'),'-f','f32le','-ar','48000','-ac','1','-i',join(work,'clip.raw'),'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-af','volume=0.72','-c:a','aac','-b:a','144k','Tabrakan-BeAT.mp4'])
 console.log('Replay OK',work)
}finally{await browser.close()}
