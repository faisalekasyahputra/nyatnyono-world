import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{
 name:'contact',setup(api){
 api.onLoad({filter:/scooters\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return {fleet,drawMirror',`
 window.probe=async()=>{
  await Promise.all([ready,parked,fleet.ready])
  // Record independent obstacle queries so a terrain-only stop cannot be skipped.
  let obstacle=false
  const staticHit=hit,trafficHit=occupied.vehicle
  hit=(x,z)=>{const result=staticHit(x,z);if(result)obstacle=true;return result}
  occupied.vehicle=(b,p)=>{const result=trafficHit(b,p);if(result)obstacle=true;return result}
  const paths={up:[],down:[],crest:[],valley:[]}
  for(const [,type,points] of data.ways){
   if(!['tertiary','residential','unclassified','service','living_street'].includes(type))continue
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z)
    for(let d=4;d<len-4;d+=4){
     const p={x:x+(u-x)*d/len,z:z+(v-z)*d/len,yaw:Math.atan2(u-x,v-z)}
     if(hit(p.x,p.z))continue
     const height=t=>{const q=offset(p,0,t);return floor(q.x,q.z)}
     const a=height(0)-height(-3),b=height(3)-height(0)
     if(Math.abs(a+b)>.72){
      paths.up.push({...p,yaw:p.yaw+(a+b<0?PI:0),grade:Math.abs(a+b)})
      paths.down.push({...p,yaw:p.yaw+(a+b>0?PI:0),grade:Math.abs(a+b)})
     }
     if(a*b<0)paths[a>0?'crest':'valley'].push({...p,grade:Math.abs(a-b)})
    }
   }
  }
  for(const list of Object.values(paths))list.sort((a,b)=>b.grade-a.grade)
  const rows=[]
  for(const kind of ['beat','vespa','l300','bus',...Array.from({length:13},(_,i)=>(i<6?'bus':'truck')+(i+1))]){
   const b=bikes.find(v=>v.kind===kind)||await loadCar(kind),row={kind},backup={...b}
   for(const [type,list] of Object.entries(paths)){
    row[type]=0
    for(const p of list.slice(0,80)){
     Object.assign(b,offset(p,0,-3),{yaw:p.yaw,speed:10,steer:0,lean:0})
     let ok=true
     for(let j=0;j<65;j++){
      align(b)
      obstacle=false
      if(simulate(b,1,0,false)){
       if(!obstacle)throw Error(kind+' unexpected stop '+JSON.stringify(p))
       ok=false;break
      }
      if(!Number.isFinite(b.grade+b.speed+b.node.position.y)||b.speed<=0||contact)throw Error(kind+' invalid motion')
     }
     if(ok&&gap(b,p)>3&&++row[type]>=12)break
    }
   }
   Object.assign(b,backup);align(b);rows.push(row)
  }
  return rows
 }
 return {fleet,drawMirror`)}))
 }
}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 await page.route('http://localhost/contact',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://localhost/contact#terminal')
 await page.waitForSelector('#loading',{state:'detached'})
 const rows=await page.evaluate(()=>probe())
 console.table(rows)
 assert.equal(rows.length,17)
 assert(rows.every(r=>Math.min(r.up,r.down,r.crest,r.valley)===12))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
