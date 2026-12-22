import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'}})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:920,height:660}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e)})
 await page.addInitScript(()=>{const base=Math.floor(Date.now()/86400000)*86400000+7*3600000+240000;Date.now=()=>base+performance.now()})
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#terminal')
 await page.waitForFunction(()=>window.residents?.size>=270&&residents.get('mart').day)
 const report=await page.evaluate(()=>{
 let bad=[],blocked=0,points=0,legs=0,sites=new Map(),peak=0
 const ids=new Set()
 for(const r of residents.values()){
  const d=r.day
  if(ids.has(d.home.id)||d.entries.some((e,i)=>e.at<0||e.at>86400||i&&e.at<d.entries[i-1].at)||d.state(86399).id!==d.home.id)bad.push(r.id)
  ids.add(d.home.id)
  for(const entry of d.entries)if(entry.leg!=null){
   const a=d.state(entry.at),b=d.state(d.advance(entry.at,.1,entry.leg))
   if(b.leg===entry.leg)peak=Math.max(peak,(b.dist-a.dist)/.1)
  }
  for(const l of d.legs){
   legs++
   for(const e of l.edges)for(let j=0;j<e.end-e.start;j+=.65){
    const x=e.p.x+j*Math.sin(e.yaw),z=e.p.z+j*Math.cos(e.yaw)
    points++
    if(checkStreet(x,z)){blocked++;const key=Math.round(x)+','+Math.round(z);sites.set(key,(sites.get(key)||0)+1)}
   }
  }
 }
 return {bad,legs,homes:ids.size,blocked,points,peak,sites:[...sites].sort((a,b)=>b[1]-a[1]).slice(0,10)}
 })
 console.log(report)
 assert.equal(report.blocked,0)
 assert(report.peak>1.15&&report.peak<1.45)
 if(!process.argv.includes('--check')){
 assert.equal(report.bad.length,0)
 await page.click('#options');await page.click('#directory');await page.fill('.life input','Kasir')
 await page.click('.lifeList summary');await page.locator('.dayEntry').first().click()
 for(let i=0;i<8;i++){
  await page.waitForTimeout(450)
  console.log(await page.innerText('#dayPreview span'))
  if(i===3){
   await page.waitForSelector('#greetNpc',{state:'visible',timeout:4500})
   assert.match(await page.innerText('#greetNpc'),/Laras/)
   await page.keyboard.press('g')
   await page.waitForFunction(()=>[...residents.values()].some(r=>r.speech?.start<=performance.now()/1000&&r.speech?.end>performance.now()/1000),null,{timeout:4500})
   await page.waitForFunction(()=>document.querySelector('#rideNote').textContent.includes('Monggo')||document.querySelector('#rideNote').textContent.includes('mampir dulu')||document.querySelector('#rideNote').textContent.includes('Ketemu lagi'),null,{timeout:4500})
   await page.screenshot({path:'qa/sapa.jpg',quality:90})
  }
  await page.screenshot({path:'qa/routine-'+i+'.jpg',quality:76})
  if(i<7)await page.click('#dayPreview button')
 }
 await page.locator('#dayPreview button').last().click()
 await page.waitForFunction(()=>[...residents.values()].some(r=>r.data.counts.chat&&r.peer?.data.friends[r.id]))
 assert(await page.evaluate(()=>[...residents.values()].some(r=>r.data.counts.chat&&r.peer?.data.friends[r.id])))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
