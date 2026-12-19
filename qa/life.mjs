import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const profile=mkdtempSync(join(tmpdir(),'nyat-life-'))
let previous
for(const second of [false,true]){
 const ctx=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader'],viewport:{width:420,height:850}})
 try{
 const page=ctx.pages()[0],errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e)})
 await page.addInitScript(second=>{const now=Date.now;Date.now=()=>Math.floor(now()/86400000)*86400000+(second?3:0)*86400000+5*3600000+now()%60000},second)
 if(!second){
  await page.goto('http://127.0.0.1:4318/World.html#naik-bus')
  await page.waitForFunction(()=>document.body.dataset.ride==='drive')
 }
 await page.goto('http://127.0.0.1:4318/World.html#terminal')
 await page.waitForSelector('#loading',{state:'detached',timeout:18000})
 await page.click('#options');await page.click('#directory')
 const list=page.locator('.lifeList')
 console.log(await page.innerText('.life>p'))
 assert(await list.locator('details').count()>80)
 await page.fill('.life input','Kasir')
 await list.locator('summary').click()
 if(second){
  assert.match(await list.innerText(),/Berkenalan dengan pemain/)
  assert.match(await list.innerText(),/3 giliran selesai/)
 }
 await list.getByRole('button',{name:'Kirim salam'}).click()
 console.log(await list.innerText())
 if(second)assert.match(await list.innerText(),/bertemu lagi/)
 await page.screenshot({path:'qa/kabar.jpg',quality:90})
 const rows=await page.evaluate(()=>new Promise(resolve=>{
 const open=indexedDB.open('nyatnyono-life')
 open.onsuccess=()=>{const get=open.result.transaction('residents').objectStore('residents').getAll();get.onsuccess=()=>resolve(get.result)}
 }))
 console.log(rows.length,rows.filter(x=>x.role==='Sopir truk').length)
 if(second){
  for(const old of previous){
   const r=rows.find(d=>d.id===old.id)
   assert.equal(r.home,old.home)
   for(const [id,n] of Object.entries(old.friends||{}))assert(r.friends[id]>=n)
  }
  console.log('retained contacts',previous.filter(d=>d.friends).length)
 }else{
  previous=rows
  assert(rows.some(d=>d.friends))
 }
 assert.equal(new Set(rows.map(r=>r.home)).size,rows.length)
 assert(rows.every(d=>d.home&&d.name&&d.role&&d.task&&d.location&&d.events.length<=12))
 assert.equal(rows.filter(r=>r.id.startsWith('garage-bus-seat-')&&r.counts.ride===1).length,11)
 if(second)assert(rows.every(r=>r.level>=2&&r.shifts>=3))
 assert.equal(rows.find(r=>r.id==='mart').counts.greeting,second?2:1)
 assert.equal(rows.filter(r=>r.role==='Sopir truk').length,12)
 assert.deepEqual(errors,[])
 }finally{await ctx.close()}
}
