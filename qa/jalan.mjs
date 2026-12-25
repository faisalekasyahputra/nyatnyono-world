// The main road as drawn: every stretch has its recorded width, the surface has
// no jump in height, and nothing solid stands on the asphalt.
// src/lebar.js holds the record, src/map.json the widths tagged in OpenStreetMap.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const patch=(name,change)=>({name,setup(api){api.onLoad({filter:new RegExp('[\\\\/]src[\\\\/]'+name+'\\.js$')},({path})=>({contents:change(readFileSync(path,'utf8'))}))}})
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[
 // The sheet on which the streets near the player are painted, 6 pixels a metre.
 patch('geo',s=>s+'\nwindow.roadSheet=fine\n'),
 patch('world',s=>`import * as record from './lebar.js'
 import {strips as every} from './roadside.js'
 import {updateStreets as repaint} from './geo.js'
 `+s+`
 window.road={record,every,repaint,elevation,hit}`)
]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:640,height:480},reducedMotion:'reduce'}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('http://localhost/jalan',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/jalan#terminal')
 await page.waitForFunction(()=>window.road&&!document.getElementById('loading'),null,{timeout:90000})
 const found=await page.evaluate(()=>{
  const {record,every,repaint,elevation,hit}=window.road,{centre,curve,widthAt,stretches,taper,pavement}=record
  const from=Math.ceil(record.outset)+8,to=2860,side=s=>{const a=centre(s-1),b=centre(s+1),l=Math.hypot(b.x-a.x,b.z-a.z);return [-(b.z-a.z)/l,(b.x-a.x)/l]}
  // Another street that touches the road here would widen the painted asphalt.
  const alone=(x,z)=>every.every(q=>{
   if(q.main)return true
   const t=Math.min(q.length,Math.max(0,(x-q.x)*q.dx+(z-q.z)*q.dz))
   return Math.hypot(x-q.x-t*q.dx,z-q.z-t*q.dz)>q.half+6
  })
  // Paved yards that join the road without a kerb: the minimarket and the office.
  const yards=[[1098,1120],[2646,2664]],drawn=[]
  let sheet,at
  for(let s=from;s<to;s+=3){
   const c=centre(s),soft=curve(s),[nx,nz]=side(s)
   // Bends are wider on the inside. Tapers and the gate forecourt are no single width.
   if(Math.hypot(soft.x-c.x,soft.z-c.z)>.05||stretches.some(p=>Math.abs(p.from-s)<taper+2)||yards.some(([a,b])=>s>a&&s<b)||!alone(c.x,c.z))continue
   if(!at||Math.hypot(c.x-at.x,c.z-at.z)>90){
    at=c;repaint(c.x,c.z,0)
    sheet=window.roadSheet.image.getContext('2d').getImageData(0,0,1536,1536)
   }
   let w=0
   for(let o=-7;o<=7;o+=.05){
    const i=(Math.floor((c.z+nz*o-at.z+128)*6)*1536+Math.floor((c.x+nx*o-at.x+128)*6))*4
    // The verge is warm, asphalt and paint are neutral grey.
    if(sheet.data[i+3]>200&&sheet.data[i]-sheet.data[i+2]<18)w+=.05
   }
   drawn.push([s,w])
  }
  const level=[],solid=[]
  for(let s=from;s<to+40;s+=1){
   const c=centre(s),[nx,nz]=side(s),w=widthAt(s)/2
   level.push([s,elevation(c.x,c.z),elevation(c.x-nx*w,c.z-nz*w),elevation(c.x+nx*w,c.z+nz*w),w])
  }
  for(let s=pavement.from;s<to;s+=.5){
   const c=centre(s),[nx,nz]=side(s),w=widthAt(s)/2-.35
   for(let k=-3;k<=3;k++)if(hit(c.x+nx*w*k/3,c.z+nz*w*k/3))solid.push([s,+(w*k/3).toFixed(2)])
  }
  return {drawn,level,solid,stretches:stretches.map(({from,to,width,basis,way})=>({from,to,width,basis,way}))}
 })
 assert.deepEqual(errors,[])

 // 1. The record itself: no gaps, a source for each stretch, and OSM as tagged.
 const tags=new Map(JSON.parse(readFileSync('src/map.json','utf8')).ways.map(([id,,,t])=>[id,t]))
 for(const [i,p] of found.stretches.entries()){
  assert(['OSM','foto','perkiraan'].includes(p.basis),'Tanpa sumber: '+p.from)
  if(i)assert.equal(p.from,found.stretches[i-1].to)
  if(p.basis==='OSM')assert.equal(tags.get(p.way).width,p.width,'Bukan lebar OSM di '+Math.round(p.from))
 }
 // 2. The asphalt on the screen against that record.
 const table=found.stretches.filter(p=>p.to>found.drawn[0][0]&&p.from<2860).map(p=>{
  const w=found.drawn.filter(([s])=>s>p.from&&s<p.to).map(d=>d[1]).sort((a,b)=>a-b)
  return {dari:Math.round(p.from),sampai:Math.round(p.to),dasar:p.basis,tercatat:p.width,tergambar:w.length?+w[w.length>>1].toFixed(2):null,terkecil:+(w[0]??0).toFixed(2),terbesar:+(w.at(-1)??0).toFixed(2),contoh:w.length}
 })
 console.table(table)
 for(const p of table){
  assert(p.contoh>=4,'Terlalu sedikit contoh mulai '+p.dari)
  assert(Math.abs(p.tergambar-p.tercatat)<=.25&&p.terkecil>=p.tercatat-.4&&p.terbesar<=p.tercatat+.7,'Lebar jalan tidak sesuai catatan mulai '+p.dari)
 }
 // 3. The surface. The lane at the mosque climbs more than the survey allows for.
 let jump=[0,0],steep=[0,0],tilt=[0,0]
 for(let i=2;i<found.level.length;i++){
  const [s,y,l,r,w]=found.level[i],bend=Math.abs(y-2*found.level[i-1][1]+found.level[i-2][1]),slope=Math.abs(y-found.level[i-1][1]),cross=Math.abs(l-r)/w/2
  if(bend>jump[0]&&s<2860)jump=[bend,s]
  if(slope>steep[0]&&s<2860)steep=[slope,s]
  if(cross>tilt[0]&&s<2860)tilt=[cross,s]
  assert(bend<=(s<2860?.08:.2),'Permukaan jalan melompat di '+s+' m: '+bend.toFixed(3))
 }
 console.log('Perubahan tanjakan terbesar per meter',(jump[0]*100).toFixed(1)+' % di '+jump[1],'· tanjakan',(steep[0]*100).toFixed(1)+' % di '+steep[1],'· miring',(tilt[0]*100).toFixed(1)+' % di '+tilt[1])
 assert(steep[0]<=.3&&tilt[0]<=.05)
 // 4. Houses, walls, posts and trees keep off the asphalt.
 console.log('Titik terhalang di badan jalan',JSON.stringify(found.solid.slice(0,12)),found.solid.length)
 assert.equal(found.solid.length,0)
}finally{await browser.close()}
