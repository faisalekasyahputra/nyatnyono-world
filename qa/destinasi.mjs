import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:900,height:630},deviceScaleFactor:.5})
const errors=[]
page.on('pageerror',e=>errors.push(e))
try{
 for(const name of ['index','World']){
 await page.goto(pathToFileURL(resolve(name+'.html')).href+'#uji')
 await page.waitForSelector('#load,#loading',{state:'detached',timeout:35000})
 const images=[]
 for(let i=0;i<13;i++){
 await page.click('#jump')
 const item=page.locator('#destList button').nth(i)
 const title=await item.innerText()
 await item.click()
 await page.waitForTimeout(name==='index'?2400:450)
 console.log(name,title)
 images.push(await page.screenshot({type:'jpeg',quality:85}))
 }
 const sheet=await browser.newPage({viewport:{width:1350,height:1575}})
 await sheet.setContent('<body style="display:flex;flex-wrap:wrap;margin:0">'+images.map(img=>'<img src="data:image/jpeg;base64,'+img.toString('base64')+'">').join(''))
 await sheet.screenshot({path:'qa/sites-'+name+'.jpg',quality:90})
 await sheet.close()
 if(name==='World'){
 for(let i=0;i<13;i++){
 await page.click('#jump')
 await page.locator('#kinds button').nth(1).click()
 const item=page.locator('#destList button').nth(i)
 const title=await item.innerText()
 await item.click()
 await page.waitForFunction(title=>document.getElementById('area').textContent.startsWith(title),title,{timeout:5000})
 console.log(name,title)
 }
 }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
