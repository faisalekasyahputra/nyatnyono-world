import {capture,joint,limb} from './mocap.js'
import {walkingLeg} from './footwork.js'
import {T,group,PI,tau} from './kit.js'
import {bone,face} from './psx.js'
import {badan} from './tokoh.js'
import {busana,ubah} from './busana.js'
// Hand signals of a traffic guard: turns of [upper arm, forearm, hand], right then left.
const putar=(x,y=0,z=0,order='XYZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
const lurus=s=>[putar(.02,0,s*.09),putar(-.07),putar(.05)]
const ABA={
 // Straight ahead, palm towards the traffic and fingers up. The turn is shared by elbow and wrist.
 berhenti:[[putar(-1.6,-.1,0,'YXZ'),putar(-.05,.75),putar(0,-.75).multiply(putar(-1.38)).multiply(putar(0,1.5))],lurus(1)],
 siaga:[lurus(-1),lurus(1)],
 jalan:[[0,1,2].map(()=>new T.Quaternion()),lurus(1)]
}
// Left hand to the lips while the whistle changes place.
const BIBIR=[putar(-1.02,-.5,.12,'YXZ'),putar(-1.95),putar(-.1)]
const bantu=new T.Quaternion()
function mempersilakan(t){
 // A wide sweep from the side to the front, quicker inwards than back.
 const u=(t*.8)%1,k=u<.42?T.MathUtils.smoothstep(u,0,.42):1-T.MathUtils.smoothstep(u,.46,1),[a,b,c]=ABA.jalan[0]
 a.copy(putar(-1.32,-1.12+.92*k,0,'YXZ')).multiply(bantu.setFromAxisAngle(ATAS,.7))
 b.copy(putar(-.22-.98*k)).multiply(bantu.setFromAxisAngle(ATAS,-.6));c.setFromAxisAngle(ATAS,-.6)
}
const ATAS=new T.Vector3(0,1,0)
export function villager(parent,x,z,yaw,outfit,cloth,woman=false,style=0){
 const actor=group(parent,x,0,z,yaw),hips=bone(actor,'Pelvis',0,.87),torso=bone(hips,'Spine',0,.045)
 const neck=bone(torso,'Neck',0,.52),head=bone(neck,'Head',0,.131)
 const arms=[],hands=[],legs=[],forearms=[]
 for(const s of [-1,1]){
  const side=s>0?'.L':'.R'
  const thigh=bone(hips,'Thigh'+side,.105*s,-.02)
  const shin=bone(thigh,'Shin'+side,0,-.39)
  legs.push([thigh,shin,bone(shin,'Foot'+side,0,-.39)])
  const upper=bone(torso,'UpperArm'+side,s*.218,.38)
  const lower=bone(upper,'Forearm'+side,0,-.277)
  arms.push(upper);forearms.push(lower);hands.push(bone(lower,'Hand'+side,0,-.265))
 }
 const polos={outfit,cloth,woman,style}
 let siapa,look=busana(null,polos),wajah=face(head,look.muka)
 const tubuh=badan(actor,{hips,torso,neck,head,arms,forearms,hands,legs},look)
 tubuh.muka=wajah
 // Clothes follow the resident who takes over this body.
 function berdandan(){
  siapa=actor.life
  let baru=busana(siapa,polos)
  if(actor.duduk)baru=ubah(baru,'d')
  if(baru===look)return
  if(baru.muka!==look.muka){head.remove(wajah);tubuh.muka=wajah=face(head,baru.muka);wajah.visible=tubuh.tingkat<3;wajah.jarak(tubuh.tingkat)}
  tubuh.ganti(look=baru);tiup=false
 }
 const feet=legs.map((chain,i)=>walkingLeg(chain,i?1:-1))
 const up=new T.Vector3(0,1,0),normal=up.clone(),ground=new T.Quaternion()
 const gait={phase:0,mix:0,run:0,stride:0,stance:.54}
 const reach=1.34
 // aba('berhenti'|'jalan'|'siaga') holds a signal, aba() goes back to everyday movement.
 // It eases over by the clock given to pose() and step() as `sway`.
 let isyarat=null,waktu,tiup=false
 const bobot={siaga:0,jalan:0,berhenti:0}
 const aba=nama=>{isyarat=bobot[nama]==null?null:nama}
 function berisyarat(t){
  const dt=Math.max(0,Math.min(.1,t-(waktu??t)));waktu=t
  mempersilakan(t)
  for(const nama in bobot){
   bobot[nama]=T.MathUtils.clamp(bobot[nama]+(nama===isyarat?dt:-dt)/.45,0,1)
   if(!bobot[nama])continue
   const w=T.MathUtils.smoothstep(bobot[nama],0,1)
   ABA[nama].forEach((lengan,i)=>[arms[i],forearms[i],hands[i]].forEach((b,k)=>b.quaternion.slerp(lengan[k],w)))
  }
  const naik=Math.sin(PI*bobot.berhenti)
  if(naik>.01)[arms[1],forearms[1],hands[1]].forEach((b,k)=>b.quaternion.slerp(BIBIR[k],naik))
  if(tiup!==bobot.berhenti>.5){tiup=!tiup;tubuh.ganti(tiup?ubah(look,'w'):look)}
 }
 const {sin,cos}=Math
 const sample=(x,z)=>{
  if(!actor.surface)return 0
  const a=actor.rotation.y,k=actor.scale.y
  const d=(actor.surface(actor.position.x+k*(cos(a)*x+sin(a)*z),actor.position.z+k*(cos(a)*z-sin(a)*x))-actor.position.y)/k
  return Math.abs(d)<.2?d:0
 }
 function pose(t,walk=0,sway=t,gesture=0,bow=0,carry=false,run=0){
  if(actor.life!==siapa)berdandan()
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
  // Nobody stands or walks on half bent knees: rise most of the way the legs still allow.
  hips.position.y+=limit<0?limit:.9*limit*(1-run)*(1-bow)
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
  if(isyarat||waktu!=null)berisyarat(sway)
  tubuh.rok()
 }
 function step(distance,walk=1,sway=0,gesture=0,bow=0,carry=false,run=0){
  pose(tau*distance/(reach*actor.scale.y),walk,sway,gesture,bow,carry,run)
 }
 pose(0)
 actor.pose=pose
 return {actor,pose,step,aba,torso,arms,hands,legs,head,forearms,rok:tubuh.rok}
}
