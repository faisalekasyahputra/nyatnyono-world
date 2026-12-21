import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Exercise the same scene builders as both game modes without changing release files.
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const world of [false,true]){
  const page=await browser.newPage({viewport:{width:1180,height:700}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const src=world?'world':'explorer'
  const result=await build({entryPoints:['src/'+src+'.js'],bundle:true,write:false,minify:true,define:{QA:'true'},loader:{'.jpg':'dataurl','.bin':'binary','.glb':'binary'},plugins:[{name:'housing',setup(api){
   api.onLoad({filter:/world\.js$/},({path})=>{
    if(!path.endsWith('daily-world.js'))return {contents:readFileSync(path,'utf8')+`
     window.viewLot=(i)=>{
      const sites=housing.sites.filter(s=>(s.style?s.style+6:s.kind)===i&&s.regular&&s.w>6&&s.w<11&&s.d<14&&s.floor-s.bottom<2.4)
      for(const {q,w,id} of sites){
       const [[a,b],[c,d]]=q,u=(b-d)/w,v=(c-a)/w
       const D=i===8?13:10
       const x=(a+c)/2+u*D+v*3,z=(b+d)/2+v*D-u*3
       if(hit(x,z)||Array.from({length:D-1},(_,j)=>1+j).some(j=>[-2,0,2].some(k=>hit(x-u*j+v*k,z-v*j-u*k))))continue
       const yaw=Math.atan2(u*D+v*3,v*D-u*3)
       warp({x,z},yaw);streetCam(true);pitch=i===8?-.19:-.09
       return {id,x,z,yaw}
      }
     }`}
   })
  }}]})
  const html=readFileSync(world?'World.html':'index.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
  await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
  await page.goto('http://localhost/test#balai-desa')
  await page.waitForFunction(()=>window.housing||window.measure)
  const report=await page.evaluate(()=>{
   const {sites,terrain}=window.housing
   const types=Array(10).fill(0),pos=terrain.attributes.position.array,I=terrain.index.array
   const cells=new Map()
   const cell=x=>Math.floor(x/30),key=(x,z)=>10000*x+z
   for(let i=0;i<I.length;i+=3){
    const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3
    const min=j=>cell(Math.min(pos[a+j],pos[b+j],pos[c+j]))
    const max=j=>cell(Math.max(pos[a+j],pos[b+j],pos[c+j]))
    for(let x=min(0);x<=max(0);x++)for(let z=min(2);z<=max(2);z++){
     const k=key(x,z)
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push(i)
    }
   }
   // Independent barycentric checks on the actual rendered triangles.
   let minClear=Infinity,minDepth=Infinity,points=0,missing=0
   for(const s of sites){
    types[s.style?s.style+6:s.kind]++
    const test=(x,z)=>{
     let found=false
     for(const i of cells.get(key(cell(x),cell(z)))||[]){
      const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3
      const X=pos[a],Z=pos[a+2],dx=pos[b]-X,dz=pos[b+2]-Z,ux=pos[c]-X,uz=pos[c+2]-Z
      const det=dx*uz-dz*ux
      const r=((x-X)*uz-(z-Z)*ux)/det,t=((z-Z)*dx-(x-X)*dz)/det
      if(r< -1e-6||t< -1e-6||r+t>1.000001)continue
      const y=(1-r-t)*pos[a+1]+r*pos[b+1]+t*pos[c+1]
      minClear=Math.min(minClear,s.floor-y);minDepth=Math.min(minDepth,y-s.bottom)
      points++;found=true
     }
     if(!found)missing++
    }
    const xs=s.q.map(p=>p[0]),zs=s.q.map(p=>p[1])
    for(let z=Math.min(...zs);z<=Math.max(...zs);z+=1){
     const scan=[]
     s.q.forEach(([a,b],i)=>{
      const [c,d]=s.q[(i+1)%s.q.length]
      if((z<b)!==(z<d))scan.push(a+(c-a)*(z-b)/(d-b))
     })
     scan.sort((a,b)=>a-b)
     for(let i=0;i<scan.length;i+=2)for(let x=scan[i];x<scan[i+1];x+=1)test(x,z)
    }
    s.q.forEach(([a,b],i)=>{
     const [c,d]=s.q[(i+1)%s.q.length],n=Math.ceil(Math.hypot(a-c,b-d)*2)
     for(let j=0;j<n;j++)test(a+(c-a)*j/n,b+(d-b)*j/n)
    })
   }
   const protectedIds=[1396579614,1396579615,1396579616,1396579723,1396579727,1411615081,535722211,1085741481,1411612518,1411612521,1411612524]
   return {lots:sites.length,unique:new Set(sites.map(s=>s.id)).size,protected:sites.filter(s=>protectedIds.includes(s.id)).length,regular:sites.filter(s=>s.regular).length,types,points,missing,minClear,minDepth}
  })
  console.log(src,report)
  assert.equal(report.lots,world?3740:3778)
  assert.equal(report.unique,report.lots);assert.equal(report.protected,0)
  assert(report.types.every(n=>n>0));assert(report.minClear>.23&&report.minDepth>.24)
  assert.equal(report.missing,0)
  if(world&&process.argv.includes('--views')){
   for(let i=0;i<10;i++){
    const id=await page.evaluate(i=>viewLot(i),i)
    assert(id);console.log('View',i,id)
    await page.waitForTimeout(500)
    await page.screenshot({path:'qa/rumah-'+i+'.jpg',quality:92})
   }
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
