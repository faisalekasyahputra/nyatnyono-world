import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
// Regenerate src/doors.json: the front step of every house from which a
// resident can walk straight to the street. Run after changing the site plan,
// the planting or a collider. --check only reports.
const code=`
 window.doors=()=>{
  // Residents walk straight out, so skip doors above a tall flight of steps.
  const rise=new Map(window.housing.sites.map(s=>[s.id+'/'+s.part,s.rise]))
  const best=new Map()
  let blockedWalks=0
  for(const r of lots){
   const {x,z}=r.step
   if(!onLand(x,z)||hit(x,z)||(rise.get(r.id+'/'+r.part)??9)>.85)continue
   const road=footAccess({x,z}),dist=Math.hypot(road.x-x,road.z-z)
   if(dist<.6||dist>28)continue
   let ok=true
   // A hand's width to spare on both sides, so nobody brushes a corner.
   const u=(road.x-x)/dist,v=(road.z-z)/dist
   for(let k=0;k<=dist&&ok;k+=.1)for(const s of [0,-.12,.12])if(hit(x+u*k-v*s,z+v*k+u*s)){ok=false;break}
   if(!ok){blockedWalks++;continue}
   const old=best.get(r.id)
   if(!old||dist<old.dist)best.set(r.id,{id:r.id,x:+x.toFixed(3),z:+z.toFixed(3),dist})
  }
  return {homes:[...best.values()],blockedWalks}
 }
`
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{name:'doors',setup(api){
 api.onLoad({filter:/world\.js$/},({path})=>{
  if(path.endsWith('daily-world.js'))return
  return {contents:"import {footAccess} from './navigator.js';import {lots} from './tapak.js';"+readFileSync(path,'utf8').replace(' window.measure=',code+' window.measure=')}
 })
}}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#terminal')
 await page.waitForFunction(()=>window.doors)
 const {homes,blockedWalks}=await page.evaluate(()=>doors())
 const near=homes.filter(p=>Math.hypot(p.x-110,p.z+135)<600).length
 console.log('Rumah dengan jalan masuk bebas',homes.length,'· dalam 600 m dari pusat',near,'· jalur terhalang',blockedWalks)
 // routine.js draws 580 homes and 125 workplaces from the centre outwards.
 if(homes.length<720)throw Error('Terlalu sedikit rumah yang dapat dicapai')
 if(!process.argv.includes('--check'))writeFileSync('src/doors.json',JSON.stringify(homes.map(({id,x,z})=>[id,x,z])))
}finally{await browser.close()}
