import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
const b=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {painted,mpvs,armada,makeBike,driveMPV} from './src/armada.js'
import {localBike} from './src/ride-bike.js'
import {person} from './src/warga.js'
import {cockpit} from './src/cockpit.js'
import {rider} from './src/rider.js'
window.render=async()=>{
 await painted
 const gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 const scene=new T.Scene()
 scene.add(new T.HemisphereLight(0xfffafa,0xd6dee9,2.1))
 for(const [x,y,z,intensity] of [[-4,7,4,2.2],[4,3,-5,1.4]]){
  const l=new T.DirectionalLight(0xfff4eb,intensity);l.position.set(x,y,z);scene.add(l)
 }
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const actor=person(scene)
 actor.pivot.life={}
 const rig=rider(actor)
 const sheets={},bounds={}
 const board=document.createElement('canvas'),pen=board.getContext('2d')
 board.width=1890;board.height=4*449
 pen.fillStyle='#e8edef';pen.fillRect(0,0,board.width,board.height)
 for(const [id,name] of Object.entries(armada)){
  const car=mpvs[id],b=car?driveMPV(id):localBike(id)
  const obj=b.model
  if(car){b.kind=id;b.dash=cockpit(b);b.dash.update(0,0);b.entry={x:-1.54,z:-.33,y:0,swing:1}}
  scene.add(obj)
  const w=630,h=396
  canvas.width=w*2;canvas.height=h*2+50
  ctx.fillStyle='#e8edef';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='#152735';ctx.font='bold 24px Arial';ctx.fillText(name,22,36)
  gl.setSize(w,h)
  for(let i=0;i<4;i++){
   const steer=car?0:i===1?.22:0
   const angle=car?[-1.57,-.88,-2.15,-1.4][i]:[1.57,-.12,-1.57,-.86][i]
   const mid=car?.654:.862
   const width=car?[5.18,5.25,3.31,5.06][i]:[3.22,3.07,3.22,3.2][i]
   const cam=new T.OrthographicCamera(-width/2,width/2,width*h/w/2,-width*h/w/2,.1,100)
   cam.position.set(Math.sin(angle)*10,mid+[.13,2.37,1.35,1.6][i],Math.cos(angle)*10)
   cam.lookAt(0,mid,0)
   b.spin(1.07+i*1.51,steer)
   if(car){
    rig.drive(b,[1,1,.35,.775][i],false)
    actor.pivot.visible=i!==2
    if(!i){
     const box=new T.Box3().setFromObject(actor.pivot,true)
     bounds[id]=[box.min.y,box.max.y]
     if(box.min.y<.20||box.max.y>(id==='rz'?1.26:1.218))throw Error(id+' outside cab '+bounds[id])
    }
   }else{
    rig.pose(b,1,1,steer,0,false,5)
    obj.updateMatrixWorld(true)
    const chain=obj.getObjectByName('chain')
    if(['cub','cafe'].includes(id)&&(!chain||!chain.matrixWorld.equals(new T.Matrix4())))throw Error('chain')
   }
   gl.render(scene,cam)
   const x=w*(i%2),y=50+Math.floor(i/2)*h
   const a=ctx.createRadialGradient(0,0,0,0,0,1)
   a.addColorStop(0,'#29363652');a.addColorStop(1,'#29363600')
   ctx.save();ctx.translate(x+w/2,y+h*(.5+mid/width*w/h));ctx.scale(w*.48,38)
   ctx.fillStyle=a;ctx.fillRect(-1,-1,2,2);ctx.restore()
   ctx.drawImage(gl.domElement,x,y)
  }
  const order=Object.keys(sheets).length,x=order%3*w,y=Math.floor(order/3)*449
  const side=id==='cub'||id==='cafe'
  pen.drawImage(canvas,car||!side?w:0,50+(car?0:h),w,h,x,y,w,h)
  pen.fillStyle='#172c38';pen.textAlign='center';pen.font='bold 25px Arial'
  pen.fillText(name,x+w/2,y+h+26)
  if(car){
   pen.drawImage(canvas,0,50+h,w,h,x,449*3,w,h)
   pen.fillText('Kabin · '+name,x+w/2,449*3+h+26)
  }
  sheets[id]=canvas.toDataURL('image/jpeg',.95).split(',')[1]
  rig.reset();scene.remove(obj)
 }
 sheets.board=board.toDataURL('image/jpeg',.94).split(',')[1]
 return {sheets,bounds}
}
`},bundle:true,loader:{'.glb':'binary','.bin':'binary','.jpg':'dataurl'},format:'iife',write:false,define:{QA:'true'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.stack?.slice(0,360)))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
 await page.addScriptTag({content:b.outputFiles[0].text})
 const {sheets,bounds}=await page.evaluate(()=>window.render())
 console.log('Batas avatar di kabin',bounds)
 for(const [id,data] of Object.entries(sheets))writeFileSync(id==='board'?'docs/gameplay/armada-pengendara.jpg':'qa/fit-'+id+'.jpg',Buffer.from(data,'base64'))
}finally{await browser.close()}
