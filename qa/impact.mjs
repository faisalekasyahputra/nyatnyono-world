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
 window.blowWhistle=()=>sound.hit('whistle',active.node.position,7)
 window.turnAudio=()=>{
  // Hold the same L300 on a clear bend. Vary input duration independently
  // of rendering speed and of the current wheel angle after steering damp.
  const b=active,{speed,steer}=b
  const turn=(v,input,angle,frames)=>{
   b.speed=v;b.steer=angle
   for(let i=0;i<frames;i++)sound.motion(1/60,b,input,false,0,pushes.sliding)
   return window.voices.filter(v=>v.loop).length
  }
  const counts=[turn(16,.2,.028,30),turn(16,.6,.082,30),turn(8,1,.31,30),
   turn(15,1,.14,9),turn(15,-1,-.14,9),turn(15,-1,-.14,24),turn(15,0,0,12),turn(15,1,.14,30)]
  turn(15,0,0,12)
  b.speed=speed;b.steer=steer
  return counts
 }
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
  window.targetDown=()=>!!b.tumble?.landed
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
   // The engine and ambience play entire recordings, not bounded sprite regions.
   if(a[2]!==undefined||this.loopEnd>0){
    const offset=a[1],length=a[2]??this.loopEnd-offset,rate=this.buffer.sampleRate
    const samples=this.buffer.getChannelData(0).subarray(Math.round(offset*rate),Math.round((offset+length)*rate))
    const v={offset,peak:samples.reduce((m,x)=>Math.max(m,Math.abs(x)),0),loop:this.loop,state:this.context.state,landed:window.targetDown?.()}
    window.voices.push(v)
    this.addEventListener('ended',()=>{v.ended=true})
   }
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
  if(name==='l300'){
   await page.keyboard.down('w')
   await page.waitForFunction(()=>Number(document.getElementById('kmh').textContent)>23)
   assert.equal(await page.evaluate(()=>voices.some(v=>v.loop)),false,'no squeal on straight acceleration')
   await page.keyboard.down('Space');await page.keyboard.up('w')
   await page.waitForFunction(()=>voices.some(v=>v.loop&&v.ended))
   await page.keyboard.up('Space')
   const skids=await page.evaluate(()=>voices.filter(v=>v.loop))
   assert(skids.length===1&&skids[0].peak>.1,'a hard stop should produce a single audible skid')
   assert.deepEqual(await page.evaluate(()=>turnAudio()),[1,1,1,1,1,2,2,3],
    'only sustained extreme left and right turns should squeal after the brake test')
   await page.waitForFunction(()=>voices.every(v=>!v.loop||v.ended))
   // The guards' whistle is made on the spot, the rest comes from the recording.
   const whistle=await page.evaluate(()=>{blowWhistle();return voices.at(-1)})
   assert(whistle.offset===0&&!whistle.loop&&whistle.peak>.4,'the whistle should be audible')
   console.log('Light turns, steering corrections, extreme turns and release OK')
  }
  if(name==='drag'){
   await page.evaluate(()=>impactSetup(9,'motor',.24))
   await page.waitForFunction(()=>Math.abs(outcome().tilt)>1.23)
   const first=await page.evaluate(()=>outcome().shift)
   await page.evaluate(()=>window.followHit=true)
   await page.waitForTimeout(250);await snap('drag');assert.equal(await page.evaluate(()=>outcome().staffed),false)
   await page.waitForFunction(d=>outcome().shift>d+.1,first)
   // The van can scrape the bike before it lands. The second sound must
   // follow the fallen bike continuously, then stop once the slide ends.
   await page.waitForFunction(()=>voices.some(v=>v.loop&&v.landed&&v.ended))
   const drag=await page.evaluate(()=>voices.filter(v=>v.loop))
   assert.equal(drag.filter(v=>v.landed).length,1,'one continuous scrape for the fallen bike')
   assert(drag.every(v=>v.ended&&v.peak>.1),'scrapes should be audible and finish')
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
   // By their place in the recording: takes 12-16 are the bike, 38-42 a body.
   const takes=await page.evaluate(()=>voices.filter(v=>!v.loop).map(v=>Math.round(v.offset/.9)))
   const landed=(first,count)=>takes.filter(n=>n>=first&&n<first+count).length
   assert.equal(landed(12,5),1,'Missing bike landing')
   assert.equal(landed(38,5),name==='beat'?1:2,'Missing rider landing')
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
