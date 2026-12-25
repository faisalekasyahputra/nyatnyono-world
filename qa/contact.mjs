import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {overlaps,touches,brakingZone} from '../src/contact.mjs'
const truck={x:0,z:0,width:2.4,length:9,yaw:0},bike={x:0,z:6,width:.74,length:1.86,yaw:Math.PI/2}
assert(!overlaps(truck,bike)&&overlaps(brakingZone(truck,3),bike))
assert(!touches({x:1.5,z:4.81},truck))
assert(touches({x:1.36,z:4.6},truck))
for(let i=0;i<200;i++){
 const test={...bike,x:Math.sin(i)*3,z:Math.cos(i*.71)*6,yaw:i*.03}
 assert.equal(overlaps(truck,test),overlaps(test,truck))
}
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{
 name:'contact',setup(api){
 api.onLoad({filter:/scooters\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return {fleet,drawMirror',`
 window.settled=()=>[...bikes,...cars].every(v=>!v.tumble)
 window.probe=async()=>{
  // Open tarmac for the staged crashes.
  const office={x:183.524,z:-132.13,yaw:-1.35515}
  await Promise.all([ready,parked,fleet.ready])
  const roster=[...bikes,...cars],bad=[],wrong=[]
  for(const [i,v] of roster.entries()){
   if(!v.width||!v.length)wrong.push(v.kind)
   for(const w of roster.slice(i+1))if(overlaps(v,w))bad.push([v.kind,w.kind,v.x,v.z,w.x,w.z])
  }
  const hills=[]
  for(const kind of ['beat','vespa']){
   const b=bikes.find(v=>v.kind===kind),backup={...b}
   let passed=0,blocked=0
   for(const [,type,points] of data.ways){
    if(!['tertiary','residential','unclassified','service','living_street'].includes(type))continue
    for(let i=1;i<points.length;i++){
     const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z)
     for(let d=0;d<len;d+=.1){ // the streets are smooth now, so few steep places are left
      const p={x:x+(u-x)*d/len,z:z+(v-z)*d/len,yaw:Math.atan2(u-x,v-z)}
      const h=floor(p.x,p.z)
      for(const dir of [-1,1]){
       const q=offset(p,.2,dir*b.length*.44)
       if(floor(q.x,q.z)-h<=.41||!valid(p,b))continue
       Object.assign(b,p,{yaw:p.yaw+(dir<0?PI:0),speed:10,lean:0,steer:0})
       align(b)
       if(simulate(b,1,0,false))blocked++
       else passed++
      }
     }
    }
   }
   Object.assign(b,backup);align(b)
   hills.push({kind,passed,blocked})
  }
  const cases=[]
  for(const [first,second] of [['beat','l300'],['vespa','bus'],['bus','beat'],['l300','vespa'],['l300','bus'],['beat','vespa']]){
   const a=roster.find(v=>v.kind===first),b=roster.find(v=>v.kind===second)
   const backup={...a},backupB={...b}
   Object.assign(a,office,{speed:12,grade:0})
   Object.assign(b,offset(a,0,3+a.length*.5+b.width*.5),{yaw:a.yaw+PI*.5})
   let impact
   for(let i=0;i<60&&!impact;i++)impact=simulate(a,1,0,false)
   const forward=gap(a,office),collided=overlaps(a,b),speed=a.speed
   for(let i=0;i<45;i++)simulate(a,-1,0,false)
   const retreat=forward-gap(a,office)
   cases.push({first,second,impact,collided,speed,forward,retreat})
   Object.assign(a,backup);Object.assign(b,backupB)
  }
  const parkedBike=bikes[0],backup={...parkedBike}
  Object.assign(parkedBike,{x:-10,z:-800,yaw:Math.PI/2})
  const truck={x:-10,z:-824,width:2.45,length:10,yaw:0,velocity:6.8}
  let hits=0
  for(let frame=0;frame<70;frame++){
   const stop=fleet.brake(truck,truck.x,truck.z,0)
   truck.velocity=Math.max(0,Math.min(6.8,truck.velocity+.1*(stop?-7.5:2.8)))
   const next=truck.z+truck.velocity*.1
   if(fleet.brake(truck,truck.x,next,0,true))truck.velocity=0
   else truck.z=next
   if(overlaps(truck,parkedBike))hits++
  }
  const margin=parkedBike.z-truck.z-5-parkedBike.width*.5
  Object.assign(parkedBike,backup)
  const released=!fleet.brake(truck,truck.x,truck.z,0)
  return {hills,total:roster.length,wrong,bad,cases,traffic:{hits,margin,released,speed:truck.velocity}}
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
 const {hills,total,wrong,bad,cases,traffic}=await page.evaluate(()=>probe())
 console.log('Uphill samples',hills)
 assert(hills.every(h=>h.passed>=100&&h.blocked===0))
 console.log(total,'vehicles','wrong dimensions',wrong,'overlaps',bad)
 console.table(cases)
 console.log('Traffic vs stationary bike',traffic)
 assert(traffic.hits===0&&traffic.released&&traffic.speed===0&&traffic.margin>0&&traffic.margin<1.2)
 await page.screenshot({path:'qa/quick-motor.jpg',quality:90})
 await page.click('#radar')
 await page.locator('#routeTabs button').last().click()
 const parked=page.locator('#routeList button',{hasText:'Vespa'})
 assert(await parked.count()>0)
 await parked.first().click()
 assert.equal(await page.locator('#routeList button[aria-pressed="true"]').count(),1)
 await page.click('#atlasClose')
 // The staged crashes tip bikes over. They stand up again after a few seconds.
 await page.waitForFunction(()=>settled())
 await page.click('#quickMotor',{timeout:5000})
 await page.waitForFunction(()=>worldRide.phase==='drive')
 console.log('mounted',await page.evaluate(()=>worldRide.vehicle))
 await page.keyboard.press('e')
 await page.waitForFunction(()=>!worldRide.phase)
 await page.keyboard.press('t')
 await page.waitForFunction(()=>worldRide.phase==='drive')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>+document.querySelector('#kmh').textContent>5,null,{timeout:9000})
 await page.keyboard.up('w')
 console.log('quick ride OK')
 assert.equal(wrong.length,0)
 assert.equal(bad.length,0)
 // A light vehicle stops at a heavy one and can back out. A heavy one keeps
 // rolling and pushes the light one ahead, without ever overlapping it.
 assert(cases.every(c=>c.forward>2.6&&c.forward<=3&&c.impact>5&&!c.collided&&(c.speed>0||c.retreat>.1)))
 assert(cases.filter(c=>['bus','l300'].includes(c.second)&&c.first!=='bus').every(c=>c.speed===0))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
