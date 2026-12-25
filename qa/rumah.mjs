import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Exercise the same scene builders as both game modes without changing release files.
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const hook=`
 import * as tapak from './tapak.js'
 import {elevation as heightAt} from './geo.js'
 window.plan=tapak;window.heightAt=heightAt
`
async function check(world){
 const page=await browser.newPage({viewport:{width:1180,height:700}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const src=world?'world':'explorer'
 const result=await build({entryPoints:['src/'+src+'.js'],bundle:true,write:false,minify:true,define:{QA:'true'},loader:{'.jpg':'dataurl','.bin':'binary','.glb':'binary'},plugins:[{name:'housing',setup(api){
  api.onLoad({filter:/[\\/](world|explorer)\.js$/},({path})=>({contents:hook+readFileSync(path,'utf8')+(world?`
   window.viewLot=i=>{
    for(const {q,w,id,floor,bottom} of housing.sites.filter(s=>(s.style?s.style+6:s.kind)===i&&s.w>6&&s.w<11&&s.d<14&&s.rise<.6)){
     const [[a,b],[c,d]]=q,u=(b-d)/w,v=(c-a)/w,D=i===8?13:10
     const x=(a+c)/2+u*D+v*3,z=(b+d)/2+v*D-u*3
     if(hit(x,z)||Array.from({length:D-1},(_,j)=>1+j).some(j=>[-2,0,2].some(k=>hit(x-u*j+v*k,z-v*j-u*k))))continue
     const yaw=Math.atan2(u*D+v*3,v*D-u*3)
     warp({x,z},yaw);streetCam(true);pitch=i===8?-.19:-.09
     return id
    }
   }`:'')}))
 }}]})
 const html=readFileSync(world?'World.html':'index.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#balai-desa')
 await page.waitForFunction(()=>window.housing&&!document.querySelector('#loading,#load'),null,{timeout:60000})
 const report=await page.evaluate(()=>{
  const {sites,terrain}=housing,types=Array(12).fill(0)
  // 1. Ground under and around every house, on the same heights as the feet.
  let clear=Infinity,depth=Infinity,points=0
  const walls=[]
  for(const s of sites){
   types[s.style?s.style+6:s.kind]++
   const [a,b,,d]=s.q,at=(u,v)=>[a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v]
   let low=Infinity
   for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){
    const y=heightAt(...at(i/10,j/10))
    clear=Math.min(clear,s.floor-y);depth=Math.min(depth,y-s.bottom);points++
    if(i%10===0||j%10===0)low=Math.min(low,y)
   }
   walls.push(s.floor-low)
  }
  walls.sort((a,b)=>a-b)
  // 2. The drawn triangles next to the camera are the same surface.
  let drift=0,compared=0
  terrain.root.traverse(m=>{
   if(!m.isMesh||!m.visible||m.geometry.index.count!==(30*30*2+30*4*2)*3)return
   const p=m.geometry.attributes.position.array,I=m.geometry.index.array
   if(Math.abs(p[3]-p[0])>2.01)return
   for(let i=0;i<30*30*6;i+=51){
    const [A,B,C]=[0,1,2].map(k=>I[i-i%3+k]*3),x=(p[A]+p[B]+p[C])/3,z=(p[A+2]+p[B+2]+p[C+2])/3
    drift=Math.max(drift,Math.abs((p[A+1]+p[B+1]+p[C+1])/3-heightAt(x,z)));compared++
   }
  })
  // 3. Spacing between houses and to the streets.
  let tight=0,onRoad=0
  for(const r of plan.lots){
   if(plan.lotIndex.near(r,1).some(o=>plan.clearance(r,o).gap<.35))tight++
   if(r.q.some(([x,z])=>{const g=plan.nearestRoad(x,z,4);return g&&g.gap<.45}))onRoad++
  }
  const reserved=sites.filter(s=>plan.reserved.has(s.id)).length
  return {rumah:sites.length,tapak:new Set(sites.map(s=>s.id)).size,unik:new Set(sites.map(s=>s.id+'/'+s.part)).size,reserved,types,points,clear,depth,
   dinding:[.5,.9,.99].map(q=>+walls[Math.floor(q*(walls.length-1))].toFixed(2)),drift,compared,tight,onRoad}
 })
 console.log(src,report)
 assert.equal(report.unik,report.rumah);assert.equal(report.reserved,0)
 assert(report.rumah>4300&&report.tapak>3600)
 // The long shed (style 5) only stands where a landmark asks for it.
 assert(report.types.slice(0,11).every(n=>n>40)&&report.types[11]>0)
 assert(report.clear>.1,'Tanah menembus lantai');assert(report.depth>.2,'Pondasi menggantung')
 assert(report.dinding[1]<2,'Terlalu banyak dinding pondasi tinggi')
 assert.equal(report.tight,0);assert.equal(report.onRoad,0)
 if(world)assert(report.compared>200&&report.drift<.002,'Medan yang digambar berbeda dari pijakan')
 if(world&&process.argv.includes('--views'))for(let i=0;i<10;i++){
  const id=await page.evaluate(i=>viewLot(i),i)
  assert(id);console.log('View',i,id)
  await page.waitForTimeout(700)
  await page.screenshot({path:'qa/rumah-'+i+'.jpg',quality:92})
 }
 assert.deepEqual(errors,[])
 await page.close()
}
try{await Promise.all([check(false),check(true)])}finally{await browser.close()}
