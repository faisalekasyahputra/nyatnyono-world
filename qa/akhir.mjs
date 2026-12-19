import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1140,height:710}})
page.setDefaultTimeout(20000)
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',msg=>{if(msg.type()==='error'){console.log(msg.text().slice(0,250));errors.push(msg.text())}})
const snap=async name=>{await page.waitForTimeout(900);await page.screenshot({path:'qa/'+name+'.jpg',quality:93});console.log(name)}
try{
 for(const name of ['index','World']){
 await page.goto(pathToFileURL(resolve(name+'.html')).href+'#terminal')
 await page.waitForSelector('#load,#loading',{state:'detached',timeout:35000})
 await snap(name+'-terminal')
 if(name==='World')continue
 await page.click('#explore')
 await page.click('#allLegs')
 await snap('rute-baru')
 await page.locator('#legs summary').last().click()
 await page.locator('#legs details').last().locator('button').first().click()
 await snap('ruas-5')
 await page.click('#stations button:last-child')
 await snap('terminal-pov')
 await page.click('#endWalk')
 await page.waitForTimeout(600)
 await page.click('#jump')
 await page.getByRole('button',{name:'Makam Syekh Hasan Munadi'}).click()
 await page.waitForSelector('#enter')
 await page.waitForTimeout(1300)
 await snap('makam-fix')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
