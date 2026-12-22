import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
const site=process.argv[2]
// Test the current sources, never a stale dist/.
if(!site)await import('../build-pages.mjs')
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const file=path==='/'?'index.html':path.slice(1)+(extname(path)?'':'.html')
 try{
  const data=readFileSync('dist/'+file)
  res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.glb':'model/gltf-binary'})[extname(file)]||'application/octet-stream')
  res.end(data)
 }catch{res.writeHead(404);res.end()}
})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 if(!site)await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const origin=site||'http://127.0.0.1:'+server.address().port
 const page=await browser.newPage({viewport:{width:1100,height:720}})
 const errors=[],models=new Set()
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('response',r=>{
  if(r.status()>=400)errors.push(r.status()+' '+r.url())
  if(r.url().endsWith('.glb')&&r.ok())models.add(r.url())
 })
 // Android needs minutes for a 2D shape with a million points, where a computer does not
 // even notice. Count what the pages pile up in one shape.
 await page.addInitScript(()=>{
  window.longest=0
  const weight={moveTo:1,lineTo:1,rect:5,quadraticCurveTo:2,bezierCurveTo:3,arc:9,ellipse:9}
  for(const {prototype:P} of [CanvasRenderingContext2D,Path2D]){
   const points=new WeakMap(),begin=P.beginPath
   for(const [name,n] of Object.entries(weight)){
    const draw=P[name]
    P[name]=function(...a){const sum=(points.get(this)||0)+n;points.set(this,sum);if(sum>longest)longest=sum;return draw.apply(this,a)}
   }
   if(begin)P.beginPath=function(){points.set(this,0);return begin.call(this)}
  }
 })
 // Walls are black until their pictures arrive, so the game may not open before that.
 // Hold the pictures back until the village is built, then let them through.
 let release
 const held=new Promise(ok=>release=ok)
 await page.route('**/*.jpg',async route=>{await held;await route.continue().catch(()=>{})})
 for(const path of ['/','/#terminal','/peta#masjid','/isometrik','/ilustrasi']){
  await page.goto(origin+path,{timeout:65000,waitUntil:'commit'})
  if(path==='/'){
   await page.waitForFunction(()=>/%$/.test(document.querySelector('#loading')?.textContent),null,{timeout:40000})
   await page.waitForTimeout(2500)
   assert(await page.$('#loading'),'The game opened without its pictures')
   release()
  }
  await page.waitForSelector('canvas',{state:'attached',timeout:30000})
  await page.waitForFunction(()=>!document.querySelector('#loading,#load')||!document.querySelector('#loading,#load').offsetHeight,null,{timeout:40000})
  const [wanted,arrived]=await page.evaluate(()=>[document.querySelectorAll('link[rel=preload][as=image]').length,
   new Set(performance.getEntriesByType('resource').map(r=>r.name).filter(name=>name.endsWith('.jpg'))).size])
  const longest=await page.evaluate(()=>window.longest)
  assert(longest<60000,path+' draws '+longest+' points in one shape')
  assert(path==='/ilustrasi'||wanted>=10,path+' does not ask for its pictures early')
  assert(arrived>=wanted,path+' opened with '+arrived+' of '+wanted+' pictures')
  await page.waitForTimeout(1000)
  console.log(path,await page.title(),models.size,'· longest shape',longest)
  await page.screenshot({path:'qa/pages-'+(path.slice(1).split('#')[0]||'world')+'.jpg'})
 }
 assert.deepEqual(errors,[])
 assert(models.size>=4,'Expected all four vehicle assets')
}finally{await browser.close();server.close()}
