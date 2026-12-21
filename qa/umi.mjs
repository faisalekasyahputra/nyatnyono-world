import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1260,height:740}})
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
const frames=n=>page.evaluate(n=>new Promise(resolve=>{function f(){if(--n<=0)resolve();else requestAnimationFrame(f)}requestAnimationFrame(f)}),n)
const snap=async name=>{await frames(2);await page.screenshot({path:'qa/umi-'+name+'.jpg',quality:95});console.log(name)}
try{
 await page.goto(pathToFileURL(resolve('World.html')).href+'#toko-umi')
 await page.waitForSelector('#loading',{state:'detached',timeout:20000})
 await page.waitForSelector('#angles')
 console.log('ready',await page.evaluate(()=>performance.getEntriesByName('world-ready')[0]?.startTime))
 if(!process.argv.includes('--pov'))for(const [i,title] of ['simpang','teras','samping','gang'].entries()){
 await page.locator('#angles button').nth(i).click();await snap(title)
 }
 if(!process.argv.includes('--static')){
 await page.click('#explore');await page.click('#toko')
 await page.keyboard.down('w');await frames(12);await snap('walk')
 await page.keyboard.up('w');await frames(22);await snap('stop')
 assert(!await page.isVisible('#angles'))
 await page.click('#explore');await page.click('#toko');await page.keyboard.down('Shift');await page.keyboard.down('w')
 await frames(4);await snap('run')
 await page.keyboard.up('w');await page.keyboard.up('Shift')
 await page.click('#explore');await page.click('#camera');await snap('third')
 await page.setViewportSize({width:390,height:844})
 await page.click('#explore');await page.click('#toko');await snap('phone')
 await page.keyboard.down('w');await frames(6);await snap('mobile');await page.keyboard.up('w')
 console.log('profile',await page.evaluate(()=>window.measure?.()))
 await page.goto(pathToFileURL(resolve('index.html')).href+'#jalan-kaki')
 await page.waitForSelector('#walking');await page.waitForSelector('#load',{state:'detached',timeout:10000})
 await page.setViewportSize({width:1260,height:740})
 await page.keyboard.down('w');await frames(6);await snap('route')
 await page.keyboard.up('w')
 }
 assert.equal(errors.length,0)
}finally{await browser.close()}
