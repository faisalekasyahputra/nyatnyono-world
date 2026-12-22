import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1120,height:710}})
const errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,200));errors.push(m.text())}})
const snap=async name=>page.screenshot({path:'qa/car-'+name+'.jpg',quality:92})
const key=k=>page.keyboard.press(k)
const phase=async value=>{
 // Passing drivers may talk meanwhile. Only the phase decides.
 await page.waitForFunction(s=>document.body.dataset.ride===s,value,{timeout:15000}).catch(async()=>{
  throw Error('Fase '+value+' tidak tercapai: '+await page.evaluate(()=>document.body.dataset.ride+' · '+document.querySelector('#rideNote').textContent))
 })
}
try{
 for(const kind of (process.argv.length>2?process.argv.slice(2):['l300','bus'])){
  await page.goto(pathToFileURL(resolve('World.html')).href+'?test='+kind+'#naik-'+kind)
  await page.waitForSelector('#loading',{state:'detached'})
  await phase('mount')
  if(await page.evaluate(()=>window.worldRide!=null))await page.waitForFunction(()=>window.worldRide.progress>.37)
  else await page.waitForTimeout(1100)
  await snap(kind+'-open')
  await phase('drive');await snap(kind+'-follow')
  await key('v')
  await page.waitForSelector('body.ridePov',{state:'attached'});await page.waitForTimeout(320);await snap(kind+'-cabin')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>+document.getElementById('kmh').textContent>10)
  await page.keyboard.down('d');await page.waitForTimeout(280)
  await snap(kind+'-turn')
  await page.keyboard.up('d');await page.keyboard.up('w')
  await key('e');await phase('exit')
  await page.waitForTimeout(1100);await snap(kind+'-exit')
  await phase('');await page.waitForSelector('#action:visible')
  await snap(kind+'-foot')
  await key('e');await phase('drive')
  await page.keyboard.down('s')
  await page.waitForFunction(()=>document.getElementById('driveGear').textContent==='R')
  await page.keyboard.up('s');await page.keyboard.down('Space')
  await page.waitForFunction(()=>document.getElementById('driveGear').textContent==='N')
  await page.keyboard.up('Space')
  console.log(kind,'drive/POV/exit/remount/reverse/brake OK')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
