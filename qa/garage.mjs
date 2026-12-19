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
 for(const [name,hash] of [['index','motor'],['World','vespa'],['World','l300']]){
 await page.goto(pathToFileURL(resolve(name+'.html')).href+'#'+hash)
 await page.waitForSelector('#garage[open]')
 await page.waitForSelector('#load,#loading',{state:'detached'})
 await snap('garasi-'+hash)
 await page.click('#garageClose')
 await page.click('#explore')
 await page.click('#viewCars')
 await page.setViewportSize({width:390,height:844})
 await snap('garasi-ponsel-'+name)
 await page.click('#vespaView');assert.equal(await page.textContent('#modelName'),'Scooter Vespa');await snap('vespa-ponsel')
 await page.click('#vanView');await snap('mobil-ponsel')
 await page.keyboard.press('Escape')
 assert(!await page.isVisible('#garage'))
 await page.setViewportSize({width:1250,height:820})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
