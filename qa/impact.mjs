import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {impactAt,panel} from '../src/impact.js'
const testBody={x:0,z:0,yaw:0,width:2,length:4,car:true}
const empty={some:()=>false}
const wall=impactAt(testBody,testBody,11,empty,(x,z)=>z>1.8&&x>.36)
const side=impactAt(testBody,testBody,11,empty,(x,z)=>x>.86)
const reverse=impactAt(testBody,testBody,-3,empty,(x,z)=>z< -1.8)
assert(wall.force>7&&panel(testBody,wall).x>.35)
assert(side.force<3&&panel(testBody,side).nx===1)
assert(reverse.force>2&&panel(testBody,reverse).nz===-1)
const hooks=`
 window.impactSetup=async(speed,kind,side)=>{
  // Open tarmac for the staged crashes.
  const office={x:183.524,z:-132.13,yaw:-1.35515}
  await Promise.all([ready,parked,fleet.ready])
  const a=active,b=kind==="motor"?bikes.find(v=>v.staffed&&!v.traffic&&v!==a):cars.find(v=>v.kind===kind&&!v.traffic&&v!==a)
  Object.assign(a,office,{speed,grade:0,steer:0})

  // The old fixture could put the transverse bus inside a building.
  const free=(v,p)=> (v.car?fits(v,p,hit,terrainOnly):valid(p,v,true))&&
   !fleet.some(v,w=>w!==a&&w!==b&&overlaps(v,w,.12,p))
  let found=false
  search:for(const origin of (b.car?[office]:[{x:206.5,z:-237.4,yaw:.3835}]))for(let radius=0;radius<32;radius+=2){
   for(let i=0;i<16;i++){
    Object.assign(a,{x:origin.x+radius*sin(i*.393),z:origin.z+radius*cos(i*.393),yaw:origin.yaw})
    Object.assign(b,offset(a,side,.52+a.length*.5+b.width*.5),{yaw:a.yaw+Math.PI*.5,speed:0})
    if([0,.25,.5,.75,1].every(d=>free(a,{...offset(a,0,d),yaw:a.yaw})&&(b.car?free(b,{...offset(b,-d,0),yaw:b.yaw}):valid({...offset(b,-d,0),yaw:b.yaw},b,true)))){
     found=true;break search
    }
   }
  }
  if(!found)throw Error('No clear crash site')
  align(a);align(b)
  const start={x:b.x,z:b.z,yaw:b.yaw}
  follow=a.yaw;freeYaw=tilt=0;camBlend=1;lastBump=-2
  window.outcome=()=>{
   const read=v=>{
    let changed=0,triangles=0
    ;(v.model||v.node).traverse(m=>{
     if(m.userData.originalPanel){changed++;triangles+=m.geometry.attributes.position.count/3}
    })
    return {kind:v.kind,marks:v.dents||[],changed,triangles}
   }
   return {staffed:b.staffed,tilt:b.tumble?.roll||0,turn:b.yaw-start.yaw,shift:Math.hypot(b.x-start.x,b.z-start.z),a:read(a),b:read(b),phase,speed:a.speed,roll:a.node.rotation.z,driver:actor.pivot.position.toArray(),voices:window.voices}
  }
  window.watchHit=()=>{
   const eye=offset({...a,x:b.x,z:b.z},b.car?-4.9:-.35,b.car?2.8:-.22)
   worldCamera.position.set(eye.x,b.node.position.y+(b.car?3.5:4.6),eye.z)
   worldCamera.lookAt(b.x,b.node.position.y+.4,b.z)
  }
  window.lookDent=()=>{
    const spot=a.dents.at(-1)
    const p=offset(a,spot.x,spot.z)
    const eye=offset(a,spot.x-2.6,spot.z+3.1)
    b.node.visible=false
    worldCamera.position.set(eye.x,a.node.position.y+1.75,eye.z)
    worldCamera.lookAt(p.x,a.node.position.y+spot.y,p.z)
  }
 }
`
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{
 name:'impact',setup(api){
 api.onLoad({filter:/scooters\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace('return {fleet,drawMirror',hooks+'return {fleet,drawMirror')}))
 api.onLoad({filter:/world\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace(' rides.fleet.avoid(dt)',' rides.fleet.avoid(dt);if(window.inspectDent)window.lookDent();else if(window.followHit)window.watchHit()')}))
 }
}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}})
 const errors=[]
 page.setDefaultTimeout(17000)
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 await page.addInitScript(()=>{
  window.voices=[]
  const play=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...a){
   const samples=this.buffer.getChannelData(0)
   // Birds, crickets and the engine are long recordings, not impacts.
   if(this.buffer.duration>2)return play.apply(this,a)
   window.voices.push({peak:samples.reduce((m,v)=>Math.max(m,Math.abs(v)),0),duration:this.buffer.duration,state:this.context.state})
   return play.apply(this,a)
  }
 })
 await page.route('http://localhost/crash*',r=>r.fulfill({body:html,contentType:'text/html'}))
 const snap=n=>page.screenshot({path:'qa/impact-'+n+'.jpg',quality:90})
 for(const name of process.argv.length>2?process.argv.slice(2):['beat','vespa','l300','bus','drag']){
  const moto=['beat','vespa'].includes(name)
  const other=name==='l300'?'bus':'l300'
  await page.goto('http://localhost/crash?'+name+'#naik-'+(name==='drag'?'l300':name))
  await page.waitForFunction(()=>window.worldRide?.phase==='drive')
  await page.keyboard.press('Shift')
  if(moto){
   assert(!await page.locator('#rideStatus').innerText().then(s=>s.includes('+1')))
   if(name==='vespa'){
    await page.keyboard.press('e')
    await page.waitForFunction(()=>!worldRide.phase)
    await page.click('#explore');await page.click('#pillion')
    await page.waitForFunction(()=>!document.querySelector('dialog[open]'))
    await page.keyboard.press('e')
    await page.waitForFunction(()=>worldRide.phase==='drive')
    assert((await page.innerText('#rideStatus')).includes('+1'))
   }
  }
  if(name==='beat'){
   await page.click('#explore');await page.click('#crashSound')
   await page.evaluate(kind=>impactSetup(3.8,kind,.3),other)
   await page.waitForFunction(()=>outcome().speed===0)
   assert.equal(await page.evaluate(()=>window.voices.length),0)
   await page.click('#explore');await page.click('#crashSound')
   console.log('mute OK')
  }
  if(moto){
   await page.evaluate(kind=>impactSetup(3.7,kind,.3),other)
   await page.waitForFunction(()=>outcome().speed===0)
   assert.equal(await page.evaluate(()=>outcome().phase),'drive')
   assert.equal(await page.evaluate(()=>outcome().voices.length),1)
   await page.keyboard.press('v')
  }
  if(name==='drag'){
   await page.evaluate(()=>impactSetup(9,'motor',.24))
   await page.waitForFunction(()=>Math.abs(outcome().tilt)>1.23)
   const first=await page.evaluate(()=>outcome().shift)
   await page.evaluate(()=>window.followHit=true)
   await page.waitForTimeout(250);await snap('drag');assert.equal(await page.evaluate(()=>outcome().staffed),false)
   await page.waitForFunction(d=>outcome().shift>d+.1,first)
   console.log('Bike down and sliding',first)
   continue
  }
  await page.evaluate(kind=>impactSetup(11.8,kind,.52),other)
  if(name==='bus'){
   await page.waitForFunction(()=>Math.abs(outcome().tilt)>2.9)
   await page.evaluate(()=>window.followHit=true)
   await page.waitForTimeout(210);await snap('overturn')
   await page.evaluate(()=>window.followHit=false)
   console.log('Rollover and yaw',await page.evaluate(()=>[outcome().tilt,outcome().turn]))
  }
  await page.waitForFunction(()=>outcome().speed===0)
  await page.waitForTimeout(320)
  const data=await page.evaluate(()=>outcome())
  console.log(name,data.phase,data.a.changed,data.b.changed,data.voices.length,'voices')
  assert(data.voices.some(v=>v.peak>.5&&v.state==='running'))
  console.log('displacement (m)',data.shift)
  assert(data.shift>.001,'Target vehicle did not move')
  assert(data.b.changed&&data.b.triangles>0)
  assert(Math.abs(data.b.marks.at(-1).z+.52)<.1,'Expected a side dent off centre')
  if(moto){
   assert.equal(data.phase,'fall')
   await page.waitForFunction(()=>Math.abs(outcome().roll)>1)
   await page.waitForTimeout(520);await snap(name)
   await page.waitForFunction(()=>!outcome().phase)
   assert((await page.evaluate(()=>window.voices.length))>=(name==='beat'?5:6),'Missing secondary landing cues')
   await snap(name+'-up')
   assert.equal(await page.evaluate(()=>outcome().roll),0)
   await page.keyboard.press('t')
   await page.waitForFunction(()=>worldRide.phase==='drive')
   console.log(name,'remounted',await page.evaluate(()=>worldRide.vehicle))
  }else{
   assert(data.a.changed&&data.a.triangles>0)
   assert.equal(data.phase,'drive')
   await page.evaluate(()=>window.inspectDent=true)
   await page.waitForTimeout(420);await snap(name)
   await page.evaluate(()=>window.inspectDent=false)
   await page.keyboard.down('s')
   await page.waitForFunction(()=>outcome().speed<-.12)
   await page.keyboard.up('s')
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
