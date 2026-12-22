// Retake the pictures shown in README.md from the built pages.
//   npm run build && node qa/galeri.mjs            every picture
//   node qa/galeri.mjs motor malam                 only the named ones
// The bedroom and the spring are interiors which the village plan does not touch.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const only=process.argv.slice(2)
const file=name=>pathToFileURL(resolve(name+'.html')).href
// A saved game puts the player anywhere, at any hour, on foot or on a motorcycle.
const save=(x,z,yaw,minutes,more={})=>({v:1,position:{x,z},yaw,day:2,minutes,stage:'selesai',owed:0,meters:0,indoors:false,asleep:false,room:null,parking:[],passenger:false,vehicle:null,goal:null,...more})
const wait=ms=>page=>page.waitForTimeout(ms)
const shots={
 gapura:{size:[1280,760],url:file('World')+'#selamat-datang',run:wait(2500)},
 warga:{size:[920,660],url:file('World')+'#balai-desa',async run(page){
  await page.click('#options');await page.click('#directory');await page.fill('.life input','Kasir')
  await page.click('.lifeList summary');await page.locator('.dayEntry').first().click()
  for(let i=0;i<3;i++){await page.waitForTimeout(450);await page.locator('#dayPreview button').first().click()}
  await page.waitForSelector('#greetNpc',{state:'visible'});await page.keyboard.press('g')
  await page.waitForFunction(()=>/Laras/.test(document.getElementById('rideNote').textContent)&&!document.getElementById('rideNote').hidden);await page.waitForTimeout(700)
 }},
 motor:{size:[1120,700],url:file('World'),save:save(185.4,-133.6,1.74,600,{vehicle:'beat'}),run:wait(3200)},
 rute:{size:[1260,740],url:file('World')+'#balai-desa',async run(page){
  await page.keyboard.press('m');await page.waitForTimeout(500)
  await page.locator('#worldMap input[type=search], #mapPanel input, dialog[open] input').first().fill('makam syekh');await page.waitForTimeout(500)
  await page.locator('dialog[open] button',{hasText:'Makam Syekh Hasan Munadi'}).first().click();await page.waitForTimeout(1200)
 }},
 terminal:{size:[1140,710],url:file('index')+'#rute',async run(page){
  await page.click('#hideTurns')
  await page.locator('#stations button',{hasText:'Terminal'}).click();await page.waitForTimeout(3500)
 }},
 masjid:{size:[1366,800],url:file('index')+'#masjid',async run(page){
  await page.waitForTimeout(1500);await page.locator('button:visible',{hasText:/^Kawasan$/}).first().click();await page.waitForTimeout(5000)
 }},
 'warung-umi':{size:[1180,700],url:file('World')+'#warung-terminal',run:wait(3500)},
 dusun:{size:[1120,700],url:file('World'),save:save(-136.2,72.9,-.91,585),run:wait(4500)},
 malam:{size:[1120,700],url:file('World'),save:save(1541,-1755,-.9,1145),run:wait(4500)}
}
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
try{
 for(const [name,{size:[width,height],url,save,run}] of Object.entries(shots)){
  if(only.length&&!only.includes(name))continue
  const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>{throw e})
  if(save)await page.addInitScript(s=>localStorage.setItem('nyatnyono-perjalanan-v1',JSON.stringify(s)),save)
  await page.goto(url)
  await page.waitForSelector('#loading, #load',{state:'detached'})
  await run(page)
  await page.screenshot({path:'docs/gameplay/'+name+'.jpg',quality:86})
  console.log(name);await context.close()
 }
}finally{await browser.close()}
