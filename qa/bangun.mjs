import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'

// Run the built game with a controlled animation frame clock. All input
// still goes through the regular keyboard and touch handlers.
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const movie=process.argv.includes('--movie')
try{
 const page=await browser.newPage({viewport:{width:960,height:576},reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await page.addInitScript(()=>{
  let callbacks=[],now
  window.requestAnimationFrame=f=>callbacks.push(f)
  window.stepFrames=(count,ms=1000/30)=>{
   now??=performance.now()
   for(let i=0;i<count;i++){
    const frame=callbacks
    callbacks=[]
    now+=ms
    for(const f of frame)f(now)
   }
  }
 })
 await page.route('http://localhost/test',r=>r.fulfill({body:readFileSync('World.html'),contentType:'text/html'}))
 await page.goto('http://localhost/test')
 const advance=n=>page.evaluate(n=>window.stepFrames(n),n)
 const snap=n=>page.screenshot({path:'qa/bangun-'+n+'.jpg',quality:93})
 await advance(1)
 await page.waitForTimeout(520)
 await advance(1)
 assert.equal(await page.textContent('#action'),'Bangun pagi')
 await snap('tidur')
 await page.setViewportSize({width:390,height:844})
 await page.waitForTimeout(150)
 await advance(1);await snap('ponsel')
 await page.setViewportSize({width:960,height:576})
 await page.waitForTimeout(160)
 await advance(1)
 const shots=new Map([[19,'mata'],[33,'angkat'],[58,'regang'],[88,'putar'],[105,'duduk'],[121,'turun'],[135,'berdiri'],[150,'jalan']])
 let out
 if(movie){
  out=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-i','pipe:0','-i','src/audio/ayam.bin','-i','src/audio/burung.bin','-filter_complex','[1:a]volume=0.35[a];[2:a]volume=0.55[b];[a][b]amix=inputs=2:normalize=0,afade=out:st=5:d=0.65[s]','-map','0:v','-map','[s]','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-c:a','aac','-shortest','-movflags','+faststart','qa/Bangun-di-Toko-Umi.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const start=await page.screenshot({type:'jpeg',quality:93})
  for(let j=0;j<16;j++)out.stdin.write(start)
 }
 await page.keyboard.press('KeyE')
 for(let i=1;i<=150;i++){
  await advance(1)
  if(i===1)assert.equal(await page.textContent('#action'),'Lewati animasi')
  if(shots.has(i))await snap(shots.get(i))
  if(movie&&!out.stdin.write(await page.screenshot({type:'jpeg',quality:93})))await once(out.stdin,'drain')
 }
 if(movie){out.stdin.end();assert.equal((await once(out,'exit'))[0],0)}
 assert.equal(await page.textContent('#action'),'Ke garasi')
 assert.equal(await page.evaluate(()=>document.getElementById('view').style.opacity),'')
 await page.keyboard.press('KeyE');await advance(2)
 assert.equal(await page.textContent('#action'),'Ambil Honda BeAT')
 await page.goto('about:blank')
 await page.goto('http://localhost/test#bangun-tidur')
 const saved=await page.evaluate(()=>localStorage.getItem('nyatnyono-perjalanan-v1'))
 assert.equal(JSON.parse(saved).asleep,false)
 // The room may take a moment to load on a busy computer.
 for(let i=0;i<50&&!await page.textContent('#action');i++){await advance(2);await page.waitForTimeout(100)}
 assert.equal(await page.textContent('#action'),'Bangun pagi')
 await page.locator('#action').dispatchEvent('click');await advance(9)
 assert.equal(await page.textContent('#action'),'Lewati animasi')
 await page.locator('#action').dispatchEvent('click');await advance(2)
 assert.equal(await page.textContent('#action'),'Ke garasi')
 assert.equal(await page.evaluate(()=>localStorage.getItem('nyatnyono-perjalanan-v1')),saved)
 assert.deepEqual(errors,[])
 console.log('Waking and control handoff OK')
}finally{await browser.close()}
