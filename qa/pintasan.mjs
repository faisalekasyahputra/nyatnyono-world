import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:760}})
page.setDefaultTimeout(11000)
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
const go=async name=>{
 await page.goto(pathToFileURL(resolve(name+'.html')).href)
 await page.waitForSelector('#load,#loading',{state:'detached',timeout:35000})
}
const snap=async name=>{await page.screenshot({path:'qa/menu-'+name+'.jpg',quality:93});console.log(name)}
const click=id=>page.click('#'+id)
const phone=()=>page.setViewportSize({width:390,height:844})
const wide=()=>page.setViewportSize({width:1280,height:760})
const choose=name=>page.locator('#destList button').filter({hasText:name}).first().click()
const tab=async(i,count)=>{
 await page.locator('#kinds button').nth(i).click()
 assert.equal(await page.locator('#destList button').count(),count)
}
try{
 await go('index')
 await snap('welcome')
 await phone();await snap('mobile')
 await click('choose')
 await tab(1,13);await snap('dusun')
 await tab(2,4)
 await tab(0,14);await wide();await snap('situs')
 await page.keyboard.press('Escape')
 assert.ok(await page.isVisible('#welcome'))
 await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter')
 await page.waitForSelector('#walking')
 await snap('jalan')
 await click('walkJump');await tab(1,13);await choose('Ngaglik')
 await page.waitForTimeout(3000);await snap('map')
 await page.keyboard.press('m');await tab(0,14);await choose('Makam Syekh')
 await page.waitForTimeout(3350);await page.waitForSelector('#enter')
 await snap('makam')
 await click('enter');await snap('inside');await click('leave')
 await phone();await snap('mobile-map')
 await click('explore');await snap('explore');await click('portal')
 await page.waitForSelector('#walkGate')
 await click('options');await click('time');await snap('settings')
 await page.locator('#menu button').nth(1).click()
 await click('backMenu');await snap('mobile-gate')
 await page.reload();await page.waitForSelector('#load',{state:'detached',timeout:35000})
 assert.equal(await page.isVisible('#welcome'),false)
 await wide()
 await go('World')
 if(!await page.isVisible('#welcome')){await click('explore');await page.getByText('Layar pembuka').click()}
 await snap('world')
 await click('begin');await snap('avatar')
 await click('jump');await tab(1,13);await choose('Sendang Rejo');await page.waitForTimeout(600)
 await snap('sendang-rejo')
 await phone();await click('jump');await tab(0,16);await choose('Balai Desa');await page.waitForTimeout(650)
 await snap('mobile-world')
 await click('options');await click('wardrobe');await page.locator('#panel .choice').nth(0).click()
 await click('explore');await click('toko');await snap('toko')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
