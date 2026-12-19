import * as T from 'three'
import {fleet} from './bussid.js'

// Coordinates measured on BUSSID-Nyatnyono.glb, +Z forward, ground at Y=0.
// The last two trucks share a cab but have different chassis and rear axles.
function layout(id){
 if(id>=12){
  const trailer=id===13,d=trailer?1.56:0
  return {
   axles:trailer?[4.27096,1.76382,-3.10318,-4.26489]:[2.71269,-1.2944,-2.46284],
   radius:trailer?.550558:.553745,track:1.035,side:trailer?1.17:1.18,
   doorZ:3.23+d,doorWidth:1.12,sill:1.1,seat:[-.634,1.58,2.96+d],
   glass:1.8,top:2.736,rake:.326,windshield:1.001,rearWall:2.26+d
  }
 }
 const tank=id===7||id===9,red=id===8
 return {
  axles:tank?[1.841646,-1.872872]:red?[1.848027,-1.676376]:[1.898273,-1.708014],
  radius:tank?.45212:red?.425171:.435028,track:tank?.802:red?.765:.772,
  side:tank?.942:red?.89:.906,doorZ:2.12,doorWidth:1.105,sill:.7,
  seat:[-.455,1.18,1.89],glass:tank?1.555:red?1.465:1.506,
  top:tank?2.212:red?2.087:2.137,rake:.48,
  windshield:tank?.768:red?.719:.743,rearWall:red?1.502:1.519
 }
}

// Split just the intersected triangles, including normal and UV interpolation.
// The slanted final plane follows the A pillar. The outside pieces continue
// through the remaining cuts, so one polygon can span a door and windshield.
function clip(poly,planes,out,inside){
 if(planes.some(test=>poly.every(v=>test(v)<0)))return out(poly)
 for(const test of planes){
  if(poly.every(v=>test(v)>=0))continue
  const keep=[],rest=[]
  let a=poly.at(-1),da=test(a)
  for(const b of poly){
   const db=test(b)
   if((da<0)!==(db<0)){
    const u=da/(da-db),edge=a.map((f,i)=>f+(b[i]-f)*u)
    keep.push(edge);rest.push(edge)
   }
   ;(db<0?rest:keep).push(b)
   a=b;da=db
  }
  if(rest.length>2)out(rest)
  if(keep.length<3)return
  poly=keep
 }
 inside(poly)
}

function surface(parent,material,name,offset=parent.position){
 const positions=[],normals=[],uv=[]
 function write(poly,dx=0){
  for(let i=2;i<poly.length;i++){
   for(const p of [poly[0],poly[i-1],poly[i]]){
    positions.push(p[0]-offset.x+dx,p[1]-offset.y,p[2]-offset.z)
    normals.push(p[3],p[4],p[5]);uv.push(p[6],p[7])
   }
  }
 }
 function finish(){
  if(!positions.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const m=new T.Mesh(g,material)
  m.castShadow=m.receiveShadow=!material.transparent
  m.name=name;parent.add(m)
 }
 return {write,finish}
}

function split(source,id,spec,model,door,wheels,pane,exit){
 const {doorZ,doorWidth,glass,top,side,rake,sill,radius}=spec
 const large=id>=12
 const back=doorZ-doorWidth*.5,edge=doorZ+doorWidth*.5
 const sidePlanes=(sign,margin)=>[
  v=>sign*v[0]-side*.815,v=>v[2]-back-margin,v=>edge-margin-v[2],
  v=>edge-margin-v[2]-rake*(v[1]-glass),v=>top+.056-margin-v[1]
 ]
 const entry=[...sidePlanes(-1,0),v=>v[1]-sill]
 const right=[...sidePlanes(-1,.056),v=>v[1]-glass]
 const left=[...sidePlanes(1,.056),v=>v[1]-glass]
 const screen=[v=>spec.windshield-Math.abs(v[0]),v=>v[1]-glass,v=>top-v[1],
  v=>v[2]-edge+rake*(v[1]-glass)+.065]
 const frame=[v=>.43-v[0],v=>.43+v[0],v=>v[1]-sill,v=>1.245-v[1],v=>v[2]-back,v=>edge+.09-v[2]]
 const exitGlass=surface(exit,pane,"Kaca penumpang"),fixed=surface(model,pane,'Kaca kabin'),moving=surface(door,pane,'Kaca pintu')
 source.traverse(m=>{
  if(!m.isMesh)return
  const mat=m.material.clone()
  mat.side=T.DoubleSide
  const exitPanel=surface(exit,mat,"Panel penumpang"),shell=surface(model,mat,'Karoseri'),panel=surface(door,mat,'Panel pintu')
  const rubber=wheels.map(w=>surface(w,mat,'Ban dan pelek'))
  const side=poly=>clip(poly,[...sidePlanes(1,0),v=>v[1]-sill],shell.write,p=>clip(p,left,exitPanel.write,exitGlass.write))
  const wind=poly=>clip(poly,screen,side,fixed.write)
  const trim=poly=>clip(poly,right,panel.write,moving.write)
  const divide=poly=>clip(poly,entry,wind,trim)
  const {position:p,normal:n,uv}=m.geometry.attributes
  const verts=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i),
   n.getX(i),n.getY(i),n.getZ(i),uv.getX(i),uv.getY(i)])
  const ix=m.geometry.index.array
  for(let i=0;i<ix.length;i+=3){
   const tri=[verts[ix[i]],verts[ix[i+1]],verts[ix[i+2]]]
   // Each original tyre is a 12-sided cylinder. Test its perimeter rather
   // than its box to keep stationary wheel arches and mud flaps intact.
   const idx=wheels.findIndex(({position:q})=>tri.every(([x,y,z])=>
    q.x*x>0&&Math.abs(Math.hypot(z-q.z,y-radius)-radius)<.0001))
   if(idx!==-1){
    // The blue flatbed has a duplicate front tyre only on its right.
    if(id===10&&idx===0){
     if(tri[0][0]>-.77)continue
     rubber[idx].write(tri,.11875)
    }else rubber[idx].write(tri)
   }else if(tri.every(v=>v[2]<back))shell.write(tri)
   else if(!large)clip(tri,frame,divide,()=>{})
   else divide(tri)
  }
  for(const item of [shell,panel,exitPanel,...rubber])item.finish()
 })
 exitGlass.finish();fixed.finish();moving.finish()
}

function trim(parent){
 const placements=[],colors=[],item=new T.Object3D()
 function box(color,x,y,z,w,h,d,pitch=0){
  item.position.set(x,y,z).sub(parent.position)
  item.scale.set(w,h,d);item.rotation.x=pitch;item.updateMatrix()
  placements.push(item.matrix.clone());colors.push(new T.Color(color))
 }
 function finish(){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),placements.length)
  placements.forEach((p,i)=>{m.setMatrixAt(i,p);m.setColorAt(i,colors[i])})
  m.castShadow=m.receiveShadow=true
  m.name='Interior';parent.add(m)
 }
 return {box,finish}
}

function interior(model,door,spec,exit){
 const {seat:[x,y,z],side,sill,glass,top,doorZ,doorWidth,rearWall}=spec
 const large=side>1,edge=doorZ+doorWidth/2,post=doorZ-doorWidth/2
 const cabin=trim(model),other=trim(exit),leaf=trim(door),{box}=cabin
 const black=0x1a2228,mat=0x3e464a,steel=0xabb0a8,lining=0xa69d85,seat=0x30485c
 const w=side*2-.145,end=z+(large?1.023:.946)
 // A recessed footwell ahead of the front axle, with a raised engine cover.
 box(black,0,sill-.042,(rearWall+end)/2,w,.084,end-rearWall)
 box(mat,0,y-.163,(rearWall+z+.32)/2,w,.102,z+.32-rearWall)
 box(black,0,(sill+y-.178)/2,z+.292,w,y-.178-sill,.057)
 box(mat,0,(sill+y+.125)/2,end-.06,w,y+.125-sill,.09)
 box(mat,0,(sill+top)/2,rearWall,w-.097,top-sill,.04)
 box(lining,0,top+.021,z,w-.24,.04,.76)
 box(0xffead1,0,top-.012,z,.215,.032,.085)
 for(let i=-3;i<=3;i++)box(black,i*.188,y+.56,rearWall+.024,.129,.026,.01)
 // Passenger cushion, bolsters, head restraint and belt latch.
 box(black,-x,y-.185,z,.51,.103,.454)
 box(seat,-x,y-.144,z,.512,.094,.437)
 box(seat,-x,y+.154,z-.221,.496,.646,.111,-.105)
 box(0x587185,-x,y+.169,z-.162,.359,.465,.024,-.105)
 for(const s of [-1,1])box(steel,-x+s*.084,y+.486,z-.254,.018,.135,.017)
 box(black,-x,y+.569,z-.257,.29,.151,.111)
 box(black,-x-.268,y-.083,z-.041,.045,.133,.042)
 box(0xc93026,-x-.268,y-.012,z-.041,.043,.011,.037)
 box(black,0,y-.08,z,.211,.106,.33)
 box(mat,0,y-.019,z,.17,.022,.306)
 // Each panel follows its own hinge.
 for(const s of [-1,1]){
  const add=s<0?leaf.box:other.box,dx=s*(side-.063)
  const lower=y-.175,mid=(glass+lower)/2
  add(mat,dx,mid,doorZ,.053,glass-lower,doorWidth-.06)
  add(black,dx-s*.032,glass-.025,doorZ,.044,.049,doorWidth-.059)
  add(black,dx-s*.046,mid,doorZ-.062,.078,.067,.354)
  add(steel,dx-s*.075,mid+.034,doorZ-.062,.037,.023,.226)
  add(black,dx-s*.04,glass-.122,doorZ+.211,.035,.063,.147)
  add(steel,dx-s*.063,glass-.113,doorZ+.211,.012,.023,.114)
  add(mat,dx,(lower+sill)/2,edge-.156,.059,lower-sill,.25)
  add(black,s*(side+.009),glass-.185,post+.193,.036,.074,.203)
  add(steel,s*(side+.029),glass-.175,post+.193,.019,.026,.152)
  box(black,s*(side-.083),mid,post-.006,.078,glass-lower,.034)
  box(black,s*(side-.066),sill-.044,edge-.154,.149,.087,.315)
  box(steel,s*(side-.009),sill-.016,edge-.154,.045,.028,.312)
  if(large){
   box(mat,s*(side-.036),sill*.5-.027,edge-.188,.203,.067,.374)
   box(0xdba638,s*(side+.058),sill*.5,edge-.188,.024,.031,.373)
  }
 }
 cabin.finish();leaf.finish();other.finish()
}

export async function driveTruck(id){
 if(!Number.isInteger(id)||id<7||id>13)throw new RangeError('Pilih truk 7 sampai 13.')
 const source=(await fleet())[id],spec=layout(id)
 const {axles,radius,track,side,doorZ,doorWidth,sill,seat}=spec
 const model=new T.Group(),hinge=new T.Group()
 const doorAngle=1.34,doorX=-side
 model.name=source.name;model.userData={...source.userData}
 hinge.name='Pintu pengemudi'
 hinge.position.set(doorX,sill,doorZ+doorWidth*.5)
 const exit=new T.Group()
 exit.position.set(side,sill,doorZ+doorWidth*.5)
 model.add(hinge,exit)
 const wheels=axles.flatMap((z,i)=>[-1,1].map(s=>{
  const hub=new T.Group()
  hub.position.set(s*track,radius,z)
  hub.name='Roda '+(i?'belakang '+i:'depan')+(s<0?' kanan':' kiri')
  model.add(hub)
  return hub
 }))
 const pane=new T.MeshBasicMaterial({color:0x294654,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide})
 pane.forceSinglePass=true
 split(source,id,spec,model,hinge,wheels,pane,exit)
 interior(model,hinge,spec,exit)
 const {length,width,height}=source.userData
 const rear=axles.length===2?axles[1]:(axles.at(-1)+axles.at(-2))*.5
 return {model,length,width,height,cabWidth:2*side,front:axles[0],rear,
  radius,exit,doorX,doorZ,doorWidth,doorAngle,sill,seat,eyes:[seat[0],seat[1]+.636,seat[2]+.065],
  spin(roll,steer){wheels.forEach((w,i)=>w.rotation.set(roll,i<2?steer:0,0,'YXZ'))},
  door(t){hinge.rotation.y=T.MathUtils.clamp(t,0,1)*doorAngle},
  cabin(pov){pane.opacity=pov?.06:.32}
 }
}
