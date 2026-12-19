import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--allow-file-access-from-files']})
const page=await b.newPage({viewport:{width:1366,height:800}})
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,500))}})
try{
await page.goto(pathToFileURL(resolve('index.html')).href+'#masjid')
await page.waitForSelector('#load',{state:'detached',timeout:25000})
const snap=async name=>page.screenshot({path:'qa/'+name+'.jpg',quality:90,timeout:30000})
console.log('ready',await page.evaluate(()=>performance.getEntriesByName('nyatnyono-ready')[0]?.startTime))
await snap('masjid-baru')
if(!process.argv.includes('--quick')){
for(const [i,name] of ['jalan','gapura','makam','sendang-baru','peta','masjid-baru'].entries()){
 if(i===4){await page.click('#explore');await page.click('#overview')}
 else{await page.click('#jump');await page.locator('#destList button').nth([4,5,2,3,0,1][i]).click()}
 await page.waitForTimeout(2100);await snap(name)
}
await page.click('#options');await page.locator('#flat').click();await page.waitForTimeout(2050);await snap('atas')
await page.click('#options');await page.locator('#flat').click();await page.waitForTimeout(2000)
await page.click('#options');await page.locator('#time').click();await page.getByText('Sore',{exact:true}).click();await page.click('#backMenu');await page.waitForTimeout(350);await snap('sore')
await page.click('#options');await page.locator('#time').click();await page.getByText('Malam',{exact:true}).click();await page.click('#backMenu');await page.waitForTimeout(350);await snap('malam')
await page.click('#options');await page.locator('#time').click();await page.getByText('Pagi',{exact:true}).click();await page.click('#backMenu')
await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await snap('mobile')
await page.click('#jump');await page.locator('#destList button').nth(1).click();await page.waitForTimeout(2100);await snap('ponsel-masjid')
await page.click('#options');await page.click('#help');await page.fill('#query','-7.148906, 110.385812')
await page.click('#lookup button[type=submit]');await page.waitForTimeout(2500)
console.log('Result',await page.textContent('#coords'))
if(!await page.locator('.custom').isVisible()||await page.textContent('#coords')!=='-7.148906, 110.385812')throw Error('Coordinate check failed')
await snap('cari')
for(const id of ['plus','minus','sound','sound','tour','tour','reset']){
 await page.click(id==='tour'?'#explore':'#options')
 await page.locator('#'+id).click()
 if(id==='sound')await page.click('#backMenu')
}
}
console.log(await page.evaluate(()=>window.measure?.()??"Render normal"))
if(!process.argv.includes('--quick')){
 await page.click('#explore');await page.click('#art');await page.waitForSelector('#load',{state:'detached'})
 await page.setViewportSize({width:1366,height:800});await page.waitForTimeout(700);await snap('ilustrasi')
 await page.click('#jump');await page.locator('#destList button').nth(3).click();await page.waitForTimeout(2200);await snap('sendang')
 await page.click('#options');await page.locator('#time').click();await page.getByText('Malam',{exact:true}).click();await page.click('#backMenu');await page.waitForTimeout(500);await snap('malam-desa')
}
if(errors.length)throw errors[0]
}finally{await b.close()}
