import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
const html=readFileSync('World.html','utf8')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:760},reducedMotion:'reduce'})
 page.on('pageerror',e=>console.error(e.stack?.slice(0,420)))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250))})
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#supra')
 await page.waitForSelector('#garage[open]')
 await page.waitForTimeout(2100)
 for(const kind of ['pcx','cub','drag','cafe','vario','lx','rz','kuhl','a90']){
  await page.selectOption('#localChoice',kind,{timeout:4000})
  await page.waitForTimeout(160)
  await page.screenshot({path:'qa/'+kind+'.jpg',quality:91})
 }
 await page.setViewportSize({width:390,height:844})
 for(const [i,angle] of ['Perspektif','Samping','Depan','Belakang','Atas'].entries()){
  await page.getByRole('button',{name:angle,exact:true}).click()
  await page.waitForTimeout(300)
  await page.screenshot({path:'qa/armada-phone-'+i+'.jpg'})
 }
 await page.click('#takeRide')
 await page.waitForFunction(()=>document.body.dataset.ride==='drive',null,{timeout:18000})
 console.log('Supra',await page.textContent('#rideStatus'))
}finally{await browser.close()}
