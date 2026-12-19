import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1120,height:700}})
page.setDefaultTimeout(32000)
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,240));errors.push(m.text())}})
const snap=async name=>{
 if(name.endsWith('-pov')){
  const hud=await page.locator('#rideHud').boundingBox(),stick=await page.locator('#stick').boundingBox()
  assert.ok(hud.y+hud.height<=stick.y || hud.x>=stick.x+stick.width,'Panel kecepatan menutupi joystick')
 }
 await page.screenshot({path:'qa/ride-'+name+'.jpg',quality:92});console.log(name,await page.evaluate(()=>window.worldRide||document.body.dataset.ride))}
const ride=state=>page.waitForFunction(s=>document.body.dataset.ride===s,state)
const load=async hash=>{
 await page.goto(pathToFileURL(resolve('World.html')).href+'?test='+hash+'#'+hash)
 await page.waitForSelector('#loading',{state:'detached'})
}
try{
 for(const kind of ['vespa','beat']){
 await load('naik-'+kind)
 await ride('mount');await page.waitForTimeout(470);await snap(kind+'-mount')
 await ride('drive');await snap(kind)
 await page.keyboard.press('v');await page.waitForTimeout(340);await snap(kind+'-pov')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>Number(document.getElementById('kmh').textContent)>9)
 await page.keyboard.down('a');await page.waitForTimeout(280);await page.keyboard.up('a')
 await page.keyboard.up('w');await snap(kind+'-road')
 await page.keyboard.press('e')
 await ride('exit');await page.waitForTimeout(420);await snap(kind+'-exit')
 await ride('');await page.waitForSelector('#action:visible')
 await snap(kind+'-foot')
 await page.click('#action');await ride('drive')
 await page.click('#dismount');await ride('')
 }
 await page.setViewportSize({width:390,height:844})
 await load('terminal')
 await page.click('#explore');await page.click('#rideChooser');await page.click('#vespaView')
 await snap('garage-mobile')
 await page.click('#takeRide');await ride('drive');await snap('terminal-mobile')
 await page.click('#rideCamera');await page.waitForTimeout(440);await snap('mobile-pov')
 const b=await page.locator('#gas').boundingBox()
 await page.mouse.move(b.x+10,b.y+10);await page.mouse.down()
 await page.waitForFunction(()=>Number(document.getElementById('kmh').textContent)>4)
 await page.mouse.up()
 await page.click('#dismount');await ride('')
 await page.click('#jump');await page.getByRole('button',{name:/Kantor Desa \/ Balai Desa/}).click()
 await page.keyboard.press('b');await page.click('#takeRide');await ride('drive')
 await page.click('#jump');await page.getByRole('button',{name:'Terminal Bus Nyatnyono'}).click()
 await ride('')
 assert.deepEqual(errors,[])
 console.log('ride tests OK')
}finally{await browser.close()}
