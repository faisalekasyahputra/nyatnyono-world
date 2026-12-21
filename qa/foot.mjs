import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1366,height:800}})
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,480))}})
try{
 await page.goto(pathToFileURL(resolve('index.html')).href+'#masjid')
 await page.waitForSelector('#load',{state:'detached'})
 const snap=async name=>{await page.screenshot({path:'qa/'+name+'.jpg',quality:88});console.log(name)}
 for(const id of ['iso','portal']){
 await page.click('#explore');await page.click('#'+id)
 await page.waitForTimeout(2900);await snap(id)
 }
 await page.click('#explore');await page.click('#walk')
 const seek=async s=>{
 await page.locator('#distance').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},s)
 await page.waitForTimeout(260)
 }
 for(const s of [0,23,54,73,104,119,128,146,165.65,195,265,331,373,402,451,478,537,568,613,650,669,674]){
 await seek(s);await snap('jalan-'+Math.round(s))
 }
 for(let i=0;i<3;i++){
 await page.locator('#stations button').nth(i+1).click()
 await page.click('#goInside')
 await page.waitForSelector('#inside')
 await page.click('#leave')
 assert(await page.isVisible('#walking'))
 }
 await page.setViewportSize({width:390,height:844})
 await seek(161)
 await page.click('#speed');await page.click('#autoWalk')
 // The automatic walk pauses by itself at the grave.
 await page.waitForFunction(()=>document.querySelector('#autoWalk').getAttribute('aria-pressed')==='false')
 assert.equal(await page.textContent('#roadname'),'Makam Syekh Hasan Munadi')
 await snap('jalan-ponsel')
 await page.click('#autoWalk');await page.waitForTimeout(1400);await page.click('#autoWalk')
 assert(+await page.inputValue('#distance')>166)
 await page.keyboard.down('s');await page.waitForTimeout(400);await page.keyboard.up('s')
 await page.click('#endWalk')
 await page.waitForTimeout(2100);await snap('awal-ponsel')
 await page.click('#explore');await page.click('#iso');await page.waitForTimeout(2500);await snap('iso-ponsel')
 if(errors.length)throw errors[0]
}finally{await browser.close()}
