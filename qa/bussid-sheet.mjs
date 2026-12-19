import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const file=process.argv[2]||'C:/Users/ASUS/Downloads/pack_traffic_bussid_part_2.glb'
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const w=345,h=165
const r=new T.WebGLRenderer({antialias:true})
r.setSize(w,h);r.setClearColor(0xe5eee9)
const cam=new T.OrthographicCamera(-w/h,w/h,1,-1,.01,1000)
cam.position.set(12,4.3,9)
cam.lookAt(0,0,0)
window.inspect=async (data)=>{
 const scene=new T.Scene()
 scene.add(new T.HemisphereLight(0xfffafa,0xffede2,2.15))
 const sun=new T.DirectionalLight(0xfff4eb,1.8)
 sun.position.set(2,4,3);scene.add(sun)
 const {scene:o,parser}=await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,'')
 o.updateMatrixWorld(true)
 const parts=[]
 o.traverse(m=>{if(m.isMesh)parts[parser.associations.get(m).meshes]=m})
 const specs=[['HD 01 · Semangat Laju','2-7,114-119'],['HD 02 · Maju Terus','8-16,120-125'],['HD 03 · Cahaya Malam','17-25,126-131'],['HD 04 · Pulang Pergi','26-34,132-137'],['SHD · Do’a Mertua','90-100,138-145'],['SHD 01 · Bintang Raya','102-112,146-153'],['TransJakarta','80-89'],['Tronton','0'],['Kontainer','1'],['Truk tangki cokelat','35-43'],['Truk bak merah','44-52'],['Truk tangki biru','53-61'],['Truk bak biru','62-70'],['Truk bak hitam','71-79']]
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=w*3;canvas.height=(h+30)*Math.ceil(specs.length/3)
 ctx.fillStyle='#142924';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.font='bold 14px Arial';ctx.fillStyle='#f5f7ec'
 for(const [i,[type,ids]] of specs.entries()){
  const x=i%3*w,y=Math.floor(i/3)*(h+30)
  const unit=new T.Group()
  for(const range of ids.split(',')){
   const [a,b=a]=range.split('-').map(Number)
   for(let n=a;n<=b;n++){
    const m=parts[n]
    const g=m.geometry.clone().applyMatrix4(m.matrixWorld)
    unit.add(new T.Mesh(g,m.material))
   }
  }
  const b=new T.Box3().setFromObject(unit,true),v=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3())
  const scale=Math.min(4.04/(size.x*.60+size.z*.80),1.83/(size.y+.22*size.x+.17*size.z))
  unit.position.copy(v).multiplyScalar(-scale)
  unit.scale.setScalar(scale)
  scene.add(unit);r.render(scene,cam);scene.remove(unit)
  ctx.drawImage(r.domElement,x+1,y,w-2,h)
  ctx.fillText((i+1)+'   '+type+'    /    '+ids,x+12,y+h+20)
 }
 const left=w*2+22,top=(h+30)*4+35
 ctx.fillStyle='#f6cd79';ctx.font='bold 20px Arial'
 ctx.fillText('Pack Traffic BUSSID Part 2',left,top)
 ctx.fillStyle='#f5f7ec';ctx.font='14px Arial'
 ;['asian3dmodel   /   CC BY 4.0','14 unit   /   +Z depan   /   +Y atas','Indeks mesh GLB dimulai dari nol.','Rentang mencakup kedua ujung.','Bidang bayangan 101 dan 113 diabaikan.'].forEach((s,i)=>ctx.fillText(s,left,top+28+i*24))
 return canvas.toDataURL()
}
`},format:'iife',bundle:true,write:false})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 const result=await p.evaluate(s=>window.inspect(s),readFileSync(file).toString('base64'))
 writeFileSync('qa/bussid-sheet.png',Buffer.from(result.split(',')[1],'base64'))
}finally{await b.close()}
