import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const logo=readFileSync('src/nyatnyono-berseri.png').toString('base64')
const favicon=readFileSync('favicon.svg').toString('base64')
assert(!readFileSync('favicon.svg','utf8').includes('<text'))
const page=await browser.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(e))
try{
 for(const name of ['index','World','Isometrik','Ilustrasi']){
 const html=readFileSync(name+'.html','utf8')
 assert(html.includes('src="data:image/png;base64,'+logo+'"'))
 assert(html.includes('href="data:image/svg+xml;base64,'+favicon+'"'))
 if(name==='Isometrik')continue
 await page.goto(pathToFileURL(resolve(name+'.html')).href+'#uji')
 await page.waitForSelector('#load,#loading',{state:'detached',timeout:30000})
 await page.evaluate(async()=>{
 const icon=new Image()
 icon.src=document.querySelector('link[rel=icon]').href
 await icon.decode()
 await document.querySelector('header img').decode()
 })
 for(const width of [1280,760,390,320]){
 await page.setViewportSize({width,height:800})
 const overlap=await page.evaluate(()=>{
 const img=document.querySelector('header img').getBoundingClientRect()
 const buttons=[...document.querySelectorAll('header button,header a,#guide a,#guide button,#modes button,#dock button')]
 return buttons.filter(b=>{
 const p=b.getBoundingClientRect()
 return p.width>0&&img.right>p.left&&img.left<p.right&&img.bottom>p.top&&img.top<p.bottom
 }).map(el=>el.id)
 })
 assert.deepEqual(overlap,[],name+' '+width+' logo overlaps '+overlap)
 if(width===1280||width===390)await page.screenshot({path:'qa/logo-'+name+'-'+width+'.jpg',quality:94,clip:{x:0,y:0,width:Math.min(width,650),height:208}})
 }
 console.log(name,'ok')
 }
 await page.goto(pathToFileURL(resolve('index.html')).href+'#dari-toko-umi')
 await page.waitForSelector('#load',{state:'detached'})
 assert.match(await page.textContent('#roadname'),/Lurus/)
 assert.match(await page.textContent('#legTitle'),/02.*Kantor Desa.*Makam/)
 assert.match(await page.textContent('#travelled'),/17 \/ 418 m/)
 assert.deepEqual(errors,[])
 console.log('direct approach ok')
}finally{await browser.close()}
