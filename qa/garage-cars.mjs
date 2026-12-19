import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
const errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'||m.text().includes('Feedback loop')){console.log(m.text().slice(0,200));errors.push(m.text())}})
const snap=async name=>page.screenshot({path:'qa/car-'+name+'.jpg',quality:91})
const phase=s=>page.waitForFunction(p=>document.body.dataset.ride===p,s).catch(async e=>{
 console.log(await page.evaluate(()=>[document.body.dataset.ride,document.querySelector('#rideNote').textContent,window.worldRide]))
 await snap('garage-stuck')
 throw e
})
const tap=id=>page.tap('#'+id)
try{
 await page.goto(pathToFileURL(resolve('World.html')).href+'#balai-desa')
 await page.waitForSelector('#loading',{state:'detached'})
 for(const id of (process.argv.includes('--short')?['van',0,7]:['van',0,1,2,3,4,5,6,7,8,9,10,11,12,13])){
  await tap('explore');await tap('rideChooser')
  if(id==='van')await tap('vanView')
  else{
   await tap('busView')
   if(id===0){
    await page.selectOption('#fleetChoice','7')
    assert.equal(await page.locator('#takeRide').isVisible(),true)
   }
   await page.selectOption('#fleetChoice',String(id))
  }
  if(id===0)await snap('garage-phone')
  await tap('takeRide');await phase('drive');await tap('rideCamera')
  await page.waitForTimeout(420)
  if(id==='van'||id===0){
   await snap('phone-'+id)
   await page.setViewportSize({width:1150,height:710})
   await page.waitForTimeout(450)
   await snap('dash-'+id)
   await page.setViewportSize({width:390,height:844})
  }
  const box=await page.locator('#gas').boundingBox()
  await page.mouse.move(box.x+12,box.y+10);await page.mouse.down()
  await page.waitForFunction(()=>+document.querySelector('#kmh').textContent>=4)
  await page.mouse.up();await tap('dismount');await phase('')
  if(id==='van'||id===0){
   await tap('mapKey');await page.locator('#routeTabs button',{hasText:'Parkir'}).tap()
   assert.ok(await page.locator('#routeList button').count()>=2)
   await tap('atlasClose')
   await page.keyboard.down('s')
   await page.waitForFunction(()=>!document.querySelector('#action').textContent.startsWith('Naik '),null,{timeout:5200}).catch(async e=>{
    console.log(await page.evaluate(()=>window.worldRide));await snap('walk-check');throw e
   })
   await page.keyboard.up('s')
  }
  console.log(id,'garage, drive, exit OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
