import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Test-only access to accelerate transit between the same checkpoints that
// the game uses. The production bundle exposes no mission or position hooks.
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',write:false,define:{QA:'true'},plugins:[{
 name:'journey',setup(api){
  api.onLoad({filter:/[\\/]world\.js$/},({path})=>({contents:readFileSync(path,'utf8')+`

   window.test={story,rides,position,camera,warp,hit,outside,localTraffic,residents,
    look(x,z,angle){warp({x,z},angle);streetCam(true);pitch=.157},
    // Villagers move along, or one who stands in the way could never step aside.
    advance(n,keys=[]){for(let i=0;i<n&&rides.active;i++){
     rides.frame(.05,camera,new Set(keys),0,0,false)
     clock+=.05;village.frame(clock);rides.fleet.avoid(.05)
    }}
   }
  `}))
 }
}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:700},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e.stack?.slice(0,550))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,320))}})
 page.setDefaultTimeout(25000)
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 const snap=async n=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  await page.screenshot({path:'qa/'+n+'.jpg',quality:91})
 }
 await page.goto('http://localhost/test#kerja-bakti')
 await page.waitForFunction(()=>window.test&&!document.getElementById('loading'))
 await page.waitForTimeout(1500)
 const traffic=()=>page.evaluate(()=>test.localTraffic.filter(u=>!!u.path&&u.body?.node.visible).map(u=>[u.kind,u.velocity.toFixed(1),u.x.toFixed(1),u.z.toFixed(1)]))
 const group=async key=>{
  await page.waitForFunction(k=>[...test.residents.values()].filter(r=>r.now?.key===k).length===6,key)
  await snap(key)
 }
 await group('bersih')
 await page.evaluate(()=>Object.assign(test.story.state,{day:3,minutes:995}))
 await group('kumpul')
 await page.evaluate(()=>Object.assign(test.story.state,{day:2,minutes:995}))
 await page.waitForFunction(()=>![...test.residents.values()].some(r=>r.now?.slot!=null))
 console.log('office',await traffic())
 const first=await traffic()
 const van=first.find(([kind])=>kind==='l300')
 assert.ok(van)
 await page.waitForFunction(([, ,x,z])=>test.localTraffic.some(u=>u.kind==='l300'&&u.body?.node.visible&&u.velocity>0&&Math.hypot(u.x-x,u.z-z)>.8),van)
 console.log('Angkot bergerak',van,(await traffic()).find(([kind])=>kind==='l300'))
 assert.ok(new Set(first.map(a=>a[0])).size>=6)
 for(const kind of ['pcx','cub','drag','cafe','vario','lx','rz','kuhl','a90']){
  const result=await page.evaluate(async kind=>{
   const {rides,camera,position,advance}=test
   await rides.mount(kind,-1.35,camera,false,true)
   advance(50)
   const start={...position}
   // Someone may stand in front. They have 12 seconds to step aside.
   let moved=0
   for(let i=0;i<240&&(i<13||moved<=.05);i++){
    advance(1,['KeyW','KeyA'])
    moved=Math.hypot(position.x-start.x,position.z-start.z)
   }
   return [rides.vehicle,rides.phase,moved.toFixed(2),document.getElementById('rideNote').textContent]
  },kind)
  console.log(kind,result)
  assert.equal(result[0],kind)
  assert.equal(result[1],'drive')
  assert.ok(+result[2]>.04)
  await snap('test-'+kind)
  await page.evaluate(()=>test.rides.switchCamera())
  if(kind==='a90')await snap('test-kabin')
  const [stopped,why]=await page.evaluate(()=>{
   const {rides,camera,advance}=test
   rides.dismount(camera);advance(70)
   const end=[!rides.active,rides.phase+' · '+document.getElementById('rideNote').textContent]
   rides.end()
   return end
  })
  assert.ok(stopped,kind+' tidak bisa turun: '+why)
 }
 for(const [x,z] of [[1019,-1093],[1404,717],[-36,-94],[205,-222]]){
  await page.evaluate(([x,z])=>test.look(x,z,0),[x,z])
  await page.waitForFunction(()=>test.localTraffic.some(u=>u.body?.node.visible&&u.velocity>0&&Math.hypot(u.x-test.position.x,u.z-test.position.z)<130),null,{timeout:18000})
  console.log(x,z,(await traffic()).map(p=>p[0]))
 }
 await page.goto('http://localhost/test')
 await page.waitForFunction(()=>test.story.indoors&&!test.story.loading&&!document.getElementById('loading'))
 await page.keyboard.press('KeyE')
 await page.click('#journey')
 await page.getByText('Pilih motor untuk berangkat',{exact:true}).click()
 await page.getByRole('button',{name:'Honda PCX',exact:true}).click()
 await page.waitForFunction(()=>test.rides.phase==='drive')
 assert.equal(await page.evaluate(()=>test.rides.vehicle),'pcx')
 await page.evaluate(()=>test.story.save())
 await page.reload()
 await page.waitForFunction(()=>window.test&&test.rides.phase==='drive'&&!test.story.loading)
 assert.equal(await page.evaluate(()=>test.rides.vehicle),'pcx')
 console.log('Toko Umi & save OK')
 console.log('errors',errors.length)
 assert.equal(errors.length,0)
}finally{await browser.close()}
