import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const mapped=read('src/map.json').ways.filter(w=>!['river','stream'].includes(w[1])).length
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1050,height:735}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 await page.goto('http://127.0.0.1:4318/World.html#survei')
 await page.waitForSelector('#loading',{state:'detached'})
 await page.waitForSelector('.surveyInfo')
 const count=await page.locator('#content select option').count()
 assert.equal(count,mapped)
 const result=await page.evaluate(()=>{
  const select=document.querySelector('#content select'),jump=document.querySelector('.surveyInfo .primary')
  let outside=0,total=0,ids=[]
  for(let i=0;i<select.length;i++){
   select.selectedIndex=i;select.onchange();total++
   if(jump.disabled){outside++;ids.push(select.value)}
  }
  return {total,outside,ids}
 })
 if(await page.evaluate(()=>!!window.checkStreet)){
  const audit=await page.evaluate(ways=>ways.filter(w=>w[1]!=='river'&&w[1]!=='stream').map(([id,type,line])=>{
   let outside=0,blocked=0,clear=0,first
   for(let j=1;j<line.length;j++){
    const [x,z]=line[j-1],[a,b]=line[j],n=Math.ceil(Math.hypot(x-a,z-b)*2)
    for(let i=0;i<n;i++){
     const u=(i+.5)/n,v=window.checkStreet(x+(a-x)*u,z+(b-z)*u)
     if(v<0)outside++
     else if(v){first??=[+(x+(a-x)*u).toFixed(2),+(z+(b-z)*u).toFixed(2)];blocked++}
     else clear++
    }
   }
   return {id,type,clear,blocked,outside,first}
  }),read('src/map.json').ways)
  assert(audit.every(v=>v.blocked===0),'Static obstacle on a street centreline')
  writeFileSync('qa/street-collisions.json',JSON.stringify(audit))
  console.log('Static collision audit',audit.reduce((r,v)=>[r[0]+v.clear,r[1]+v.blocked,r[2]+v.outside,r[3]+Number(!!v.blocked)],[0,0,0,0]))
 }
 console.log('Survey indexed OSM streets',result)
 await page.click('.surveyZoom')
 await page.screenshot({path:'qa/survey-map.jpg',quality:89})
 await page.locator('.surveyInfo canvas').click({position:{x:320,y:125}})
 assert.equal(await page.locator('.surveyInfo canvas').getAttribute('height'),'280')
 await page.click('[data-mode="1"]')
 const checks=read('src/survey-data.json').checks
 assert.equal(await page.locator('#content select option').count(),checks.length)
 const id=checks.findIndex(p=>p.pano==='RCd0q8hb3JOKytv7wSbhTw')
 await page.selectOption('#content select',String(id))
 assert((await page.getAttribute('.surveyInfo a','href')).includes(checks[id].pano))
 await page.screenshot({path:'qa/survey-world.jpg',quality:90})
 await page.setViewportSize({width:390,height:844})
 await page.screenshot({path:'qa/survey-phone.jpg',quality:90})
 assert(await page.evaluate(()=>document.querySelector('#panel').scrollWidth<=document.querySelector('#panel').clientWidth+1))
 await page.click('[data-mode="2"]')
 const gaps=mapped-Object.keys(read('src/survey-data.json').near).length
 assert.equal(await page.locator('#content select option').count(),gaps)
 assert.equal(await page.locator('[data-mode="2"]').getAttribute('aria-pressed'),'true')
 await page.click('[data-mode="0"]')
 const n=await page.locator('#content select option').count()
 assert.equal(n,mapped)
 await page.selectOption('#content select','1')
 if(!await page.isDisabled('.surveyInfo .primary'))await page.click('.surveyInfo .primary')
 else await page.click('#close')
 await page.click('#explore');await page.click('#survey');await page.waitForSelector('.surveyInfo')
 await page.click('#close')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
