import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Test-only access to accelerate transit between the same checkpoints that
// the game uses. The production bundle exposes no mission or position hooks.
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',write:false,define:{QA:'true'},plugins:[{
 name:'journey',setup(api){
  api.onLoad({filter:/[\\/]world\.js$/},({path})=>({contents:readFileSync(path,'utf8')+`

   window.test={interact,shopSite,hall,atHallDoor,atMart,atDesk,warungView,story,rides,position,camera,warp,hit,outside,localTraffic,residents,
    look(x,z,angle){warp({x,z},angle);streetCam(true);pitch=.157},
    advance(n,keys=[]){for(let i=0;i<n&&rides.active;i++)rides.frame(.05,camera,new Set(keys),0,0,false)}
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

 await page.goto('http://localhost/test#balai-desa')
 await page.waitForFunction(()=>window.test&&!document.getElementById('loading'))
 const points=await page.evaluate(()=>{
   const {outside,hall,shopSite}=test
   const mart=(u,v)=>({
    x:1017.5+Math.cos(shopSite.yaw)*u+Math.sin(shopSite.yaw)*v,
    z:-1091.55-Math.sin(shopSite.yaw)*u+Math.cos(shopSite.yaw)*v
   })
   return {
    hall:[outside(0,3.85),outside(0,6),outside(1.48,3.85),hall.yaw],
    mart:[mart(0,.57),mart(0,3),mart(-2,.63),shopSite.yaw],
    umi:[{x:178.666,z:-127.515},{x:183.54,z:-131.53},{x:178.666,z:-126.737},Math.PI/2]
   }
 })
 for(const [kind,[front,far,side,yaw]] of Object.entries(points)){
   const check=async p=>page.evaluate(([q,yaw])=>{
    const {look,hit,story,atHallDoor,atMart,position,atDesk,rides}=test
    look(q.x,q.z,yaw)
    return {blocked:hit(q.x,q.z),action:story.action()||(atHallDoor()?'hall':atMart(position)?'mart':atDesk()?'desk':null),ride:rides.nearby()?.kind}
   },[p,yaw])
   for(const p of [far,side]){
    const test=await check(p)
    assert.equal(test.action,null)
    await page.keyboard.press('e')
    assert.ok(await page.evaluate(p=>!window.test.story.indoors&&Math.hypot(test.position.x-p.x,test.position.z-p.z)<.05,p))
   }
   const good=await check(front)
   console.log(kind,good)
   assert.equal(good.blocked,false)
   assert.equal(good.action,kind==='umi'?'Masuk Toko Umi':kind)
   await page.waitForFunction(()=>!document.querySelector('#cta').hidden)
   await snap('pintu-'+kind)
   if(kind!=='mart'){
    await page.keyboard.press('e')
    await page.waitForFunction(k=>k==='hall'?test.atDesk():test.story.indoors,kind)
   }
 }
 const stall=await page.evaluate(()=>{const p=test.warungView(true);return [p,test.hit(p.x,p.z)]})
 console.log('warung',stall)
 assert.equal(stall[1],false)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
