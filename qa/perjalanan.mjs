import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Test-only access to accelerate transit between the same checkpoints that
// the game uses. The production bundle exposes no mission or position hooks.
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',write:false,define:{QA:'true'},plugins:[{
 name:'journey',setup(api){
  api.onLoad({filter:/[\\/]world\.js$/},({path})=>({contents:readFileSync(path,'utf8')+`
   import {walkers} from './parking.js'
   window.nearestRoad=nearestRoad
   window.test={graphics,story,rides,mapUI,buy,scene,position,camera,hit,warp,warungView,walkers,
    get jumping(){return lift>0||rise>0},
    stall(){const {x,z,yaw}=warungView(true);warp({x,z},yaw);streetCam(true)},
    stop(){const b=rides.bike;Object.assign(b,{x:-36,z:-94,speed:0});Object.assign(position,{x:b.x,z:b.z})},
    progress(){const b=rides.bike;for(let i=0;i<31;i++){position.x-=4;story.tick(.05)}Object.assign(position,{x:b.x,z:b.z})}
   }
  `}))
 }
}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1180,height:700},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e.stack?.slice(0,700))})
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('Audio tidak')){errors.push(m.text());console.error(m.text().slice(0,180))}})
 page.setDefaultTimeout(24000)
 await page.addInitScript(()=>{
  window.audioStarts=[]
  window.strikes=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   window.audioStarts.push({duration:this.buffer?.duration,loop:this.loop})
   if(args.length===3)strikes.push({time:args[0],offset:args[1]})
   return start.apply(this,args)
  }
 })
 await page.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 const snap=async n=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  await page.screenshot({path:'qa/'+n+'.jpg',quality:90})
 }
 const act=async text=>{
  await page.waitForFunction(t=>document.getElementById('action').textContent===t,text)
  await page.keyboard.press('KeyE')
 }
 const ready=async()=>page.waitForFunction(()=>window.test&&!test.story.loading&&!document.getElementById('loading'))
 await page.goto('http://localhost/test');await ready()
 assert.equal(await page.textContent('#action'),'Bangun pagi')
 await page.waitForFunction(()=>test.camera.fov===48)
 await page.waitForTimeout(400)
 await snap('umi-kamar')
 await page.setViewportSize({width:390,height:844});await snap('umi-mobile')
 await page.setViewportSize({width:1180,height:700})
 await act('Bangun pagi')
 await page.waitForFunction(()=>audioStarts.length>=4)
 console.log('Web Audio',await page.evaluate(()=>audioStarts))
 await page.click('#journey')
 await snap('umi-jurnal')
 // The settings screen is reached from the journal and from Esc.
 const setting=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('nyatnyono-setelan-v1')||'{}'))
 const tab=name=>page.locator('.setTabs button',{hasText:name}).click()
 const toggle=name=>page.getByRole('switch',{name,exact:true}).click()
 await page.getByText('Pengaturan',{exact:true}).click()
 await tab('Suara');await toggle('Suara permainan')
 assert.equal((await setting()).suara,false)
 await toggle('Suara permainan')
 assert.equal((await setting()).suara,true)
 await page.getByRole('slider',{name:'Suara alam'}).fill('45')
 assert.equal((await setting()).alam,45)
 await page.getByRole('slider',{name:'Langkah kaki'}).fill('60')
 await snap('umi-suara')
 await tab('Grafis');await page.getByRole('button',{name:'Kualitas Hemat'}).click()
 assert.equal((await setting()).grafis,'Hemat')
 await page.keyboard.press('Escape')
 await page.keyboard.press('KeyJ')
 await page.getByText('Simpan sekarang',{exact:true}).click()
 await page.reload();await ready()
 assert.equal((await setting()).grafis,'Hemat')
 assert.equal((await setting()).langkah,60)
 assert.equal(await page.evaluate(()=>test.graphics.mode),'Hemat')
 await page.keyboard.press('Escape')
 assert.equal(await page.textContent('#heading'),'Jeda')
 await page.getByText('Pengaturan',{exact:true}).click()
 await tab('Grafis');await page.getByRole('button',{name:'Kualitas Tinggi'}).click()
 await page.keyboard.press('Escape')
 await act('Ke garasi')
 await snap('umi-garasi')
 // A walk/run blend may have two voices, but must strike at one instant.
 assert.equal(await page.evaluate(()=>strikes.length),0)
 await page.keyboard.down('d')
 await page.waitForFunction(()=>new Set(strikes.map(s=>s.time)).size>=2)
 await page.keyboard.up('d')
 const indoor=await page.evaluate(()=>strikes)
 assert.notEqual(indoor[0].offset,indoor.find(s=>s.time!==indoor[0].time).offset)
 await act('Ambil Honda BeAT')
 await page.waitForFunction(()=>test.rides.phase==='drive')
 console.log('Garage',await page.evaluate(()=>[test.story.state,test.position,test.mapUI.goal]))
 await snap('umi-berangkat')
 await page.setViewportSize({width:390,height:844})
 await snap('umi-motor-mobile')
 await page.setViewportSize({width:1180,height:700})
 await page.keyboard.down('w')
 await page.waitForFunction(()=>test.rides.bike.speed>1.5)
 await page.keyboard.up('w')
 assert.equal(await page.evaluate(()=>strikes.length),indoor.length,'no footsteps while riding')
 assert.equal(await page.evaluate(()=>test.story.state.stage),'sarapan')
 await page.evaluate(()=>test.stall())
 await snap('umi-sarapan')
 await act('Beli sarapan')
 await page.getByText('Bayar dan sarapan').click()
 await act('Temui peziarah')
 await page.getByText('Terima dan berangkat').click()
 await page.waitForFunction(()=>test.rides.phase==='drive')
 await snap('umi-ojek')
 await page.evaluate(()=>{test.progress();test.story.save()})
 console.log('Pickup',await page.evaluate(()=>[test.position,test.mapUI.goal,test.rides.passengers,test.buy.balance()]))
 await page.reload();await ready()
 await page.waitForFunction(()=>test.rides.phase==='drive')
 assert.equal(await page.evaluate(()=>test.rides.passengers),1)
 assert.equal(await page.evaluate(()=>test.mapUI.goal.title),'Masjid Subulussalam')
 // Stuck beside a tree on the way: back to the road with the passenger still on board.
 await page.evaluate(()=>{for(const p of [test.rides.bike,test.position])Object.assign(p,{x:130,z:-201});test.rides.bike.speed=0})
 await page.keyboard.press('Escape')
 await page.getByText('Kembali ke jalan terdekat',{exact:true}).click()
 await page.waitForFunction(()=>document.getElementById('rideNote').textContent==='Kembali ke jalan')
 await page.waitForTimeout(400)
 const back=await page.evaluate(()=>({stage:test.story.state.stage,phase:test.rides.phase,passengers:test.rides.passengers,gap:nearestRoad(test.position.x,test.position.z,40).gap,moved:Math.hypot(test.position.x-130,test.position.z+201)}))
 console.log('Back on the road',back)
 assert(back.stage==='antar'&&back.phase==='drive'&&back.passengers===1&&back.gap<0&&back.moved<12)
 await page.evaluate(()=>test.stop())
 await page.waitForFunction(()=>test.story.state.stage==='selesai')
 assert.equal(await page.evaluate(()=>test.buy.balance()),117000)
 assert.equal(await page.evaluate(()=>test.rides.passengers),0)
 console.log('Trip saved and paid once')
 await page.evaluate(()=>{test.story.state.minutes=1280;test.stall();document.getElementById('rideNote').hidden=true})
 await snap('umi-malam')
 await page.evaluate(()=>{document.getElementById('returnHome').click()})
 assert.equal(await page.evaluate(()=>test.story.indoors),false)
 await page.evaluate(()=>test.warp(test.mapUI.goal))
 await act('Masuk Toko Umi')
 await snap('umi-tamu')
 await act('Pilih kegiatan')
 await page.getByText('Tidur sampai besok pagi').click()
 await page.waitForFunction(()=>test.story.state.day===2)
 assert.equal(await page.evaluate(()=>test.story.state.minutes),340)
 assert.equal(await page.evaluate(()=>test.story.state.stage),'rumah')
 // The clock already started day 2 at midnight, so sleeping at 01.00 must not skip it.
 await act('Bangun pagi')
 await page.evaluate(()=>{test.story.state.minutes=60})
 await page.click('#journey')
 await page.getByText('Tidur sampai besok pagi').click()
 assert.deepEqual(await page.evaluate(()=>[test.story.state.day,test.story.state.minutes]),[2,340])
 const slot=await page.evaluate(()=>localStorage.getItem('nyatnyono-perjalanan-v1'))
 for(const hash of ['warung-terminal','rumah-terawat']){
  await page.goto('http://localhost/test#'+hash)
 await page.waitForFunction(h=>location.hash==='#'+h&&window.test&&!window.test.story.indoors,hash)
  await ready()
  await snap(hash)
  assert.equal(await page.evaluate(()=>localStorage.getItem('nyatnyono-perjalanan-v1')),slot)
 }
 // Repeat the Toko Umi crossing with the accelerated village clock,
 // measuring the actual model after lane choice and separation.
 const crowd=await page.evaluate(()=>{
  const {story,warp,walkers}=window.test
  warp({x:183.524,z:-132.13})
  let peak=0,steps=0,t=0
  const speeds=[],ids=new Set()
  for(const minute of [340,355,370,415,480,840,906,970,1035,1120]){
   story.state.minutes=minute
   const last=new Map()
   for(let i=0;i<60;i++){
    village.frame(t)
    for(const {actor,life,daily} of walkers){
     if(!daily||!actor.visible)continue
     const p=actor.position,q=last.get(life)
     if(q&&q.i===i-1){
      const speed=Math.hypot(p.x-q.x,p.z-q.z)*20
      peak=Math.max(peak,speed)
      if(speed>.25){steps++;speeds.push(speed);ids.add(life.id)}
     }
     last.set(life,{x:p.x,z:p.z,i})
    }
    story.tick(.05);t+=.05
   }
  }
  return {steps,people:ids.size,peak,median:speeds.sort((a,b)=>a-b)[steps>>1]}
 })
 console.log('Toko Umi',crowd)
 assert(crowd.people>=3&&crowd.steps>60&&crowd.peak<=1.61&&crowd.median>.6)
 // A moving jump crosses several gait phases; only the landing should sound.
 await page.keyboard.press('Shift')
 await page.waitForFunction(()=>audioStarts.some(s=>s.loop))
 await page.evaluate(()=>{test.warp({x:185,z:-140});strikes.length=0})
 await page.keyboard.down('Space');await page.keyboard.down('w')
 await page.waitForFunction(()=>!test.jumping)
 await page.keyboard.up('w');await page.keyboard.up('Space')
 assert.equal(await page.evaluate(()=>strikes.length),1,'one impact on touchdown')
 // Real fast travel still ends a paid trip.
 assert.equal(await page.evaluate(()=>{test.story.state.stage='antar';test.warp({x:-36,z:-94});return test.story.state.stage}),'tawaran')
 // At noon outside the game it is still 05.40 in the village. A greeting has to
 // match the activity on the same card, not the real clock.
 const noon=await (await browser.newContext({viewport:{width:900,height:600},reducedMotion:'reduce'})).newPage()
 noon.on('pageerror',e=>errors.push(e))
 await noon.addInitScript(()=>{const now=Date.now.bind(Date),d=Math.floor(now()/864e5)*864e5+5*36e5-now();Date.now=()=>now()+d})
 await noon.route('http://localhost/test',r=>r.fulfill({body:html,contentType:'text/html'}))
 await noon.goto('http://localhost/test')
 await noon.waitForFunction(()=>window.test&&!test.story.loading&&!document.getElementById('loading')&&residents.get('mart')?.day)
 const greetings=await noon.evaluate(()=>{
  document.getElementById('directory').click()
  return [...document.querySelectorAll('.lifeList details')].slice(0,40).map(card=>{
   const doing=card.querySelector('p').textContent.split(' · ').at(-1)
   ;[...card.querySelectorAll('button')].find(b=>b.textContent==='Kirim salam').click()
   return {doing,reply:[...card.querySelectorAll('p')].at(-1).textContent}
  })
 })
 const told=greetings.filter(g=>g.reply.includes('Sekarang waktunya')||g.reply.includes('sedang bekerja'))
 console.log('Greetings',told.length,told[0])
 assert(told.length>10)
 for(const {doing,reply} of told)assert(reply.includes(doing.toLowerCase()),doing+' | '+reply)
 assert.deepEqual(errors,[])
 console.log('Rest OK')
}finally{await browser.close()}
