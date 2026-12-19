import {capture,joint,limb} from './mocap.js'
import {walkingLeg} from './footwork.js'
import {T,group,box,blob,pole,mesh,PI,tau} from './kit.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bone,face} from './psx.js'
const clothMesh=new T.CylinderGeometry(.86,1,1,8)
const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
const shapes=new Map()
// Batch the rigid sections separately so elbow and knee pivots stay intact.
function join(joint,id){
 const parts=joint.children.filter(m=>m.isMesh&&!m.material.map)
 if(!parts.length)return
 if(!shapes.has(id)){
  const pieces=parts.map(m=>{
   m.updateMatrix()
   const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   geo.applyMatrix4(m.matrix);geo.deleteAttribute('uv')
   const colors=geo.attributes.position.clone(),c=m.material.color
   for(let i=0;i<colors.count;i++)colors.setXYZ(i,c.r,c.g,c.b)
   geo.setAttribute('color',colors)
   return geo
  })
  shapes.set(id,mergeGeometries(pieces))
  for(const p of pieces)p.dispose()
 }
 joint.remove(...parts)
 mesh(joint,shapes.get(id),material)
}
export function villager(parent,x,z,yaw,outfit,cloth,woman=false,style=0){
 const actor=group(parent,x,0,z,yaw),hips=bone(actor,'Pelvis',0,.87),torso=bone(hips,'Spine',0,.045)
 const neck=bone(torso,'Neck',0,.52),head=bone(neck,'Head',0,.131)
 const skin=0xbb7650,ink=0x25202a,trim=0xe0b576
 const arms=[],hands=[],legs=[],forearms=[]
 mesh(torso,clothMesh,outfit,0,.18,0,.24,.52,.16)
 blob(torso,outfit,0,.39,0,.242,.116,.145)
 pole(torso,skin,0,.503,0,.076,.172)
 box(torso,cloth,0,.226,.149,.032,.348,.019)
 for(let i=0;i<4;i++)box(torso,trim,0,.34-i*.081,.164,.018,.018,.012)
 mesh(hips,clothMesh,cloth,0,-.064,0,.215,.248,.155)
 pole(torso,ink,0,-.051,0,.246,.043).scale.z=.166
 face(head,style)
 if(woman){
  blob(head,cloth,0,.017,-.05,.164,.205,.164)
  blob(head,cloth,0,.134,.01,.15,.081,.146)
  mesh(torso,clothMesh,cloth,0,.454,-.021,.219,.174,.181)
  blob(torso,cloth,.036,.394,.116,.126,.153,.066)
  blob(torso,trim,.081,.384,.171,.022,.022,.013)
 }else{
  blob(head,ink,0,.04,-.053,.139,.124,.106)
  pole(head,ink,0,.145,0,.146,.126)
  pole(head,0x45424a,0,.095,0,.149,.018)
 }
 for(const s of [-1,1]){
  const side=s>0?'.L':'.R'
  if(woman)blob(head,cloth,s*.124,-.022,.008,.044,.152,.099)
  else{
   blob(head,skin,s*.127,-.006,0,.026,.044,.024)
   box(torso,trim,s*.058,.408,.123,.128,.055,.045).rotation.z=s*.51
  }
  const thigh=bone(hips,'Thigh'+side,.105*s,-.02)
  const shin=bone(thigh,'Shin'+side,0,-.39)
  const foot=bone(shin,'Foot'+side,0,-.39)
  pole(thigh,cloth,0,-.177,0,.102,.439)
  blob(shin,cloth,0,0,0,.098,.105,.10)
  pole(shin,cloth,0,-.188,0,.086,.39)
  pole(shin,trim,0,-.321,0,.087,.021)
  box(foot,ink,0,-.03,.046,.157,.075,.266)
  blob(foot,ink,0,.012,.042,.093,.078,.148)
  legs.push([thigh,shin,foot])
  const upper=bone(torso,'UpperArm'+side,s*.218,.38)
  const lower=bone(upper,'Forearm'+side,0,-.277)
  const hand=bone(lower,'Hand'+side,0,-.265)
  blob(upper,outfit,0,0,0,.089,.095,.094)
  pole(upper,outfit,0,-.126,0,.078,.269)
  blob(lower,outfit,0,0,0,.079,.081,.078)
  pole(lower,woman?outfit:skin,0,-.13,0,.059,.268)
  pole(lower,trim,0,woman?-.232:-.076,0,.066,.026)
  blob(hand,skin,0,-.016,.006,.058,.085,.064)
  arms.push(upper);forearms.push(lower);hands.push(hand)
  join(upper,'sleeve'+outfit);join(lower,'arm'+outfit+woman);join(hand,'hand')
  join(thigh,'leg'+cloth);join(shin,'shin'+cloth);join(foot,'shoe')
 }
 join(hips,'hips'+cloth);join(torso,'torso'+[outfit,cloth,woman]);join(head,'cap'+cloth+woman)
 const feet=legs.map((chain,i)=>walkingLeg(chain,i?1:-1))
 const up=new T.Vector3(0,1,0),normal=up.clone(),ground=new T.Quaternion()
 const gait={phase:0,mix:0,run:0,stride:0,stance:.54}
 const reach=1.34
 const {sin,cos}=Math
 const sample=(x,z)=>{
  if(!actor.surface)return 0
  const a=actor.rotation.y,k=actor.scale.y
  const d=(actor.surface(actor.position.x+k*(cos(a)*x+sin(a)*z),actor.position.z+k*(cos(a)*z-sin(a)*x))-actor.position.y)/k
  return Math.abs(d)<.2?d:0
 }
 function pose(t,walk=0,sway=t,gesture=0,bow=0,carry=false,run=0){
  const seed=(actor.life?.day?.n??actor.id)%83
  const time=sway*(.93+.014*(seed%11))+.47*seed
  const idle=1-walk,breath=sin(time*2.07),shift=sin(.82*time)+.23*sin(1.45*time)
  const wave=cos(t)*walk,relax=idle*(1-bow)
  const weight=.031*shift*relax-.036*sin(t)*walk
  hips.rotation.set(0,-.084*wave+.032*relax*shift,.045*weight)
  hips.position.set(weight,.852+.003*breath-.003*shift*shift*idle-walk*(.016+.018*cos(2*t)),0)
  gait.phase=((t/tau)%1+1)%1;gait.mix=walk;gait.run=run
  gait.stride=(reach+1.45*run)*walk;gait.stance=.54-.21*run
  const p=capture(gait,time),gain=.72*(1-bow)
  joint(hips,p,2,gain)
  hips.position.x+=p[0]*.27
  hips.position.y+=p[1]*.26
  normal.set((sample(-.16,0)-sample(.16,0))/.32,1,(sample(0,-.16)-sample(0,.16))/.32).normalize()
  ground.setFromUnitVectors(up,normal)
  const limit=Math.min(feet[0].place(hips,gait,sample,normal),feet[1].place(hips,gait,sample,normal))
  hips.position.y+=Math.min(0,limit)
  torso.rotation.set(.031+.043*walk+.012*breath+1.11*bow,.166*wave-.084*relax*shift+.096*gesture,-.85*weight)
  joint(torso,p,6,gain*(1-.6*gesture))
  head.rotation.set(0,0,0)
  joint(head,p,10,gain)
  head.express(head,actor.life)
  neck.rotation.set(-.033-.032*walk-.25*bow,.082*sin(time*.73)-.056*wave,.48*weight)
  for(let i=0;i<2;i++){
   feet[i].solve(hips,ground)
   const side=i?1:-1,arm=arms[i],talk=i?0:gesture,load=i&&carry?1:0
   const swing=cos(t+i*PI-.14)*walk,lag=sin(t+i*PI-.14)*walk
   const drift=sin(time*1.13+i)*relax
   arm.position.y=.38+.006*breath+side*.008*shift*relax+.014*talk
   arm.rotation.set(.11+.036*drift+(.39-.27*load)*swing-.37*talk-.97*bow,
    side*(.07+.16*talk),side*(.128+.018*drift+.13*load+.114*talk))
   forearms[i].rotation.set(-.32-.064*drift-.047*side+.144*load+.117*swing-.09*lag
    -talk*(.79+.22*sin(4*sway))+.085*bow,-side*(.13+.16*talk),-side*.046)
   hands[i].rotation.set(load?-.06-arm.rotation.x-forearms[i].rotation.x:.105+.055*drift+.17*talk,
    side*.092,-side*(.054+.1*talk+.15*load))
   limb(p,i,arm,forearms[i],hands[i],(.67+.17*walk)*(1-talk)*(1-load)*(1-bow))
  }
 }
 function step(distance,walk=1,sway=0,gesture=0,bow=0,carry=false,run=0){
  pose(tau*distance/(reach*actor.scale.y),walk,sway,gesture,bow,carry,run)
 }
 pose(0)
 return {actor,pose,step,torso,arms,hands,legs,head,forearms}
}
