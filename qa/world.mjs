import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const folder=mkdtempSync(join(tmpdir(),'nw-qa-'))
const env={...process.env,NYATNYONO_DB:join(folder,'test.sqlite'),NYATNYONO_PORT:'4386'}
const start=async()=>{
 const p=spawn(process.execPath,['server.mjs'],{env,windowsHide:true,stdio:['ignore','pipe','inherit']})
 await once(p.stdout,'data');return p
}
let server=await start()
const url='http://127.0.0.1:4386/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1260,height:740}})
const errors=[]
page.on('pageerror',e=>{console.log(e);errors.push(e)})
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,210))})
const ready=async()=>{await page.waitForSelector('#loading',{state:'detached',timeout:18000});await page.waitForTimeout(620)}
const snap=async name=>{await page.screenshot({path:'qa/world-'+name+'.jpg',quality:90});console.log(name)}
async function fill(){
 await page.fill('[name=lat]','-7.1508005');await page.fill('[name=lon]','110.3859624')
 await page.fill('[name=alamat]','Jalan Contoh Pengujian 71')
 await page.fill('[name=dusun]','Uji coba');await page.fill('[name=rt]','03');await page.fill('[name=rw]','05')
 await page.selectOption('[name=lantai]','2');await page.selectOption('[name=warna]','Biru')
 await page.check('[name=consent]');await page.click('#submit')
 await page.waitForSelector('.card',{timeout:6000})
 assert.match(await page.textContent('.card'),/Menunggu/)
}
try{
 await page.goto(url+'#balai-desa');await ready();await snap('start')
 console.log('ready',await page.evaluate(()=>performance.getEntriesByName('world-ready')[0]?.startTime))
 await page.click('#explore');await page.click('#toko');await page.waitForTimeout(710);await snap('umi')
 for(const [i,title] of [['Teras Toko Umi','teras'],['Samping Toko Umi','samping'],['Kantor Desa / Balai Desa','halaman']]){
 await page.click('#jump');await page.getByRole('button',{name:i,exact:true}).click();await page.waitForTimeout(450);await snap(title)
 }
 await page.keyboard.down('Shift');await page.keyboard.down('w')
 await page.waitForFunction(()=>document.querySelector('#action').textContent==='Daftarkan rumah',null,{timeout:14000})
 await page.keyboard.up('w');await page.keyboard.up('Shift');await snap('desk')
 await page.keyboard.press('e');await snap('form')
 const invalid=await page.request.post(url+'api/houses',{headers:{Origin:url.slice(0,-1)},data:{alamat:'Baris contoh',dusun:'Simulasi',rt:'01',rw:'02',lat:0,lon:0,lantai:1,warna:'Biru',consent:true}})
 assert.equal(invalid.status(),400)
 await fill();await snap('saved')
 await page.click('.card button');await page.waitForTimeout(500);await snap('house')
 console.log('profile',await page.evaluate(()=>window.measure?.()))
 const first=await page.request.get(url+'api/houses').then(x=>x.json())
 assert.equal(first.mine.length,1)
 server.kill();await once(server,'exit');server=await start()
 await page.reload();await ready();await page.click('#options');await page.click('#my');await page.waitForSelector('.card')
 assert.match(await page.textContent('.card'),/Contoh Pengujian/)
 const other=await browser.newContext()
 const info=async()=>other.request.get(url+'api/houses').then(x=>x.json())
 assert.deepEqual(await info(),{mine:[],shared:[]})
 const del=await other.request.delete(url+'api/houses',{headers:{Origin:url.slice(0,-1)},data:{id:first.mine[0].id}})
 assert.equal(del.status(),404)
 execFileSync(process.execPath,['server.mjs','setujui',first.mine[0].id],{env})
 const another=await info()
 assert.equal(another.shared.length,1);assert(!JSON.stringify(another).includes('Contoh'))
 await other.close()
 await page.click('#close');await page.click('#options');await page.click('#my');await page.waitForSelector('.card')
 assert.match(await page.textContent('.card'),/Disetujui/)
 await page.click('.danger');await page.click('.danger');await page.waitForSelector('.card',{state:'detached'})
 await page.click('#close')
 await page.setViewportSize({width:390,height:844})
 await page.goto(pathToFileURL(resolve('World.html')).href+'#balai-desa');await ready();await snap('phone')
 await page.click('#options');await page.click('#wardrobe');await page.locator('#panel .choice').nth(2).click()
 const stick=await page.locator('#stick').boundingBox(),x=stick.x+stick.width/2,y=stick.y+stick.height/2
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+28,y)
 await page.waitForTimeout(850);await page.mouse.up()
 await snap('joystick')
 await page.mouse.move(190,380);await page.mouse.down();await page.mouse.move(309,395);await page.mouse.up();await page.waitForTimeout(350);await snap('turn')
 await page.click('#jump');await page.locator('#destList .choice').nth(1).click();await page.waitForTimeout(500);await snap('mosque')
 await page.click('#options');await page.click('#markHome');await page.waitForTimeout(600)
 assert.equal(await page.locator('#request').count(),0)
 await page.click('#jump');await page.getByRole('button',{name:'Kantor Desa / Balai Desa',exact:true}).click()
 await page.keyboard.down('w')
 try{await page.waitForFunction(()=>document.querySelector('#action').textContent==='Ke loket warga')}
 finally{await page.keyboard.up('w')}
 await page.keyboard.press('e')
 await page.waitForFunction(()=>document.querySelector('#action').textContent==='Daftarkan rumah')
 await page.keyboard.press('e');await page.waitForSelector('#request')
 await snap('phone-form');await fill();await page.reload();await ready();await page.click('#options');await page.click('#my');await page.waitForSelector('.card')
 await snap('phone-mine')
 if(errors.length)throw errors[0];console.log('passed')
}finally{
 await browser.close();server.kill();await once(server,'exit');rmSync(folder,{recursive:true,force:true})
}
