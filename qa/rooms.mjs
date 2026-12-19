import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1366,height:800}})
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,950))}})
try{
 await page.goto(pathToFileURL(resolve('index.html')).href+'#masjid')
 await page.waitForSelector('#load',{state:'detached'})
 const snap=async name=>{await page.screenshot({path:'qa/'+name+'.jpg',quality:92});console.log(name)}
 for(const [id,name] of [[0,'masjid'],[3,'makam'],[4,'sendang']]){
 if(id){await page.click('#jump');await page.locator('#destList button').nth(id-1).click();await page.waitForSelector('#enter')}
 await page.click('#area')
 await page.waitForTimeout(2100);await snap('kawasan-'+name)
 await page.click('#area')
 await page.waitForTimeout(2100);await snap('depan-'+name)
 await page.click('#enter')
 await page.waitForSelector('#angles button')
 for(let i=0;i<3;i++){
 if(i)await page.locator('#angles button').nth(i).click()
 await page.waitForTimeout(250);await snap('dalam-'+name+i)
 }
 await page.setViewportSize({width:390,height:844})
 await page.locator('#angles button').first().click()
 await page.waitForTimeout(250);await snap('ponsel-'+name+'-dalam')
 await page.keyboard.down('w');await page.waitForTimeout(240);await page.keyboard.up('w')
 await page.mouse.move(160,330);await page.mouse.down();await page.mouse.move(279,400);await page.mouse.up()
 if(id===3)await page.keyboard.press('Escape')
 else await page.click('#leave')
 await page.waitForSelector('#enter')
 await snap('luar-'+name)
 await page.setViewportSize({width:1366,height:800})
 }
 if(errors.length)throw errors[0]
}finally{await browser.close()}
