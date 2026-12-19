import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e))
 await page.goto('http://127.0.0.1:4318/World.html#survei')
 await page.waitForSelector('#loading',{state:'detached'})
 await page.click('[data-mode="1"]')
 const i=JSON.parse(readFileSync('src/survey-data.json')).checks.findIndex(q=>q.pano==='KMLtW_tUaO8yjRP-B8mGzQ')
 await page.selectOption('#content select',String(i))
 await page.click('.surveyInfo .primary',{timeout:4000})
 await page.waitForTimeout(650)
 await page.screenshot({path:'qa/tangga.jpg',quality:90})
 const result=await page.evaluate(()=>{
  if(!window.checkStreet)return null
  let bad=0,rise=0,down=0
  for(let u of [4.55,5.1,5.65]){
   let prev
   for(let n=0;n<=260;n++){
    const d=n*.1-6.5,x=-69+u*Math.cos(2.11)-d*Math.sin(2.11),z=-76-u*Math.sin(2.11)-d*Math.cos(2.11)
    if(window.checkStreet(x,z))bad++
    const y=window.footLevel(x,z)
    if(prev!=null){rise=Math.max(rise,y-prev);down=Math.max(down,prev-y)}
    prev=y
   }
  }
  return {bad,rise,down}
 })
 console.log('stairs',result)
 if(result)assert(!result.bad&&result.rise<.3&&result.down<.15)
 await page.click('#explore')
 await page.click('#survey')
 await page.click('[data-mode="1"]')
 const checks=JSON.parse(readFileSync('src/survey-data.json')).checks
 const gate=checks.findIndex(q=>q.pano==='CqIhXXu7qApdVUAU2bje4Q')
 await page.selectOption('#content select',String(gate))
 await page.click('.surveyInfo .primary',{timeout:4000})
 await page.waitForTimeout(650)
 await page.screenshot({path:'qa/rt02.jpg',quality:90})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
