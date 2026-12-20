import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
const site=process.argv[2]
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
 for(const path of ['/#terminal','/peta#masjid','/isometrik','/ilustrasi']){
  await page.goto(origin+path,{timeout:65000})
  await page.waitForSelector('canvas',{state:'attached',timeout:30000})
  await page.waitForFunction(()=>!document.querySelector('#loading,#load')||!document.querySelector('#loading,#load').offsetHeight,null,{timeout:40000})
  await page.waitForTimeout(1000)
  console.log(path,await page.title(),models.size)
  await page.screenshot({path:'qa/pages-'+(path.slice(1).split('#')[0]||'world')+'.jpg'})
 }
 assert.deepEqual(errors,[])
 assert(models.size>=3,'Expected all three vehicle assets')
}finally{await browser.close();server.close()}
