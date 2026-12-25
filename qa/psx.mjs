import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const js=await build({stdin:{resolveDir:process.cwd(),contents:`
import {T} from './src/kit.js'
import {person} from './src/warga.js'
import {villager} from './src/villager.js'
import {passengers} from './src/passengers.js'
import {makeCar} from './src/cars.js'
import {face,rupa} from './src/psx.js'
import {geometri} from './src/tokoh.js'
import {pakaian,orang,ubah} from './src/busana.js'
const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.08,2.08,1.07,-1.07,.1,20)
cam.position.set(0,1.14,6);cam.lookAt(0,.9,0)
scene.background=new T.Color(0xb8d7ce)
const light=new T.DirectionalLight(0xffedcf,2.05);light.position.set(4,7,5)
scene.add(light,new T.HemisphereLight(0xfff5e5,0x9ba6c4,2.05))
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1440,740);document.body.append(renderer.domElement)
const members=[]
for(let i=0;i<5;i++){
 const g=new T.Group();scene.add(g);g.position.x=(i-2)*.8
 const model=i<2?person(g,i===1):villager(g,0,0,0,[0,0,0xb43225,0x33678a,0x4a7552][i],i===2?0x28344b:0x613643,i!==3,[0,0,2,5,6][i])
 g.rotation.y=[.25,-.28,0,.45,-.53][i]
 members.push(model)
}
let bones=0
for(let i=0;i<80;i++){
 members.forEach(m=>m.update?m.update(.016,i*.016,i<40?1.45:4.1):m.pose(i*.16,1))
 scene.updateMatrixWorld()
 scene.traverse(m=>{
 if(m.isBone){if(!m.matrixWorld.elements.every(Number.isFinite))throw Error(m.name);if(!i)bones++}
 })
}
members.forEach((m,i)=>m.update?m.update(.016,5,0):m.pose(i===3?1.3:0,i===3?1:0))
renderer.render(scene,cam)
window.stats={bones,calls:renderer.info.render.calls,tri:renderer.info.render.triangles}
// The heaviest person anyone can meet, at each distance: every outfit in every cut, with its face.
window.budget=()=>{
 const tris=g=>g.index.count/3,head=q=>Math.max(...rupa.map((r,i)=>{const m=face(new T.Bone(),i);m.jarak(q);return tris(m.geometry)}))
 const heads=[head(0),head(1),head(2),0]
 const worst=[0,0,0,0]
 for(const [name,cut] of Object.entries(pakaian)){
  if(name==='pemain'||name==='tidur')continue
  for(let a=0;a<6;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){
   const {rok,isi}=cut(0,a,b,c,0),look={kunci:['uji',name,a,b,c].join(),rok,isi}
   for(const l of name.startsWith('pengendara')?[look,ubah(look,'gh')]:name.startsWith('linmas')?[look,ubah(look,'w')]:[look])for(let q=1;q<4;q++)worst[q]=Math.max(worst[q],tris(geometri(l,q))+heads[q])
  }
 }
 for(const wear of ['','g','gh'])worst[0]=Math.max(worst[0],tris(geometri(orang('pemain',null,wear),0))+heads[0])
 const v=villager(new T.Group(),0,0,0),drawn=[],bones=new Set()
 v.actor.traverse(o=>{if(o.isMesh)drawn.push(o.name);if(o.isSkinnedMesh)bones.add(o.skeleton.bones.length)})
 return {worst,drawn,bones:[...bones]}
}
// A village guard raises a hand, waves people through and relaxes again, without a jump.
window.linmas=()=>{
 const world=new T.Group(),[v,w]=[0,1].map(()=>villager(world,0,0,0))
 v.actor.life={id:'linmas',data:{name:'Raka',role:'Linmas',activity:'Mengatur lalu lintas',events:[]}}
 const at=(m,b)=>m.hands[b].getWorldPosition(new T.Vector3()),out={lompat:0};let t=0,lalu
 const jalankan=(nama,detik)=>{v.aba(nama);for(const akhir=t+detik;t<akhir;t+=1/60){for(const m of [v,w])m.pose(0,0,t);world.updateMatrixWorld(true);const p=at(v,0);if(lalu)out.lompat=Math.max(out.lompat,p.distanceTo(lalu));lalu=p}}
 jalankan(undefined,.5);jalankan('berhenti',1.2);out.berhenti=at(v,0).toArray();out.telapak=new T.Vector3(-1,0,0).applyQuaternion(v.hands[0].getWorldQuaternion(new T.Quaternion())).toArray()
 const x=[];v.aba('jalan');for(let i=0;i<90;i++){jalankan('jalan',1/60);if(i>40)x.push(at(v,0).x)}
 out.sapuan=Math.max(...x)-Math.min(...x);jalankan('siaga',1);jalankan(undefined,1.5)
 out.kembali=Math.max(at(v,0).distanceTo(at(w,0)),at(v,1).distanceTo(at(w,1)))
 out.gambar=0;v.actor.traverse(o=>out.gambar+=o.isMesh?1:0)
 return out
}
window.closeUp=()=>{cam.zoom=2.32;cam.position.set(-.9,1.5,6);cam.lookAt(-.9,1.45,0);cam.updateProjectionMatrix();renderer.render(scene,cam)}
window.seated=async()=>{
 scene.remove(...scene.children.filter(c=>c.isGroup))
 // The crew of a real van, without its shell.
 const b=await makeCar('l300');Object.assign(b,{lifeKey:'test',x:0,z:0})
 b.node.children.forEach(c=>c.visible=false);b.node.position.set(0,0,0);b.node.rotation.set(0,0,0);scene.add(b.node)
 const crew=passengers(b,true);b.riders.forEach(r=>r.onBoard=true);crew.update(1)
 cam.zoom=1.87;cam.position.set(2,1.8,5);cam.lookAt(0,1.32,1);cam.updateProjectionMatrix();renderer.render(scene,cam)
}
`},loader:{'.jpg':'dataurl','.glb':'binary','.bin':'binary'},define:{QA:'false'},bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:740}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 await page.setContent('<body style="margin:0">')
 await page.addScriptTag({content:js.outputFiles[0].text})
 const stats=await page.evaluate(()=>window.stats)
 console.log(stats);assert(stats.bones>=80)
 const budget=await page.evaluate(()=>window.budget())
 console.log(budget)
 budget.worst.forEach((n,q)=>assert(n<=[7000,3500,1200,350][q],n+' segitiga pada tingkat '+q))
 assert.deepEqual(budget.drawn.sort(),['Busana','Wajah · PSX'])
 assert(budget.bones.every(n=>n<=16))
 const linmas=await page.evaluate(()=>window.linmas())
 console.log(linmas)
 assert(linmas.berhenti[2]>.45&&linmas.berhenti[1]>1.1,'Tangan berhenti harus lurus ke depan')
 assert(linmas.sapuan>.25&&linmas.lompat<.12&&linmas.kembali<.04)
 assert.equal(linmas.gambar,2)
 for(const [name,fn] of [['psx',null],['psx-face','closeUp'],['psx-seat','seated']]){
 if(fn)await page.evaluate(f=>window[f](),fn)
 await page.screenshot({path:'qa/'+name+'.jpg',quality:95})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
