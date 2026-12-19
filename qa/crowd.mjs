import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1250,height:820}})
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,200));errors.push(m.text())}})
const snap=async name=>{await page.waitForTimeout(700);await page.screenshot({path:'qa/'+name+'.jpg',quality:93});console.log(name)}
try{
 page.setDefaultTimeout(45000)
 await page.goto(pathToFileURL(resolve('index.html')).href+'#terminal')
 for(const [i,counts] of ['9,6,45','2,2,8','5,5,29'].entries()){
 await page.waitForSelector('#load',{state:'detached'})
 assert.equal(await page.getAttribute('body','data-terminal'),counts)
 await page.waitForSelector('body[data-buses]',{state:'attached'})
 assert.equal((await page.getAttribute('body','data-buses')).split(',').length,+counts[0])
 await snap(['padat','sepi','foto'][i])
 if(i<2){
 await page.click('#explore')
 await Promise.all([page.waitForURL('**?suasana='+(i===0?'sepi':'foto')+'#terminal'),page.click('#busCrowd')])
 }
 }
 await page.goto(pathToFileURL(resolve('World.html')).href+'?suasana=foto#terminal')
 await page.waitForSelector('#loading',{state:'detached'})
 assert.equal(await page.getAttribute('body','data-terminal'),'5,5,29')
 await page.click('#explore')
 await page.click('#viewCars')
 await page.click('#busView')
 assert.equal(await page.textContent('#modelName'),'Bus Pariwisata')
 await snap('garasi-bus')
 await page.setViewportSize({width:375,height:740})
 await snap('garasi-bus-ponsel')
 assert.equal(await page.locator('#fleetChoice option').count(),14)
 for(let i=1;i<14;i++){
 await page.click('#nextUnit')
 assert.equal(await page.inputValue('#fleetChoice'),String(i))
 assert.equal(await page.textContent('#modelName'),i<6?'Bus Pariwisata':i===6?'Bus kota':'Truk')
 if(i===8||i===13)await snap('unit-'+i)
 }
 await page.click('#nextUnit')
 assert.equal(await page.inputValue('#fleetChoice'),'0')
 await page.click('#previousUnit')
 assert.equal(await page.inputValue('#fleetChoice'),'13')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
