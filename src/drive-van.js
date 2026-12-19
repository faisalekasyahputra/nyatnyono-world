import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {omprengan} from './garasi.js'

// Local metres, +Z forward, -X driver's side. The L300 GLB is flattened by
// material, so the wheels and the driver's door must be separated by position.
const front=1.008135,rear=-1.2593,radius=.350517,hingeZ=1.7146,pillarZ=.529
const wheelMaterials=new Set(['Karet','Baja','Tutup roda','Lis krom'])
const rightDoor=new Set(['Putih mutiara','Kaca','Karet','Lis krom'])
const v=()=>new T.Vector3()

function classify(name,a,b,c){
 const x=(a.x+b.x+c.x)/3,y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3
 if(wheelMaterials.has(name)&&Math.max(a.y,b.y,c.y)<.704&&
    (Math.max(a.x,b.x,c.x)<-.55||Math.min(a.x,b.x,c.x)>.55)){
  const axle=z>0?front:rear
  if(Math.max(Math.abs(a.z-axle),Math.abs(b.z-axle),Math.abs(c.z-axle))<.36)
   return (z>0?2:4)+(x>0?1:0)
 }
 if((name==='Tujuan'||name==='Kisi'&&y>1.7)&&z>1.4)return 6
 if(!rightDoor.has(name)||Math.abs(x)<.65)return 0
 const leaf=x>0?7:1
 if(name==='Kaca')return z>.6&&Math.max(a.z,b.z,c.z)<1.7?leaf:0
 if(name==='Lis krom')return Math.abs(x)>.831&&y>1.21&&y<1.51&&z>1.45?leaf:0
 if(name==='Karet')return Math.abs(x)>.76&&z>.57&&z<1.714&&y>1.05?leaf:0
 // Follow the model's original seams on the sloping A and B pillars.
 const aPost=hingeZ-.46*Math.max(0,y-1.279)
 const bPost=pillarZ+.155*Math.max(0,y-1.21)
 return y>.44&&y<1.914&&z>=bPost&&z<=aPost?leaf:0
}

function separate(source){
 source.updateMatrixWorld(true)
 const parts=[],a=v(),b=v(),c=v()
 source.traverse(m=>{
  if(!m.isMesh)return
  const material=m.material,name=material.name
  // The original interior has a wheel on the opposite side as well as a
  // second continuous skin covering the door. Rebuild it around the new seat.
  if(name==='Jok')return
  if(name==='Lereng Ungaran'){
   // The logo plane spans the entire side. Preserve the UV at the cut.
   const lo=-1.963,hi=1.725
   for(const [side,start,end,part] of [[1,lo,pillarZ,0],[1,pillarZ,hi,7],[-1,lo,pillarZ,0],[-1,pillarZ,hi,1]]){
    const g=new T.PlaneGeometry(end-start,.394)
    g.rotateY(side*Math.PI/2).translate(side*.833,.944,(start+end)/2)
    for(let i=0;i<4;i++)g.attributes.uv.setX(i,(hi-g.attributes.position.getZ(i))/(hi-lo))
    parts.push({part,geometry:g,material})
   }
   return
  }
  const g=m.geometry.clone().applyMatrix4(m.matrixWorld)
  const pos=g.attributes.position,ix=g.index.array,bins=[]
  for(let i=0;i<ix.length;i+=3){
   const id=classify(name,a.fromBufferAttribute(pos,ix[i]),b.fromBufferAttribute(pos,ix[i+1]),c.fromBufferAttribute(pos,ix[i+2]))
   ;(bins[id]??=[]).push(ix[i],ix[i+1],ix[i+2])
  }
  bins.forEach((indices,part)=>{
   const geometry=new T.BufferGeometry(),map=new Map()
   geometry.setIndex(indices.map(i=>{
    if(!map.has(i))map.set(i,map.size)
    return map.get(i)
   }))
   for(const [key,attr] of Object.entries(g.attributes)){
    const copy=new T.BufferAttribute(new attr.array.constructor(map.size*attr.itemSize),attr.itemSize,attr.normalized)
    for(const [src,dst] of map)copy.copyAt(dst,attr,src)
    geometry.setAttribute(key,copy)
   }
   parts.push({part,geometry,material})
  })
 })
 return parts
}

// Batch the trim by colour into a single opaque draw per moving piece.
function trim(door){
 const rubber=0x272a29,steel=0x9a9c96,canvas=0x726456,linen=0xa9977b,pipe=0x50483c
 const pieces=[]
 const add=(g,color,x,y,z,pitch=0)=>{
  g.rotateX(pitch).translate(x,y,z)
  const tint=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  pieces.push(g)
 }
 const box=(color,x,y,z,w,h,d,pitch)=>add(new T.BoxGeometry(w,h,d),color,x,y,z,pitch)
 function panel(side,moving){
  const x=side*.778
  box(pipe,x,.975,1.119,.045,.402,1.14)
  box(canvas,x-side*.024,.956,1.119,.012,.339,1.108)
  box(linen,x-side*.032,.903,1.114,.011,.107,1.088)
  box(rubber,x-side*.057,1.0,1.009,.078,.052,.395)
  box(rubber,x-side*.035,1.093,1.273,.025,.054,.137)
  box(steel,x-side*.054,1.094,1.274,.014,.015,.089)
  box(rubber,x-side*.05,.918,1.438,.039,.091,.025,.4)
  box(rubber,x-side*.078,.876,1.419,.045,.032,.033)
  box(rubber,x,1.193,1.128,.052,.024,1.11)
  box(pipe,x,.602,1.539,.036,.364,.302)
  if(moving){
   box(rubber,-.827,.972,.528,.018,.432,.008)
   box(rubber,-.822,.805,1.718,.012,.675,.008)
  }
 }
 if(door)panel(door===7?1:-1,door!==7)
 else{

  box(rubber,0,.449,-.048,1.536,.074,3.938)
  box(rubber,0,.798,1.865,1.513,.694,.075)
  box(pipe,0,1.125,1.86,1.51,.16,.114)
  box(rubber,0,1.875,1.398,.02,.111,.035,-.42)
  box(rubber,0,1.815,1.378,.281,.081,.038,-.14)
  box(0x768483,0,1.815,1.358,.262,.066,.008,-.14)
  box(pipe,0,.51,-.697,1.524,.053,2.658)
  box(rubber,0,.629,.994,1.43,.275,.725)
  box(canvas,0,1.927,-.229,1.293,.055,3.43)
  for(const z of [-1.47,-.69,.11,.862])box(linen,0,1.892,z,1.309,.027,.068)
  for(const z of [-.91,.59]){
   box(pipe,0,1.896,z,.243,.027,.125)
   box(0xe5d7b4,0,1.879,z,.188,.013,.094)
  }
  box(0x173829,0,1.825,-2.01,1.047,.149,.016,.1)
  box(pipe,0,.929,-1.998,1.472,.469,.033)
  for(const side of [-1,1]){
   // Interior wheel wells and the driver's footboard are above the tyres.
   for(const axle of [front,rear]){
    const arch=new T.CylinderGeometry(.377,.377,.279,20,1,true,0,Math.PI).rotateZ(Math.PI/2)
    add(arch,rubber,.667*side,radius,axle)
    box(rubber,.524*side,.571,axle,.02,.31,.727)
   }
   box(steel,side*.767,.443,1.532,.082,.039,.319)
   box(rubber,side*.721,.482,1.538,.117,.015,.297)
   box(canvas,side*.763,.91,-.726,.049,.54,2.412)
   box(pipe,side*.743,1.167,-.726,.066,.053,2.41)
   box(rubber,side*.734,1.343,.467,.042,.494,.072,-.15)
   box(steel,side*.711,1.24,.471,.017,.103,.064)
   box(0x292c2b,side*.658,1.859,1.392,.073,.048,.164)
  }
  for(const z of [1.0,.169,-.589,-1.353]){
   const cab=z>0.9,x=cab?.397:0,w=cab?.605:1.305
   box(rubber,x,.663,z,w*.82,.241,.343)
   box(pipe,x,.806,z,w,.082,.456)
   box(canvas,x,.87,z,w,.072,.446)
   box(pipe,x,1.083,z-.219,w,.535,.105,-.122)
   box(canvas,x,1.108,z-.172,w*.96,.476,.079,-.122)
   for(const px of cab?[x]:[-.36,.36]){
    box(linen,px,.906,z,.407,.011,.413)
    box(linen,px,1.127,z-.131,.41,.407,.011,-.122)
    for(const s of [-1,1])box(steel,px+s*.096,1.367,z-.247,.014,.157,.014)
    box(canvas,px,1.465,z-.26,.321,.167,.117,-.098)
    box(rubber,px-.24,.942,z-.112,.031,.104,.042)
    box(0xcc432e,px-.24,.996,z-.112,.029,.011,.029)
   }
  }
 }
 return {part:door===7?7:door?1:0,geometry:mergeGeometries(pieces),material:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})}
}

let template
export async function driveVan(){
 const source=await omprengan()
 template??=[...separate(source),trim(false),trim(true),trim(7)]
 const model=new T.Group(),doorPivot=new T.Group(),board=new T.Group()
 model.name='L300 Starwagon'
 model.userData={...source.children[0].userData}
 doorPivot.position.set(-.833,.965,hingeZ)
 doorPivot.name='Pintu pengemudi'
 const wheels=[front,rear].flatMap(z=>[-1,1].map(s=>{
  const wheel=new T.Group()
  wheel.name=(z===front?'Roda depan ':'Roda belakang ')+(s<0?'kanan':'kiri')
  wheel.position.set(s*.67862-.005,radius,z)
  return wheel
 }))
 const exit=new T.Group()
 exit.position.set(.833,.965,hingeZ)
 model.add(doorPivot,...wheels,board,exit)
 const groups=[model,doorPivot,...wheels,board,exit]
 let glass
 for(const {part,geometry,material} of template){
  const window=material.name==='Kaca'
  if(window&&!glass){
   glass=material.clone()
   glass.transparent=true;glass.depthWrite=false;glass.side=T.DoubleSide
   glass.forceSinglePass=true
  }
  const mesh=new T.Mesh(geometry,window?glass:material)
  mesh.name=material.name||'Pelapis'
  mesh.castShadow=!window;mesh.receiveShadow=!window
  mesh.position.copy(groups[part].position).negate()
  groups[part].add(mesh)
 }
 function spin(roll,steer){
  for(let i=0;i<4;i++)wheels[i].rotation.set(roll,i<2?steer:0,0,'YXZ')
 }
 function door(t){doorPivot.rotation.y=T.MathUtils.clamp(t,0,1)*1.31}
 function cabin(pov){
  board.visible=!pov
  glass.opacity=pov?.061:.39
 }
 cabin(false)
 return {model,length:4.38,width:1.66,height:1.976,front,rear,radius,
  doorZ:1.15,doorWidth:1.19,sill:.45,seat:[-.407,1,1.015],eyes:[-.407,1.636,1.08],
  spin,door,cabin,exit}
}
