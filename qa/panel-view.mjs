// Render the exact meshes and paint from the game. Optionally supply a previous GLB for comparison.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

const folder='qa/tmp-route/surface'
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
 const compare=process.argv[2]
 const paths=compare?[compare,'Armada-Desa.glb']:['Armada-Desa.glb']
 for(const path of paths){
  const b=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {painted,makeBike,driveMPV} from './src/armada.js'
window.render=async()=>{
 await painted
 const gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 const scene=new T.Scene()
 scene.add(new T.HemisphereLight(0xfffafa,0xd6dee9,2.1))
 for(const [x,y,z,intensity] of [[-4,7,4,2.2],[4,3,-5,1.4]]){
  const l=new T.DirectionalLight(0xfff4eb,intensity);l.position.set(x,y,z);scene.add(l)
 }
 const w=920,h=432
 gl.setSize(w*2,h*2)
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 const views={}
 for(const [key,id,angle,slope,width,height,z] of [
  ['pcx','pcx',.99,.22,1.47,.639,.093],
  ['kuhl','kuhl',-1.04,.22,4.96,.64,0],
  ['a90','a90',-2.17,.17,4.85,.645,0],
  ['hood','a90',-.82,.37,3.08,.709,1.07],
  ['tail','kuhl',-2.14,.184,2.92,.697,-1.04],
  ['side','pcx',-1.44,.08,2.65,.62,0],
  ['wing','a90',-1.32,.125,2.84,.65,.92],
 ]){
  const obj=(id==='pcx'?makeBike(id):driveMPV(id)).model
  scene.add(obj)
  const cam=new T.OrthographicCamera(-width/2,width/2,width*h/w/2,-width*h/w/2,.1,100)
  cam.position.set(Math.sin(angle)*10,height+slope*10,z+Math.cos(angle)*10)
  cam.lookAt(0,height,z);gl.render(scene,cam)
  ctx.fillStyle='#e8edef';ctx.fillRect(0,0,w,h)
  function shadow(point,rx,ry,c){
   point.project(cam)
   ctx.save();ctx.translate(w/2*(1+point.x),h/2*(1-point.y));ctx.scale(rx,ry)
   const shade=ctx.createRadialGradient(0,0,0,0,0,1)
   shade.addColorStop(0,c);shade.addColorStop(1,'#31415300')
   ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  shadow(new T.Vector3(),w*.53,69,'#26394966')
  for(const o of obj.children.filter(o=>o.name.startsWith('Roda')||o.name==='Kemudi')){
   const p=(o.getObjectByName('Roda depan')||o).getWorldPosition(new T.Vector3())
   p.y=0;shadow(p,.48*w/width,18,'#25364599')
  }
  ctx.drawImage(gl.domElement,0,0,w,h)
  views[key]=canvas.toDataURL('image/jpeg',.97).split(',')[1]
  scene.remove(obj)
 }
 gl.dispose()
 window.results??=[]
 window.results.push(views)
 return views
}
`},plugins:[{name:'vehicle',setup(api){
   api.onLoad({filter:/Armada-Desa\.glb$/},()=>({contents:readFileSync(path),loader:'binary'}))
  }}],bundle:true,format:'iife',write:false})
  await page.addScriptTag({content:b.outputFiles[0].text})
  const files=await page.evaluate(()=>window.render())
  for(const [id,data] of Object.entries(files)){
   writeFileSync(folder+'/'+(path===compare?'before-':'')+id+'.jpg',Buffer.from(data,'base64'))
  }
 }
 const data=await page.evaluate(async()=>{
  const w=920,h=432
  const board=document.createElement('canvas'),ctx=board.getContext('2d')
  board.width=w*window.results.length;board.height=3*(h+42)+65
  ctx.fillStyle='#e8edef';ctx.fillRect(0,0,board.width,board.height)
  for(const [i,views] of window.results.entries()){
   const x=i*w
   ctx.fillStyle=i===window.results.length-1?'#11594e':'#334652'
   ctx.fillRect(x,0,w,65)
   ctx.fillStyle='#ffffff';ctx.font='bold 26px Arial'
   ctx.fillText(i===window.results.length-1?'Sesudah':'Sebelum',x+30,42)
   for(const [j,[id,title]] of [['pcx','Honda PCX'],['kuhl','KUHL GR Supra 2024'],['a90','KUHL GR Supra A90 2025']].entries()){
    const img=new Image()
    img.src='data:image/jpeg;base64,'+views[id]
    await img.decode()
    const y=j*(h+42)+65
    ctx.drawImage(img,x,y,w,h)
    ctx.fillStyle='#183342';ctx.font='bold 22px Arial';ctx.fillText(title,x+28,y+h+23)
    ctx.fillStyle='#c6d1d7';ctx.fillRect(x,y+h+41,w,1)
   }
  }
  if(window.results.length===2){ctx.fillStyle='#c6d1d7';ctx.fillRect(w,65,1,board.height-65)}
  return board.toDataURL('image/jpeg',.95).split(',')[1]
 })
 writeFileSync(compare?'docs/gameplay/panel-bodi.jpg':folder+'/panel.jpg',Buffer.from(data,'base64'))
}finally{await browser.close()}
