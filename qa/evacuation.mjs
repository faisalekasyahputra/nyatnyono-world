import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const buildResult=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{
 name:'parking',setup(api){
 api.onLoad({filter:/evacuation\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return start','window.inspectExit={update,clear,outside};return start')}))
 api.onLoad({filter:/scooters\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return {fleet,drawMirror',`
 window.checkExit=()=>{
  const {update,clear,outside}=inspectExit
  return ['bus','l300'].map(kind=>{
   const b=cars.find(v=>v.kind.startsWith(kind)&&v.staffed&&clear(v))
   if(!b)throw Error('No clear door '+kind)
   const count=b.riders.length
   fleet.take(b)
   let t=0
   function tick(n){
    for(let i=0;i<n&&b.evacuating;i++)update(b,.05,t+=.05)
   }
   for(const speed of [3,-1,.0005]){
    b.speed=speed;tick(60)
    if(b.exit.rotation.y||b.people.count!==count)throw Error('Exit in motion')
   }
   b.speed=0;tick(25)
   if(!b.exitLocked||!b.evacuating.walk)throw Error('No boarding lock')
   simulate(b,1,0,false)
   if(b.speed)throw Error('Moved while stepping out')
   for(let i=0;i<100&&b.exitLocked;i++)tick(1)
   if(b.exit.rotation.y||b.riders.length!==count-1)throw Error('Queue failed to pause')
   b.speed=2;tick(80)
   if(b.riders.length!==count-1)throw Error('Passenger left in motion')
   b.speed=0;tick(1200)
   if(b.riders.length||b.exitLocked||b.exit.rotation.y||b.people.queue.length)throw Error('Incomplete evacuation')
   return [kind,count,outside.size]
  })
 }
 window.vehicleCount=()=>cars.length
 return {fleet,drawMirror`)}))
 }
}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+buildResult.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1050,height:720}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,280))})
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#terminal')
 await page.waitForSelector('#loading',{state:'detached'})
 await page.waitForFunction(()=>vehicleCount()>12)
 const result=await page.evaluate(()=>checkExit())
 console.log(result)
 assert.deepEqual(result,[['bus',11,11],['l300',4,15]])
 assert.deepEqual(errors,[])
}finally{await browser.close()}
