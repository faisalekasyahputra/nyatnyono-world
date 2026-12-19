import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const before=process.argv.includes('--before')
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{
 name:'road-test',setup(api){
  api.onLoad({filter:/scooters\.js$/},({path})=>({contents:`
  import {approachRoute} from './lintasan.js'
  const main=approachRoute(()=>0)
  `+readFileSync(path,'utf8').replace(' const parked=Promise',`
  window.checkRoad=()=>{
   const result=[]
   for(const b of new Map(cars.map(c=>[c.kind,c])).values()){
    const blocked=[]
    for(const side of [-1.53,1.53])for(let s=35;s<2695;s+=.4){
     const p=main.at(s),q=main.at(s+3.6),rear=main.at(s-3.6)
     p.yaw=Math.atan2(q.x-rear.x,q.z-rear.z)
     p.x-=Math.cos(p.yaw)*side;p.z+=Math.sin(p.yaw)*side
     let pt
     if(!fits(b,p,(x,z)=>{
      pt=[+s.toFixed(1),+x.toFixed(2),+z.toFixed(2)]
      return hit(x,z)
     },()=>false))blocked.push(pt)
    }
    result.push([b.kind,blocked])
   }
   return result
  }
  const parked=Promise`).replace(' b.entry=landing;', ' Object.assign(b,main.at(1613,-1.5),{yaw:-1.11});align(b);b.entry=landing;')}))
 }
}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:926,height:969}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,750));errors.push(m.text())}})
 await page.route('http://localhost/bugangan',r=>r.fulfill({contentType:'text/html',body:html}))
 await page.goto('http://localhost/bugangan#naik-l300')
 await page.waitForFunction(()=>document.body.dataset.ride==='drive')
 await page.keyboard.press('m')
 await page.locator('#routeList button').first().click()
 await page.click('#startRoute')
 await page.waitForTimeout(500)
 await page.screenshot({path:'qa/bugangan-'+(before?'before':'after')+'.jpg',quality:90})
 const scan=await page.evaluate(()=>window.checkRoad())
 console.log('Blocked lane samples',JSON.stringify(scan).slice(0,780))
 console.log(await page.textContent('#area'),await page.textContent('#guidance'))
 assert.deepEqual(errors,[])
 if(!before)for(const [,points] of scan)assert.equal(points.length,0)
}finally{await browser.close()}
