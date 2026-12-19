import * as T from 'three'
import {fleet} from './bussid.js'

// Measured on the assembled, metre-scale meshes. SHD has a tandem axle.
function layout(index){
 if(index===6)return {axles:[3.341,-2.42],track:.97,radius:.476,side:1.149,
   doorZ:4.68,top:2.56,frontGlass:[1.47,3.14,5.16],sideGlass:[1.87,3.15],deck:1.06}
 if(index>=4)return {axles:[3.205,-1.973,-3.293],track:.922,radius:.454,side:1.09,
   doorZ:4.78,top:2.082,frontGlass:[1.18,2.096,5.43],sideGlass:[2.12,2.98],deck:1.45}
 return {axles:[3.2795,-2.2875],track:.9275,radius:.4565,side:1.123,
   doorZ:4.49,top:2.615,frontGlass:[1.36,3.028,5.01],sideGlass:[2.162,2.966],deck:1.29}
}

// BUSSID combines bodywork, windows, door and tyres by texture. Split only
// polygons crossing an opening. Preserve their UVs and normals at the cuts.
function cut(poly,box,outside,inside){
 for(let j=0;j<6;j++){
   const axis=j>>1,sign=j%2?-1:1
   if(poly.every(a=>sign*(a[axis]-box[j])<0)){outside(poly);return}
 }
 for(let j=0;j<6;j++){
   const axis=j>>1,sign=j%2?-1:1
   if(poly.every(a=>sign*(a[axis]-box[j])>=0))continue
   const keep=[],rest=[]
   let a=poly[poly.length-1],d=sign*(a[axis]-box[j])
   for(const b of poly){
     const e=sign*(b[axis]-box[j])
     if((d>=0)!==(e>=0)){
       const t=d/(d-e),v=a.map((n,k)=>n+(b[k]-n)*t)
       keep.push(v);rest.push(v)
     }
     ;(e>=0?keep:rest).push(b)
     a=b;d=e
   }
   if(rest.length>2)outside(rest)
   if(keep.length<3)return
   poly=keep
 }
 inside(poly)
}

function parts(adjustHD=false){
 const pos=[],normal=[],uv=[]
 function write(poly){
   for(let i=2;i<poly.length;i++)for(const v of [poly[0],poly[i-1],poly[i]]){
     const [x,y,z]=v
     let u=v[6]
     // Pull the printed names back from the cut jamb on the HD side panels.
     if(adjustHD&&Math.abs(x)>1.03&&y>1.19&&y<2.35&&z>-.4&&z<4.54){
       u-=Math.sign(x)*.032*Math.min(1,(z+.4)/4.1,(4.54-z)/.47)
     }
     pos.push(x,y,z);normal.push(v[3],v[4],v[5]);uv.push(u,v[7])
   }
 }
 function attach(parent,mat,name,offset,shadow=true){
   if(!pos.length)return
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   if(offset)geo.translate(-offset.x,-offset.y,-offset.z)
   const m=new T.Mesh(geo,mat)
   m.castShadow=m.receiveShadow=shadow;m.name=name
   parent.add(m)
 }
 return {write,attach}
}

// One instanced draw per parent for the interior fittings and door hardware.
function fittings(parent,offset=new T.Vector3()){
 const transforms=[],colors=[],dummy=new T.Object3D()
 function box(color,x,y,z,w,h,d,pitch=0){
   dummy.scale.set(w,h,d)
   dummy.position.set(x,y,z).sub(offset)
   dummy.rotation.set(pitch,0,0)
   dummy.updateMatrix()
   transforms.push(dummy.matrix.clone())
   colors.push(new T.Color(color))
 }
 function finish(){
   const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),transforms.length)
   transforms.forEach((m,i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,colors[i])})
   inst.castShadow=inst.receiveShadow=true
   inst.name='Pelapis dan perlengkapan'
   parent.add(inst)
 }
 return {box,finish}
}

function interior(model,hinge,spec,bus,index){
 const {deck,top,side,sideGlass:[bottom,high]}=spec
 const {length,sill,doorZ:z,doorWidth}=bus
 const {box,finish}=fittings(model),door=fittings(hinge,hinge.position)
 const rubber=0x202427,mat=0x41484a,beige=0xcabda2,amber=0xf8ae28,steel=0xc8d0c9
 const x=-side,step=sill/2,left=z-doorWidth/2,right=z+doorWidth/2
 const end=-length*.5+.34,front=z+.93,start=left-.1
 // Recessed first step and non-slip nosings under the driver's door.
 box(mat,0,deck-.075,(start+end)/2,2*side-.06,.15,start-end)
 box(rubber,.13,sill-.07,(start+front)/2,2*side-.32,.14,front-start)
 const [sx,sy,sz]=bus.seat
 box(mat,sx,sill+.027,sz,.355,.055,.36)
 box(steel,sx,sill+.14,sz,.139,.195,.144)
 box(rubber,sx,sy-.24,sz,.338,.044,.343)
 box(mat,0,sill+.206,sz+.844,1.94,.419,.091)
 box(rubber,0,sill+.281,sz+.898,1.97,.347,.024)
 box(mat,x+.149,step-.054,z,.28,.108,doorWidth)
 box(amber,x+.034,step-.015,z,.044,.037,doorWidth)
 box(amber,x+.296,sill-.005,z,.034,.016,doorWidth)
 for(let i=0;i<4;i++)box(rubber,x+.084+.047*i,step,z,.015,.009,doorWidth-.05)
 box(mat,x+.28,(step+sill)/2,z,.032,sill-step,doorWidth)
 box(mat,0,(sill+deck)/2,start,side*2-.13,deck-sill,.07)
 for(const edge of [left,right]){
   box(rubber,x+.059,(step+top)/2,edge,.108,top-step,.03)
   box(mat,x+.15,(step+sill)/2,edge,.29,sill-step,.046)
 }
 box(rubber,x+.05,top+.025,z,.115,.05,doorWidth+.08)
 const glassLow=sill+.522
 door.box(mat,x+.046,(step+glassLow)/2,z,.06,glassLow-step,doorWidth-.035)
 door.box(rubber,x+.078,glassLow-.014,z,.08,.046,doorWidth-.033)
 for(const edge of [left+.031,right-.031]){
   door.box(rubber,x+.026,(top+step)/2,edge,.083,top-step,.058)
 }
 door.box(rubber,x+.022,top-.04,z,.074,.071,doorWidth-.03)
 door.box(rubber,x-.024,glassLow-.152,left+.188,.036,.088,.227)
 door.box(steel,x-.049,glassLow-.139,left+.188,.029,.031,.151)
 door.box(steel,x+.108,glassLow-.16,z,.049,.042,.32)
 door.box(mat,x+.085,glassLow-.186,z,.08,.058,.37)
 door.finish()

 // Seats, overhead luggage shelves and window dividers.
 const upholstery=[0x28636a,0x5e3d73,0x315977,0x6d3b4c,0x8a5641,0x374e7f,0x12639c][index]
 const count=Math.floor((start-end-.4)/.77),pitch=(start-end-.4)/count
 const mid=(end+start)/2,span=start-end
 box(0xbdb9ab,0,high+.035,mid,1.95,.054,span)
 box(mat,0,(deck+high)/2,end,2*side-.22,high-deck,.08)
 for(const s of [-1,1]){
   box(0x716758,s*(side-.082),(deck+bottom)/2,mid,.049,bottom-deck,span)
   box(beige,s*(side-.095),bottom-.042,mid,.087,.075,span)
   box(0x605853,s*.784,high-.096,mid,.46,.091,span)
   box(steel,s*.56,high-.036,mid,.046,.133,span)
   box(0xffeed2,s*.397,high-.005,mid,.077,.028,span)
   for(let i=0;i<count;i++){
     const p=start-.565-pitch*i
     if(i%2===0)box(rubber,s*(side-.052),(high+bottom)/2,p+.35,.064,high-bottom+.018,.048)
     box(rubber,s*.635,deck+.187,p,.41,.376,.175)
     for(const a of [.428,.846]){
       box(upholstery,s*a,deck+.383,p,.395,.117,.436)
       box(upholstery,s*a,deck+.718,p-.202,.406,.735,.109,-.111)
       box(beige,s*a,deck+1.005,p-.237,.319,.165,.122,-.111)
       box(rubber,s*(a-.188),deck+.566,p,.044,.052,.389)
     }
   }
 }
 finish()
}

export async function driveBus(index=0){
 if(!Number.isInteger(index)||index<0||index>6)throw new RangeError('Pilih bus 0 sampai 6.')
 const source=(await fleet())[index]
 const spec=layout(index),{axles,track,radius,side,doorZ,top,frontGlass,sideGlass}=spec
 const tandem=axles.length===3,sill=tandem?.64:.91
 const seat=[-.62,sill+.48,doorZ-.12],eyes=[-.62,sill+1.14,doorZ-.06]
 const doorWidth=.84,doorAngle=1.53,doorX=-side
 const model=new T.Group(),hinge=new T.Group()
 model.name=source.name
 hinge.position.set(doorX,sill/2,doorZ+doorWidth/2);hinge.name='Pintu pengemudi'
 const exit=new T.Group()
 exit.position.set(side,sill/2,doorZ+doorWidth/2)
 model.add(hinge,exit)
 const wheels=axles.flatMap((z,i)=>[-1,1].map(s=>{
   const hub=new T.Group()
   hub.position.set(s*track,radius,z)
   hub.rotation.order='YXZ'
   hub.name='Roda '+(i?'belakang':'depan')+(s<0?' kanan':' kiri')
   model.add(hub)
   return {hub,front:!i}
 }))
 const pane=new T.MeshBasicMaterial({color:0x24424d,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide})
 pane.forceSinglePass=true
 const windows=parts(),doorPane=parts(),glassExit=parts()
 const enter=[-2,-.89,.235,top,doorZ-.42,doorZ+.42]
 const driver=[-2,-.89,sill+.52,top-.065,doorZ-.366,doorZ+.366]
 const [low,high,nose]=frontGlass
 const panes=[
   [-1.032,1.032,low,high,nose,7],
   [-1.19,1.19,...sideGlass,-source.userData.length/2+.65,doorZ-.53],
   [.88,1.19,sill+.52,top-.065,doorZ-.37,doorZ+.388]
 ]
 if(tandem)panes.push([-.974,.974,2.45,3.018,5.12,6.3])
 source.traverse(m=>{
   if(!m.isMesh)return
   const mat=m.material.clone()
   mat.side=T.DoubleSide
   const hd=mat.name.startsWith('HD_')
   const shell=parts(hd),doorSkin=parts(hd),exitSkin=parts(hd),tyres=wheels.map(()=>parts())
   const {position:P,normal:N,uv:U}=m.geometry.attributes
   const vertices=Array.from({length:P.count},(_,i)=>[P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i),U.getX(i),U.getY(i)])
   const idx=m.geometry.index.array
   const insert=poly=>cut(poly,driver,doorSkin.write,doorPane.write)
   const clip=panes.reduceRight((next,box)=>poly=>cut(poly,box,next,windows.write),shell.write)
   for(let i=0;i<idx.length;i+=3){
     const tri=[vertices[idx[i]],vertices[idx[i+1]],vertices[idx[i+2]]]
     const wheel=wheels.findIndex(({hub:{position:p}})=>tri.every(([x,y,z])=>
       Math.abs(x-p.x)<.154&&Math.hypot(z-p.z,y-radius)<radius+.004))
     if(wheel>=0){tyres[wheel].write(tri);continue}
     cut(tri,enter,p=>cut(p,[.89,2,0,top,doorZ-.42,doorZ+.42],clip,
       q=>cut(q,panes[2],exitSkin.write,glassExit.write)),insert)
   }
   shell.attach(model,mat,'Karoseri')
   exitSkin.attach(exit,mat,'Pintu penumpang',exit.position)
   doorSkin.attach(hinge,mat,'Panel pintu',hinge.position)
   tyres.forEach((part,i)=>part.attach(wheels[i].hub,mat,'Ban dan pelek',wheels[i].hub.position))
 })
 windows.attach(model,pane,'Kaca bus',null,false)
 glassExit.attach(exit,pane,'Kaca penumpang',exit.position,false)
 doorPane.attach(hinge,pane,'Kaca pintu',hinge.position,false)
 const {length,width,height}=source.userData
 const bus={model,exit,length,width,height,front:axles[0],rear:(axles[1]+axles.at(-1))*.5,radius,doorX,doorZ,doorWidth,doorAngle,sill,seat,eyes,
   spin(roll,steer){
     for(const {hub,front} of wheels)hub.rotation.set(roll,front?steer:0,0,'YXZ')
   },
   door(t){hinge.rotation.y=T.MathUtils.clamp(t,0,1)*doorAngle},
   cabin(pov){pane.opacity=pov?.065:.29}
 }
 interior(model,hinge,spec,bus,index)
 return bus
}
