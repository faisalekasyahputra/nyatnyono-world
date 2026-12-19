import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
const code=`
 window.doors=()=>{
 const homes=[]
 for(const [id,p] of data.buildings){
 if(!walls.has(p))continue
 let best
 for(let i=0;i<p.length;i++){
 const [a,b]=p[i],[c,d]=p[(i+1)%p.length],len=Math.hypot(a-c,b-d)
 if(len<3)continue
 const u=(a+c)/2,v=(b+d)/2,road=footAccess({x:u,z:v})
 const dist=Math.hypot(road.x-u,road.z-v)
 if(dist<2||dist>26||best&&best.dist<dist)continue
 const x=u+(road.x-u)*.95/dist,z=v+(road.z-v)*.95/dist
 let ok=true
 for(let k=0;k<dist;k+=.32){
 const t=Math.min(1,k/(dist-.95))
 if(hit(x+(road.x-x)*t,z+(road.z-z)*t)){ok=false;break}
 }
 if(ok)best={id,x:+x.toFixed(3),z:+z.toFixed(3),dist}
 }
 if(best)homes.push(best)
 }
 return homes
 }
`
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{name:'doors',setup(api){
 api.onLoad({filter:/world\.js$/},({path})=>({contents:"import {footAccess} from './navigator.js';const walls=new Set();"+readFileSync(path,'utf8').replace('function polygon(p){','function polygon(p){walls.add(p);').replace(' window.measure=',code+' window.measure=')}))
}}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#terminal')
 await page.waitForFunction(()=>window.doors)
 const result=await page.evaluate(()=>doors())
 console.log(result.length,result.filter(p=>Math.hypot(p.x-110,p.z+135)<600).length)
 if(result.length>450)writeFileSync('src/doors.json',JSON.stringify(result.map(({id,x,z})=>[id,x,z])))
}finally{await browser.close()}
