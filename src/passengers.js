import {face} from './psx.js'
import {resident} from './npc-memory.js'
import * as T from 'three'

const {sin,cos}=Math
const V=(...p)=>new T.Vector3(...p)
const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,7,5)
const tube=new T.CylinderGeometry(.5,.5,1,6),up=V(0,1,0)
const finish=new T.MeshLambertMaterial()
const ink=0x21252e,gold=0xe9b45c,white=0xfff2d5
const colors=[
 // Shirt, scarf or cap, trousers, skin
 [0x94543c,0xe8c79a,0x383557,0xc7855f],
 [0xa4513f,0x283232,0x35323f,0xa86648],
 [0xe0b26b,0x975261,0x563b43,0xd79570],
 [0xebe1be,0x263044,0x304855,0xbf774f],
 [0x477157,0x96c5ad,0x293f4f,0xae694b],
 [0x436293,0x383645,0x443630,0xca8662]
]

// One batch per primitive, independent of seat count. Static limbs need no
// per-frame updates. Moving parts retain their local transform on a pivot.
function batch(root){
 let seat=-1
 const hidden=new Set(),zero=new T.Matrix4().makeScale(0,0,0)
 const groups=new Map(),joints=[],moving=new Set()
 const joint=(x,y,z,move)=>{
   const pivot=new T.Bone()
   pivot.position.set(x,y,z)
   pivot.name="Joint "+joints.length
   root.add(pivot)
   joints.push({pivot,move,children:[]})
   return joints.at(-1)
 }
 function put(shape,color,x,y,z,w,h,d,parent,pitch=0,roll=0){
   let list=groups.get(shape)
   if(!list)groups.set(shape,list=[])
   const ob=new T.Object3D()
   ob.position.set(x,y,z);ob.scale.set(w,h,d);ob.rotation.set(pitch,0,roll)
   const part={seat,ob,color,index:list.length}
   list.push(part)
   if(parent)parent.children.push(part)
   return ob
 }
 const ball=(...a)=>put(a[4]<.04?cube:round,...a),box=(...a)=>put(cube,...a),column=(...a)=>put(tube,...a)
 const limb=(color,a,b,w,d=w)=>{
   const delta=V().subVectors(b,a)
   column(color,(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,w,delta.length()+.012,d)
     .quaternion.setFromUnitVectors(up,delta.normalize())
 }
 const world=new T.Matrix4()
 function build(){
   for(const [geometry,parts] of groups){
     const mesh=new T.InstancedMesh(geometry,finish,parts.length)
     mesh.castShadow=mesh.receiveShadow=true
     // Arm and head movement can extend slightly outside the initial bounds.
     for(const {ob,index,color} of parts){
       ob.updateMatrix()
       mesh.setMatrixAt(index,ob.matrix)
       mesh.setColorAt(index,new T.Color(color))
     }
     for(const part of parts)part.mesh=mesh
     root.add(mesh)
   }
   update(0)
   for(const mesh of root.children)if(mesh.isInstancedMesh){
     mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.55
   }
 }
 function update(t){
   for(const {pivot,move,children} of joints){
     move(pivot,t)
     pivot.updateMatrix()
     for(const {ob,index,mesh,seat} of children){
       if(hidden.has(seat))continue
       mesh.setMatrixAt(index,world.multiplyMatrices(pivot.matrix,ob.matrix))
       moving.add(mesh)
     }
   }
   for(const mesh of moving)mesh.instanceMatrix.needsUpdate=true
 }
 function hide(i){
   hidden.add(i)
   for(const parts of groups.values())for(const part of parts)if(part.seat===i){
    part.mesh.setMatrixAt(part.index,zero)
    part.mesh.instanceMatrix.needsUpdate=true
   }
 }
 return {box,ball,column,limb,joint,build,update,put,hide,select:i=>seat=i}
}

function seated(parts,b,[x,y,z],id,driver=false,life){
 const {box,ball,column,limb,joint}=parts
 const bike=!!b.grips,woman=!driver&&id%2===0
 const [shirt,cloth,pants,skin]=driver?[bike?0x3b676b:0x1d5464,0x172f40,0x252e39,0xb9744e]:colors[id%colors.length]
 const phase=id*2.49+(driver?.5:0)+Math.sin(b.x*3+b.z)*2
 const curiosity=.12+.09*(1+sin(phase))
 let alert=0,previous=0,panic=0
 const lean=b.mpv?-.045:bike&&driver?.132:bike?.012:.023
 const shoulder=y+.385
 const neck=joint(x,y+.61,z+lean,(g,t)=>{
   const dt=Math.min(.2,Math.max(0,t-previous));previous=t
   const attentive=b.traffic?.waitingFor||b.traffic?.yieldTo||b.traffic?.pass||b.recoil
   alert+=((attentive?1:0)-alert)*(1-Math.exp(-dt*(attentive?4:1.3)))
   const fear=!driver&&life?.reaction?.mood===3&&life.reaction.end>performance.now()/1000
   panic+=((fear?1:0)-panic)*(1-Math.exp(-dt*(fear?8:2)))
   const look=driver?(b.steer||0)*.71-.35*alert:curiosity*(life?.rate||1)*sin(t*.75+phase)+.11*sin(phase)-alert*curiosity
   g.rotation.set(.033*sin(t*1.61+phase)+(driver?0:.045),look-panic*(.66+.22*sin(6*t+phase)),.018*cos(t*.91+phase))
   g.position.y=y+.61+.004*sin(t*2.28+phase)
   g.express(g,driver?b.driverLife:life,b.recoil?3:attentive?2:undefined)
 })
 // Face and headwear, facing local +Z.
 face(neck.pivot,driver?5:woman?2*(id/2%4):1+(id%3)*2,.9).position.set(0,.002,.017)
 column(skin,x,y+.485,z+lean,.132,.16,.136)
 if(bike){
   const paint=driver?0x203545:0xe9c783
   ball(paint,0,.045,-.04,.299,.319,.272,neck)
   ball(paint,0,.109,.009,.283,.173,.282,neck)
   box(ink,0,.089,.114,.231,.025,.089,neck)
   for(const s of [-1,1]){
     ball(paint,s*.116,-.018,.01,.061,.18,.177,neck)
     ball(ink,s*.146,.003,.032,.014,.069,.076,neck)
     box(ink,s*.084,-.104,.057,.016,.097,.024,neck,0,-s*.5)
   }
   box(ink,0,-.142,.056,.146,.017,.023,neck)
   box(white,0,.056,-.171,.124,.025,.011,neck)
 }else if(woman){
   ball(cloth,0,.014,-.026,.291,.345,.274,neck)
   for(const s of [-1,1])ball(cloth,s*.108,-.017,.037,.059,.253,.144,neck)
   ball(cloth,0,.12,.024,.228,.097,.212,neck)
   ball(cloth,x,shoulder+.044,z+lean-.024,.385,.181,.294)
   ball(cloth,x+.043,shoulder-.013,z+lean+.102,.202,.207,.071,null,.17)
   ball(gold,x+.094,shoulder-.023,z+lean+.143,.029,.03,.018)
 }else{
   ball(ink,0,.042,-.046,.239,.237,.184,neck)
   column(cloth,0,.135,0,.237,.114,.246,neck)
   column(driver?gold:0x424954,0,.091,0,.24,.015,.25,neck)
   if(driver){
     ball(cloth,0,.088,.117,.221,.023,.136,neck)
     box(gold,0,.13,.121,.042,.036,.01,neck)
   }
 }
 // The seat origin is at the hip, above the compressed cushion.
 const pitch=Math.atan2(lean,.385)
 column(shirt,x,y+.197,z+lean*.5,.338,.444,.236,null,pitch)
 ball(shirt,x,shoulder,z+lean,.398,.168,.236)
 if(!woman){
   for(const s of [-1,1])box(white,x+s*.041,shoulder+.01,z+lean+.103,.09,.045,.021,null,pitch,s*.46)
   for(let k=0;k<3;k++)ball(gold,x,shoulder-.052-.059*k,z+lean*(.88-.154*k)+.121,.015,.015,.012)
   if(driver)box(gold,x+.083,shoulder-.055,z+lean+.097,.08,.028,.024)
 }
 const q=V(),delta=V()
 for(const s of [-1,1]){
   const hip=V(x+s*.084,y,z)
   const knee=bike?V(s*(driver?.188:.258),y-.166,z+(driver?.355:.284)):V(x+s*.09,y-.038,z+.306)
   const foot=bike?driver?V(s*b.feet[0],b.feet[1]+.049,b.feet[2]-.028):V(s*.253,.359,-.419)
     :V(x+s*.096,b.mpv?.27:y-.427,z+(b.mpv?.575:.354))
   limb(pants,hip,knee,.146)
   limb(pants,knee,foot,.123)
   ball(pants,knee.x,knee.y,knee.z,.145,.14,.144)
   ball(ink,foot.x,foot.y,foot.z+.024,.121,.104,.224)
   const a=V(x+s*.165,shoulder,z+lean)
   const elbow=V(x+s*(driver?.212:.169),y+.14,z+(driver?.144:.081))
   limb(shirt,a,elbow,.109)
   ball(shirt,a.x,a.y,a.z,.123,.136,.129)
   ball(shirt,elbow.x,elbow.y,elbow.z,.107,.109,.108)
   if(driver){
     const target=()=>{
       if(bike){
         q.set(s*b.grips[0],b.grips[1],b.grips[2]).sub(b.pivot)
           .applyAxisAngle(b.axis,b.steer||0).add(b.pivot)
       }else{
         const grip=b.dash?.hands?.[s<0?0:1]
         if(grip&&grip.y>.1)q.copy(grip)
         else q.set(x+s*.185,y+.281,z+.36)
       }
     }
     const arm=joint(0,0,0,g=>{
       target()
       delta.subVectors(q,elbow)
       g.position.lerpVectors(q,elbow,.5)
       g.scale.y=delta.length()
       g.quaternion.setFromUnitVectors(up,delta.normalize())
     })
     column(skin,0,0,0,.084,.96,.084,arm)
     const hand=joint(0,0,0,g=>{target();g.position.copy(q)})
     ball(skin,0,0,0,.112,.102,.111,hand)
   }else{
     const hand=bike?V(s*.182,y-.058,z-.103):V(x+s*.064,y+.099,z+.254)
     // Keep the hinge at the sleeve instead of rotating around the wrist.
     const hinge=joint(elbow.x,elbow.y,elbow.z,g=>{
       const a=previous*1.34+phase+s*.85
       g.rotation.set(-.06-.05*sin(a)-.18*alert-panic*(1.57+.23*sin(a*4)),.045*s*cos(a*.68),s*.036*sin(a*.91))
     })
     const axis=hand.clone().sub(elbow)
     column(woman?shirt:skin,axis.x/2,axis.y/2,axis.z/2,.086,axis.length()+.012,.086,hinge)
      .quaternion.setFromUnitVectors(up,axis.clone().normalize())
     ball(skin,axis.x,axis.y,axis.z,.104,.097,.103,hinge)
   }
 }
}

function seats(b){
 if(b.mpv){
  const [x,y,z]=b.seat
  return [[-x,y,z]]
 }
 if(b.grips)return [[0,b.rearSeat??(b.kind==='vespa'?.883:.944),b.seat[2]-.435]]
 if(b.bus||b.length>10&&b.doorWidth===.84){
   const deck=b.length>12?1.45:b.length>11.7?1.06:1.29
   const start=b.doorZ-.52,span=start+b.length/2-.34-.4
   const pitch=span/Math.floor(span/.77)
   // Match the 2+2 seat centres and rows of the bus, leaving the aisle clear.
   const rows=[[-.846,0],[.846,0],[.428,0],[-.428,2],[-.846,2],[.846,3],
     [-.846,5],[.846,6],[.428,6],[-.846,8],[.846,9]]
   return rows.map(([x,i])=>[x,deck+.519,start-.528-pitch*i])
 }
 if(b.truck||b.length>5)return [[-b.seat[0],b.seat[1],b.seat[2]]]
 return [[.397,1.001,1.037],[-.36,1.001,.202],[.36,1.001,-.556],[-.36,1.001,-1.32]]
}

function pillionRack(b,root){
 const rack=new T.Group(),parts=batch(rack)
 rack.name='Pijakan boncengan'
 if(b.kind==='vespa'||b.kind==='cub'){
   // The classic has a single front saddle. Add the rear carrier and pad.
   parts.box(ink,0,.748,-.699,.309,.095,.36)
   parts.box(0x756659,0,.696,-.699,.315,.018,.367)
   for(const s of [-1,1])parts.limb(0x898e8a,V(s*.118,.492,-.769),V(s*.118,.7,-.803),.018)
 }
 for(const s of [-1,1]){
   parts.limb(ink,V(s*.108,.31,-.418),V(s*.295,.31,-.418),.032)
   const y=b.kind==='vespa'?.819:.883
   parts.limb(0x666967,V(s*.176,y,-.74),V(s*.176,y,-.87),.03)
   parts.limb(0x666967,V(s*.176,y,-.87),V(s*.14,y-.091,-.8),.03)
 }
 parts.build()
 root.add(rack)
}

export function passengers(b,driver=false){
 const people=new T.Group(),pilot=new T.Group()
 people.name=b.grips?'Pembonceng':'Penumpang'
 pilot.name='Pengemudi'
 b.node.add(people,pilot)
 if(b.grips)pillionRack(b,people)
 const group=batch(people),positions=seats(b)
 if(b.bus){
   const deck=positions[0][1]-.519
   for(const s of [-1,1]){
     group.box(0x334451,s*.624,deck+.29,b.doorZ-.537,.849,.573,.047)
     group.box(0xbcaa89,s*.624,deck+.587,b.doorZ-.537,.852,.045,.066)
   }
 }
 b.riders=positions.map((p,i)=>resident(b.lifeKey+'-seat-'+i,b.truck?'Kernet':null,b.grips?'Pembonceng '+b.kind:b.bus?'Penumpang bus':b.truck?'Truk':'Omprengan'))
 const queue=positions.map((p,i)=>{
   group.select(i)
   const id=b.truck||b.cabWidth?1:i
   seated(group,b,p,id,false,b.riders[i])
   return {p,i,life:b.riders[i],colors:colors[id%colors.length],woman:id%2===0}
 }).sort((a,c)=>c.p[2]-a.p[2]||Math.abs(a.p[0])-Math.abs(c.p[0]))
 group.build()
 let driverParts
 function showDriver(visible){
   if(visible&&!driverParts){
     const [x,y,z]=b.seat
     driverParts=batch(pilot)
     seated(driverParts,b,[x,y+(b.grips?.086:0),z],0,true)
     driverParts.build()
   }
   pilot.visible=!!visible
 }
 showDriver(driver)
 let last=-Infinity
 return {
   get count(){return b.grips&&!b.pillion?0:b.riders.length},
   queue,hide:group.hide,
   driver:showDriver,
   detail(near){people.visible=near&&!b.grips;pilot.visible=near&&!!b.staffed},
   update(time,progress=1){
     if(b.mpv&&b.exterior.visible&&!b.evacuating){people.visible=pilot.visible=false;return}
     people.visible=b.grips?!!b.pillion&&progress>.9:!!b.evacuating||!!b.traffic||b.riders.some(r=>r.onBoard||!r.day)
     if(people.visible&&Math.abs(time-last)>=.05){group.update(time);last=time}
     if(pilot.visible)driverParts.update(time)
   }
 }
}
