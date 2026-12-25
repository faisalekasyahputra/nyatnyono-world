import {resident} from './npc-memory.js'
import * as T from 'three'
import {villager} from './villager.js'
import {person} from './warga.js'
import {rider,chain} from './rider.js'
import {perempuan} from './busana.js'

const {sin,cos,PI}=Math
const V=(...p)=>new T.Vector3(...p)
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,6),up=V(0,1,0)
const finish=new T.MeshLambertMaterial()
const ink=0x21252e
// Fallback clothes, for an evacuated body before it learns who it is.
const colors=[0x94543c,0xe8c79a]

// Fixed fittings of a vehicle, one instanced draw per primitive.
function batch(root){
 const groups=new Map()
 function put(shape,color,x,y,z,w,h,d){
   const ob=new T.Object3D()
   ob.position.set(x,y,z);ob.scale.set(w,h,d)
   if(!groups.has(shape))groups.set(shape,[])
   groups.get(shape).push({ob,color})
   return ob
 }
 const limb=(color,a,b,w)=>{
   const delta=V().subVectors(b,a)
   put(tube,color,(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,w,delta.length()+.012,w)
     .quaternion.setFromUnitVectors(up,delta.normalize())
 }
 function build(){
   for(const [geometry,parts] of groups){
     const mesh=new T.InstancedMesh(geometry,finish,parts.length)
     mesh.castShadow=mesh.receiveShadow=true
     parts.forEach(({ob,color},i)=>{
       ob.updateMatrix()
       mesh.setMatrixAt(i,ob.matrix);mesh.setColorAt(i,new T.Color(color))
     })
     root.add(mesh)
   }
 }
 return {box:(...a)=>put(cube,...a),limb,build}
}

const rata=new T.Quaternion()
// Palms down on the thighs, fingers forward.
const tapak=[-1,1].map(s=>new T.Quaternion().setFromAxisAngle(V(1,0,0),-PI/2+.12).multiply(new T.Quaternion().setFromAxisAngle(up,-s*1.25)))
// Heads and hands of everyone on a seat: idle glances, attention to the road, and fright.
function perangai(b,x,z,life){
 const phase=(x*7+z*3)*2.49+sin(b.x*3+b.z)*2,rasa={phase,alert:0,panic:0}
 let previous=0
 rasa.tick=t=>{
   const dt=Math.min(.2,Math.max(0,t-previous));previous=t
   const waspada=b.traffic?.waitingFor||b.traffic?.yieldTo||b.traffic?.pass||b.recoil
   rasa.mood=b.recoil?3:waspada?2:undefined
   rasa.alert+=((waspada?1:0)-rasa.alert)*(1-Math.exp(-dt*(waspada?4:1.3)))
   const fear=life?.reaction?.mood===3&&life.reaction.end>performance.now()/1000
   rasa.panic+=((fear?1:0)-rasa.panic)*(1-Math.exp(-dt*(fear?8:2)))
 }
 return rasa
}
// The same people who walk the village, folded onto a cushion. The seat point is the hip.
const K=.86
function duduk(parent,b,[x,y,z],life){
 const v=villager(parent,x,z,0,...colors),{actor,torso,head,arms,forearms,hands}=v,hips=torso.parent
 actor.life=life;actor.duduk=true;v.pose(0)
 actor.position.y=y-.85*K;actor.scale.setScalar(K)
 // The vehicle's own body casts the shadow.
 actor.traverse(o=>{if(o.isMesh)o.castShadow=false})
 hips.position.set(0,.87,0);hips.rotation.set(0,0,0)
 torso.rotation.set(b.mpv?-.12:-.03,0,0);head.parent.rotation.set(0,0,0)
 const lokal=(px,py,pz)=>V((px-x)/K,(py-y)/K+.85,(pz-z)/K),kaki=v.legs.map(chain),lengan=arms.map((a,i)=>chain([a,forearms[i],hands[i]]))
 const rasa=perangai(b,x,z,life),rapat=rasa.phase%3>1.9
 kaki.forEach((k,i)=>{const s=i?1:-1;k.solve(hips,lokal(x+s*.092,b.mpv?.27:y-.419,z+(b.mpv?.575:.354)),V(s*.12,.5,1),rata)})
 v.rok()
 const bahu={position:V().copy(torso.position).add(hips.position),quaternion:torso.quaternion},target=V()
 let angkat=-1
 function tangan(takut){
   if(Math.abs(takut-angkat)<.004)return
   angkat=takut
   lengan.forEach((k,i)=>{const s=i?1:-1
     target.copy(lokal(x+s*(rapat?.055:.092),y+.128,z+(rapat?.13:.17))).lerp(lokal(x+s*.11,y+.56,z+.17),takut)
     k.solve(bahu,target,V(s*(.5+takut),-1,-.35),tapak[i])})
 }
 tangan(0)
 return {node:actor,update(t){
   rasa.tick(t)
   const {phase,alert,panic}=rasa
   head.rotation.set(.045+.033*sin(t*1.61+phase),.16*(life?.rate||1)*sin(t*.75+phase)*(1-alert)+.11*sin(phase)-panic*(.5+.22*sin(6*t+phase)),.018*cos(t*.91+phase))
   head.express(head,life,rasa.mood)
   tangan(panic)
 }}
}
// Whoever steers uses the player's own body and riding poses.
function kemudi(parent,b){
 const npc=person(parent,false,false),rig=rider(npc),rasa=perangai(b,0,0,b.driverLife)
 if(b.car)npc.pivot.traverse(o=>{o.castShadow=false})
 // Sitting behind the wheel must not touch the doors, and needs no way in.
 const mobil=b.car&&Object.create(b,{door:{value(){}},cabin:{value(){}},entry:{value:{x:0,y:0,z:0}}})
 npc.shirt.color.set(b.car?0x1d5464:0x3b676b)
 return {update(t){
   npc.pivot.life=b.driverLife
   rasa.tick(t)
   if(mobil){b.dash.update(b.steer||0,b.speed||0);rig.drive(mobil,1,false)}
   else rig.pose(b,1,b.side||1,b.steer||0,b.lean||0,false,b.speed||0)
   npc.rig.head.rotation.y+=(mobil?(b.steer||0)*.4:0)-.35*rasa.alert+.07*sin(t*.75+rasa.phase)
 }}
}
// The person behind the rider keeps their hands on their own knees.
function boncengan(parent,b,[x,y,z],life){
 const npc=person(parent,false,false),{body,head,legs,arms,rupa}=npc.rig,rasa=perangai(b,x,z,life)
 npc.pivot.life=life;rupa({helm:true})
 body.rotation.set(.05,0,0)
 body.position.set(x,y+.05,z).sub(V(0,.892,0).applyQuaternion(body.quaternion))
 legs.forEach((l,i)=>{const s=i?1:-1;chain(l).solve(body,V(s*.253,.385,-.419),V(s*.75,.25,1),rata)})
 arms.forEach((a,i)=>{const s=i?1:-1;chain(a).solve(body,V(s*.20,y+.125,z+.215),V(s*.8,-.8,-.4),tapak[i])})
 return {node:npc.pivot,update(t){
   rasa.tick(t)
   head.rotation.set(.02+.033*sin(t*1.61+rasa.phase),.2*sin(t*.75+rasa.phase)-.2*rasa.alert,0)
   head.express(head,life,rasa.mood)
 }}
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
 const positions=seats(b)
 if(b.bus){
   const deck=positions[0][1]-.519,parts=batch(people)
   for(const s of [-1,1]){
     parts.box(0x334451,s*.624,deck+.29,b.doorZ-.537,.849,.573,.047)
     parts.box(0xbcaa89,s*.624,deck+.587,b.doorZ-.537,.852,.045,.066)
   }
   parts.build()
 }
 b.riders=positions.map((p,i)=>resident(b.lifeKey+'-seat-'+i,b.truck?'Kernet':null,b.grips?'Pembonceng '+b.kind:b.bus?'Penumpang bus':b.truck?'Truk':'Omprengan'))
 const queue=positions.map((p,i)=>({p,i,life:b.riders[i],colors,woman:perempuan(b.riders[i])}))
  .sort((a,c)=>c.p[2]-a.p[2]||Math.abs(a.p[0])-Math.abs(c.p[0]))
 // Bodies are made the first time somebody is actually seen on board.
 let crew,wheel
 const board=()=>crew??=queue.map(({p,i,life})=>Object.assign((b.grips?boncengan:duduk)(people,b,p,life),{i}))
 function showDriver(visible){
   if(visible)wheel??=kemudi(pilot,b)
   pilot.visible=!!visible
 }
 showDriver(driver)
 let last=-Infinity
 return {
   get count(){return b.grips&&!b.pillion?0:b.riders.length},
   queue,hide(i){board().find(c=>c.i===i).node.visible=false},
   driver:showDriver,
   detail(near){people.visible=near&&!b.grips;pilot.visible=near&&!!b.staffed},
   update(time,progress=1){
     if(b.mpv&&b.exterior.visible&&!b.evacuating){people.visible=pilot.visible=false;return}
     people.visible=b.grips?!!b.pillion&&progress>.9:!!b.evacuating||!!b.traffic||b.riders.some(r=>r.onBoard||!r.day)
     if(people.visible&&Math.abs(time-last)>=.05){for(const c of board())if(c.node.visible)c.update(time);last=time}
     if(pilot.visible)wheel.update(time)
   }
 }
}
