import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const buildResult=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{
 name:'parking',setup(api){
 api.onLoad({filter:/street-fleet\.js$/},({path})=>({contents:readFileSync(path,'utf8')
  .replace('current.walk={yaw',`const root=npc.pivot,start=root.position.clone()
   window.escapeDistance=()=>root.position.distanceTo(start)
   current.walk={yaw`)}))
 api.onLoad({filter:/scooters\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return {fleet,drawMirror',`
 window.vehicles=()=>cars.map(b=>({kind:b.kind,x:b.x,z:b.z,speed:b.speed,ai:!!b.traffic,driver:b.staffed,
 count:b.people.count,entry:entry(b,hit,occupied)?.ground,fit:fits(b,b,hit,occupied)}))
 window.gotoBike=()=>{const b=bikes.find(b=>b.staffed&&!b.traffic);Object.assign(position,offset(b,-.81,0))}
 window.gotoDoor=i=>{const b=cars[i];Object.assign(position,entry(b,hit,occupied)?.ground||doorPoint(b))}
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
 const snap=n=>page.screenshot({path:'qa/handover-'+n+'.jpg',quality:90})
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#terminal')
 await page.waitForSelector('#loading',{state:'detached'})
 await page.waitForFunction(()=>vehicles().length>12)
 const fleet=await page.evaluate(()=>vehicles())
 assert(fleet.filter(b=>!b.ai).every(b=>b.fit&&b.entry))
 console.table(fleet.map(({kind,driver,fit,entry,count})=>({kind,driver,fit,door:!!entry,count})))
 for(const test of ['bus','truck','l300','motor']){
  if(test==='motor')await page.evaluate(()=>gotoBike())
  else if(test==='l300')await page.evaluate(()=>gotoDoor(vehicles().findIndex(b=>b.kind==='l300'&&b.driver&&!b.ai&&b.entry)))
  else if(test==='bus')await page.evaluate(()=>gotoDoor(vehicles().findIndex(b=>b.driver&&b.kind.startsWith('bus')&&b.fit&&b.entry)))
  else{
   await page.evaluate(()=>{const i=vehicles().findIndex(b=>b.kind==='l300'&&!b.driver&&b.x>190&&b.z>-180);gotoDoor(i)})
   await page.waitForFunction(()=>vehicles().some(b=>b.ai&&b.kind.startsWith('truck')&&b.entry&&b.fit),null,{timeout:30000})
   await page.evaluate(()=>gotoDoor(vehicles().findIndex(b=>b.ai&&b.kind.startsWith('truck')&&b.entry&&b.fit)))
  }
  await page.waitForFunction(t=>document.querySelector('#action').textContent.includes('Rebut')&&document.querySelector('#action').textContent.toLowerCase().includes(t==='truck'?'truk':t==='motor'?'rebut':t),test,{timeout:8000})
  await snap(test+'-offer')
  await page.keyboard.press('e')
  await page.waitForFunction(()=>worldRide.phase==='take')
  await page.waitForTimeout(930);await snap(test+'-driver')
  await page.waitForFunction(()=>worldRide.phase==='drive')
  // On a narrow road he may first wait for a truck that passes the other way.
  await page.waitForFunction(()=>escapeDistance()>3,null,{timeout:4000}).catch(()=>{})
  const distance=await page.evaluate(()=>escapeDistance())
  console.log(test,'escape (m)',distance)
  assert(distance>3,'Driver stuck near door: '+test)
  await page.keyboard.press('v')
  await page.waitForFunction(()=>worldRide.pov)
  await snap(test+'-cabin')
  await page.keyboard.press('c')
  await page.waitForTimeout(430);await snap(test+'-passengers')
  await page.click('#speedDial')
  await page.keyboard.press('e')
  await page.waitForFunction(()=>!worldRide.phase)
  await page.waitForFunction(()=>document.querySelector('#action').textContent.includes('Naik'))
  console.log(test,'OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
