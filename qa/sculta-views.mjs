import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const b=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {painted,mpvs,armada,makeBike,driveMPV} from './src/armada.js'
window.render=async()=>{
 await painted
 const gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 const scene=new T.Scene()
 scene.add(new T.HemisphereLight(0xfffafa,0xd6dee9,2.1))
 for(const [x,y,z,intensity] of [[-4,7,4,2.2],[4,3,-5,1.4]]){
  const l=new T.DirectionalLight(0xfff4eb,intensity);l.position.set(x,y,z);scene.add(l)
 }
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=1600;canvas.height=540
 const sheets={}
 const gallery=document.createElement('canvas'),pen=gallery.getContext('2d')
 gallery.width=1740;gallery.height=1362
 pen.fillStyle='#eef1f2';pen.fillRect(0,0,gallery.width,gallery.height)
 for(const [id,name] of Object.entries(armada)){
  const car=mpvs[id],rig=car?driveMPV(id):makeBike(id)
  const obj=rig.model
  scene.add(obj)
  ctx.fillStyle='#eef1f2';ctx.fillRect(0,0,1600,540)
  ctx.fillStyle='#102438';ctx.font='bold 29px Arial';ctx.fillText(name,30,45)
  ctx.fillStyle='#546270';ctx.font='bold 16px Arial';ctx.fillText('NYATNYONO    /    GARASI    0'+(Object.keys(sheets).length+1),1308,42)
  ctx.fillRect(30,62,1540,1)
  for(const [x,w,angle,pitch,title] of [[12,502,-Math.PI/2,0,'SAMPING'],[512,243,0,0,'DEPAN'],[756,243,Math.PI,0,'BELAKANG'],[1009,578,-.92,.22,'PERSPEKTIF']]){
   const height=388,d=car?rig.length:2.18,mid=car?rig.height/2:.607
   const width=(w<300?car?2.48:.94:d*1.08)
   const cam=new T.OrthographicCamera(-width/2,width/2,width*height/w/2,-width*height/w/2,.1,100)
   cam.position.set(Math.sin(angle)*10,mid+10*pitch,Math.cos(angle)*10)
   cam.lookAt(0,mid,0)
   gl.setSize(w*2,height*2)
   gl.render(scene,cam)
   function shadow(position,rx,ry,color){
    const point=position.project(cam)
    ctx.save();ctx.translate(x+w/2+point.x*w/2,82+height/2-point.y*height/2)
    ctx.scale(rx,ry)
    const shade=ctx.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,color);shade.addColorStop(1,'#31415300')
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
   }
   shadow(new T.Vector3(),w*.48,pitch?46:10,'#25384255')
   for(const part of obj.children.filter(o=>o.name.startsWith('Roda')||o.name==='Kemudi')){
    const axle=part.getObjectByName('Roda depan')||part
    const p=axle.getWorldPosition(new T.Vector3())
    p.y=0
    shadow(p,Math.min(60,(car?.36:.215)*w/width),pitch?13:5,'#20293191')
   }
   ctx.drawImage(gl.domElement,x,82,w,height)
   ctx.font='bold 16px Arial';ctx.fillStyle='#314153';ctx.textAlign='center'
   ctx.fillText(title,x+w/2,507);ctx.textAlign='left'
  }
  const i=Object.keys(sheets).length,x=i%3*580,y=Math.floor(i/3)*454
  pen.drawImage(canvas,1009,78,578,392,x,y,578,392)
  pen.fillStyle='#15312d';pen.font='bold 24px Arial';pen.textAlign='center'
  pen.fillText(name,x+290,y+419)
  sheets[id]=canvas.toDataURL('image/jpeg',.95).split(',')[1]
  scene.remove(obj)
 }
 sheets.gallery=gallery.toDataURL('image/jpeg',.94).split(',')[1]
 return sheets
}
`},bundle:true,loader:{'.glb':'binary'},format:'iife',write:false})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
 await page.addScriptTag({content:b.outputFiles[0].text})
 const files=await page.evaluate(()=>window.render())
 const sheets=[]
 for(const [id,data] of Object.entries(files)){
  const path=id==='gallery'?'docs/gameplay/armada.jpg':'qa/sculta-'+id+'.jpg'
  writeFileSync(path,Buffer.from(data,'base64'))
  if(id!=='gallery')sheets.push(path)
 }
 execFileSync('ffmpeg',['-loglevel','error','-y',...sheets.flatMap(p=>['-i',p]),
  '-filter_complex','vstack=inputs='+sheets.length,'-q:v','2','docs/gameplay/armada-empat-sudut.jpg'])
}finally{await browser.close()}
