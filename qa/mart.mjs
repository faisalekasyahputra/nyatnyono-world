import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1120,height:720}})
 page.on('pageerror',e=>console.error(e))
 const snap=name=>page.screenshot({path:'qa/mart-'+name+'.jpg',quality:91})
 await page.goto('http://127.0.0.1:4318/World.html#sm-mart')
 await page.waitForSelector('#loading',{state:'detached'})
 await snap('front')
 await page.keyboard.down('w')
 try{await page.waitForFunction(()=>document.querySelector('#action').textContent.includes('Belanja'),null,{timeout:15500})}
 finally{await page.keyboard.up('w');await snap('inside');console.log(await page.evaluate(()=>window.worldRide))}
 await page.keyboard.press('e')
 await page.getByRole('button',{name:'+ Air mineral'}).click()
 await page.getByRole('button',{name:'+ Roti cokelat'}).click()
 await snap('cart')
 await page.locator('#content .primary').click()
 const shop=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('nw-belanja-1')))
 assert.equal((await shop()).money,91000)
 await page.reload()
 await page.waitForSelector('#loading',{state:'detached'})
 assert.deepEqual((await shop()).items,[1,0,1,0,0,0])
 await page.click('#options');await page.click('#bag')
 await page.getByRole('button',{name:'Minum Air mineral'}).click()
 assert.deepEqual((await shop()).items,[0,0,1,0,0,0])
 console.log('SM Mart OK')
}finally{await browser.close()}
