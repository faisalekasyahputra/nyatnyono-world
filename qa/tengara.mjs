// Landmarks beside the main road stay where the evidence puts them.
//   node qa/tengara.mjs            compare the game with qa/tengara.json
//   node qa/tengara.mjs --catat    write the record again after a deliberate move
// Fails when a named landmark is missing or more than 3 m from its recorded place,
// or when a timber house comes back to the main road.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const file='qa/tengara.json',limit=3
// Two sites do not fill their outline. Toko Umi really projects into the junction, and
// the mosque is drawn smaller than the map. Their record is the place they have now.
const own=new Set(['Toko Umi','Masjid Subulussalam'])
const hook=`
 import {placed} from './tengara-bentuk.js'
 import {gaya,petak} from './tengara.js'
 import {lots,index,clearance} from './tapak.js'
 import {buildings} from './roadside.js'
 import {approachRoute} from './lintasan.js'
 import {tambahan} from './bukti.js'
`
const run=await build({entryPoints:['src/world.js'],bundle:true,write:false,minify:true,define:{QA:'true'},loader:{'.jpg':'dataurl','.bin':'binary','.glb':'binary'},plugins:[{name:'tengara',setup(api){
 api.onLoad({filter:/[\\/]src[\\/]world\.js$/},({path})=>({contents:hook+readFileSync(path,'utf8')+`
  window.tengara={placed,gaya,petak,lots,index,clearance,buildings:[...buildings,...tambahan],road:approachRoute(()=>0),hit,hall}`}))
}}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+run.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/test#balai-desa')
 await page.waitForFunction(()=>window.tengara&&!document.getElementById('loading'),null,{timeout:60000})
 const found=await page.evaluate(()=>{
  const {placed,gaya,petak,lots,index,clearance,buildings,road,hit}=window.tengara,list=[]
  // Station on the approach, side and distance from the centre line.
  function along(x,z){
   let best=null
   for(const q of road.samples){
    const t=Math.max(0,Math.min(q.end-q.start,(x-q.x)*q.dx+(z-q.z)*q.dz)),u=x-q.x-q.dx*t,v=z-q.z-q.dz*t,d=Math.hypot(u,v)
    if(!best||d<best.d)best={d,s:q.start+t,sisi:v*q.dx-u*q.dz>0?1:-1}
   }
   return best
  }
  const area=p=>p.reduce((a,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-u*z},0)/2
  function middle(p){
   const A=area(p);let x=0,z=0
   p.forEach(([a,b],i)=>{const [u,v]=p[(i+1)%p.length],k=a*v-u*b;x+=(a+u)*k;z+=(b+v)*k})
   return [x/6/A,z/6/A]
  }
  function house(id){
   const parts=lots.filter(r=>r.id===Number(id));let w=0,x=0,z=0
   for(const r of parts){const k=r.w*r.d;w+=k;x+=r.x*k;z+=r.z*k}
   return parts.length?[x/w,z/w]:null
  }
  const outline=id=>buildings.find(b=>b[0]===Number(id))[1]
  for(const [id,g] of Object.entries(gaya))if(g.nama){const m=house(id),o=middle(outline(id));list.push({nama:g.nama,[id<9e5||id>1e6?'osm':'terbuka']:Number(id),kini:m,peta:o})}
  for(const p of petak){const m=house(p.id);list.push({nama:p.nama,id:p.id,catatan:p.n,kini:m,jalan:m&&along(...m)})}
  for(const p of placed)list.push({nama:p.nama,catatan:p.n,kini:[p.x,p.z],jalan:along(p.x,p.z)})
  // Hand-built sites: shift the mapped outline until its inner edge meets walls and
  // its outer edge stays free. That shift is how far the building stands off.
  const solid=Object.entries({'Kantor Desa':1396579655,'Toko Umi':1396579682,'SM Mart':1411615081,'Masjid Subulussalam':1396579666,'Toilet peziarah':1396579728}).map(([nama,id])=>{
   const p=outline(id),turn=Math.sign(area(p)),edge=[]
   p.forEach(([a,b],i)=>{
    const [u,v]=p[(i+1)%p.length],l=Math.hypot(u-a,v-b),n=Math.floor(l)
    for(let k=0;k<n;k++){const t=(k+.5)/n;edge.push([a+(u-a)*t,b+(v-b)*t,turn*(v-b)/l,-turn*(u-a)/l])}
   })
   const wall=(dx,dz,out)=>edge.filter(([x,z,u,v])=>[0,.6,1.2].some(k=>hit(x+dx+u*(out+k*Math.sign(out)),z+dz+v*(out+k*Math.sign(out))))).length/edge.length
   let best={score:-9}
   for(let dx=-9;dx<=9;dx++)for(let dz=-9;dz<=9;dz++){
    const score=wall(dx,dz,-.2)-wall(dx,dz,1.6)-.004*Math.hypot(dx,dz)
    if(score>best.score)best={score,dx,dz}
   }
   const o=middle(p)
   return {nama,osm:id,isi:+wall(0,0,-.2).toFixed(2),geser:[best.dx,best.dz],skor:+best.score.toFixed(2),kini:[o[0]+best.dx,o[1]+best.dz],peta:o}
  })
  // Beside the road by its own measure, so that a gap in r.main shows up here.
  const main=lots.filter(r=>r.main||along(r.x,r.z).d-Math.max(r.w,r.d)/2<15),near=index(lots);let pairs=0,same=0
  for(const a of main)for(const b of near.near(a,12))if(b.main&&a.id!==b.id&&a.id<b.id&&clearance(a,b).gap<12){pairs++;if(a.model===b.model)same++}
  const models={};for(const r of main)models[r.model]=(models[r.model]||0)+1
  return {list,solid,pairs,same,models,main:main.length,two:main.filter(r=>r.tingkat===2).length,wood:main.filter(r=>r.model==='K6').map(r=>r.id),wall:housing.sites.filter(s=>s.main&&!s.style&&s.kind===6).length}
 })
 assert.deepEqual(errors,[])
 const round=p=>p&&p.map(n=>+n.toFixed(1))
 if(process.argv.includes('--catat')){
  const text=[...found.list,...found.solid].map(o=>JSON.stringify(o.peta?{nama:o.nama,...(o.osm?{osm:o.osm}:{terbuka:o.terbuka}),tempat:round(own.has(o.nama)?o.kini:o.peta),...(own.has(o.nama)&&{acuan:'bentuk sendiri'})}:{nama:o.nama,catatan:o.catatan,s:+o.jalan.s.toFixed(1),sisi:o.jalan.sisi,jarak:+o.jalan.d.toFixed(1)}))
  writeFileSync(file,'[\n '+text.join(',\n ')+'\n]\n')
 }
 const record=JSON.parse(readFileSync(file,'utf8')),now=new Map([...found.list,...found.solid].map(o=>[o.nama+'|'+(o.osm||o.terbuka||''),o])),bad=[]
 let worst=0
 for(const r of record){
  const o=now.get(r.nama+'|'+(r.osm||r.terbuka||''))
  if(!o?.kini){bad.push(r.nama+': hilang');continue}
  // A note fixes the station and the side. The distance from the centre line moves with the road.
  const off=r.tempat?Math.hypot(o.kini[0]-r.tempat[0],o.kini[1]-r.tempat[1]):o.jalan.sisi===r.sisi?Math.hypot(o.jalan.s-r.s,o.jalan.d-r.jarak):99
  worst=Math.max(worst,off)
  if(off>limit)bad.push(r.nama+': '+off.toFixed(1)+' m')
 }
 for(const o of found.solid)if(o.isi<.3)bad.push(o.nama+': hanya '+o.isi*100+'% tepi denah OSM berdinding')
 console.log(JSON.stringify({tengara:record.length,terjauh:+worst.toFixed(2),buatanTangan:Object.fromEntries(found.solid.map(o=>[o.nama,[o.isi,...o.geser,o.skor]])),rumahJalanUtama:found.main,model:found.models,duaLantai:found.two,pasanganBersebelahan:found.pairs,modelSama:found.same}))
 assert.deepEqual(bad,[],'tengara meleset lebih dari '+limit+' m')
 assert.deepEqual(found.wood,[],'rumah kayu kembali ke jalan utama')
 assert.equal(found.wall,0,'dinding papan kembali ke jalan utama')
 assert.ok(found.same<=found.pairs*.02,'model yang sama berdampingan')
}finally{await browser.close()}
