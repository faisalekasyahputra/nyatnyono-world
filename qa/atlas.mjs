import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1260,height:740}})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.log(e)})
const click=id=>page.click('#'+id)
const key=k=>page.keyboard.press(k)
const snap=async name=>{
 await page.waitForTimeout(320)
 await page.screenshot({path:'qa/play-'+name+'.jpg',quality:91})
 console.log(name)
}
try{
 await page.goto(pathToFileURL(resolve('World.html')).href+'#balai-desa')
 await page.waitForSelector('#loading',{state:'detached'})
 if(await page.evaluate(()=>!!window.worldRide))await key('Space')
 if(await page.evaluate(()=>!!window.worldRide)){
  await page.waitForFunction(()=>window.worldRide.lift>.15)
  await snap('jump')
  await page.waitForFunction(()=>window.worldRide.lift===0)
 }
 await key('m');await page.waitForSelector('#atlas[open]')
 await page.fill('#findPlace','makam syekh')
 await page.click('#routeList button')
 await snap('atlas')
 await click('startRoute')
 await page.waitForSelector('#guidance:visible')
 await page.waitForTimeout(850)
 await snap('route')
 await page.mouse.move(595,345);await page.mouse.down();await page.mouse.move(880,335);await page.mouse.up()
 await snap('follow')
 await page.mouse.move(880,335);await page.mouse.down();await page.mouse.move(595,345);await page.mouse.up()
 await page.waitForTimeout(1250)
 await page.keyboard.down('d');await page.waitForTimeout(1800);await page.keyboard.up('d')
 await snap('turn')
 await key('v');await snap('pov')
 await key('v');await snap('shoulder')
 await key('v');await snap('far')
 await key('v')
 await key('f');await page.waitForFunction(()=>!!document.fullscreenElement)
 await key('f');await page.waitForFunction(()=>!document.fullscreenElement)
 await click('radar');await click('planAll');await snap('coastmap')
 await click('stopRoute');await click('atlasClose');await page.waitForSelector('#guidance',{state:'hidden'})
 for(const id of ['Hutan pesisir','Tebing laut']){
  await click('jump');await page.locator('#destList button',{hasText:id}).click()
  await snap(id.split(' ')[0])
 }
 await page.keyboard.down('w');await page.waitForTimeout(1700);await page.keyboard.up('w')
 await snap('edge')
 if(await page.evaluate(()=>!!window.worldRide)){
  const x=await page.evaluate(()=>window.worldRide.position.x)
  assert.ok(x>1902&&x<=1904.24)
 }
 await page.setViewportSize({width:390,height:844})
 await click('jump');await page.locator('#destList button',{hasText:'Kantor Desa'}).click()
 await click('mapKey')
 await page.locator('#routeList button',{hasText:'Sendang Kalimah'}).click()
 await snap('mobile')
 await click('startRoute');await snap('mobile-route')
 await click('guidance');await click('stopRoute')
 await page.setViewportSize({width:844,height:390})
 await click('planCenter');await page.locator('#villagePlan').click({position:{x:185,y:62}})
 await snap('wide')
 await click('startRoute');await snap('wide-route')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
