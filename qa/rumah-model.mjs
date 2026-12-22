// Regenerate the seven standalone house examples and the contact sheet.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {houseMaterial,HouseBatch,drawHouse} from './src/rumah.js'
window.models=async()=>{
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
 const scene=new T.Scene(),models=new T.Group(),mat=houseMaterial()
 await new Promise((resolve,reject)=>{
  const start=performance.now()
  const poll=()=>mat.map.image?resolve():performance.now()-start>6000?reject(Error('Atlas')):requestAnimationFrame(poll)
  poll()
 })
 const sun=new T.DirectionalLight(0xffe2ba,2.5)
 sun.position.set(-8,13,6);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.019;sun.shadow.bias=-.0005
 const ground=new T.Mesh(new T.PlaneGeometry(70,70),new T.ShadowMaterial({opacity:.19}))
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true
 scene.add(sun,new T.HemisphereLight(0xf0f7ff,0xfde5d1,1.78),ground)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setSize(960,660)
 const names=['Bata & pintu lipat','Teras keramik','Papan kapur','Serambi kayu','Papan & bata','Seng kelabu','Limasan']
 const camera=new T.OrthographicCamera(-8,8,5.5,-5.5,.05,90)
 ctx.fillStyle='#eee9dc';ctx.fillRect(0,0,1920,840)
 ctx.fillStyle='#153d36';ctx.fillRect(0,0,480,420)
 ctx.fillStyle='#f3bc62';ctx.font='bold 19px Arial';ctx.fillText('NYATNYONO   /   WORLD',44,65)
 ctx.font='bold 66px Georgia';ctx.fillStyle='#fff5df';ctx.fillText('Rumah',42,179);ctx.fillText('penduduk',42,248)
 ctx.font='21px Arial';ctx.fillStyle='#d4dfce';ctx.fillText('07 model   ·   Jawa Tengah',45,363)
 const counts=[]
 for(let kind=0;kind<7;kind++){
  const w=[10,8,8,9,8,7,8][kind],d=[7,8,7,7,7,8,8][kind]
  const q=[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]]
  const s={kind,w,d,q,regular:true,paint:0,bottom:0,floor:.38}
  const batch=new HouseBatch()
  drawHouse(batch,s);drawHouse(batch,s,true)
  const mesh=new T.Mesh(batch.geometry(),mat)
  mesh.name=names[kind];mesh.castShadow=mesh.receiveShadow=true
  counts.push(mesh.geometry.index.count/3)
  scene.add(mesh)
  camera.position.set(kind===2?12:-10,8.8,17)
  camera.lookAt(0,2.1,0);renderer.render(scene,camera)
  const x=(kind+1)%4*480,y=Math.floor((kind+1)/4)*420
  ctx.drawImage(renderer.domElement,x,y+30,480,330)
  ctx.font='bold 20px Arial';ctx.fillStyle='#9c4828';ctx.fillText('0'+(kind+1),x+36,y+376)
  ctx.font='bold 24px Georgia';ctx.fillStyle='#153d36';ctx.fillText(names[kind],x+84,y+376)
  mesh.position.set((kind%4)*13,0,Math.floor(kind/4)*13)
  models.add(mesh)
 }
 const standard=new T.MeshStandardMaterial({map:mat.map,vertexColors:true,roughness:1,side:T.DoubleSide})
 for(const mesh of models.children)mesh.material=standard
 const binary=await new GLTFExporter().parseAsync(models,{binary:true})
 const data=await new Promise(resolve=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob([binary]))
 })
 return {counts,data}
}`},bundle:true,format:'iife',write:false,loader:{'.jpg':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1920,height:840}})
 await page.setContent('<style>body{margin:0}</style><canvas width="1920" height="840"></canvas>')
 await page.addScriptTag({content:outputFiles[0].text})
 const {counts,data}=await page.evaluate(()=>models())
 const bytes=Buffer.from(data,'base64')
 assert.equal(bytes.toString('ascii',0,4),'glTF')
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 assert.equal(doc.meshes.length,7);assert.equal(doc.images.length,1)
 console.log('Triangles per house',counts)
 writeFileSync('Rumah-Nyatnyono.glb',bytes)
 await page.screenshot({path:'qa/rumah-model.jpg',quality:94})
}finally{await browser.close()}
