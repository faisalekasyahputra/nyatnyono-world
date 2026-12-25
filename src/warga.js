import {capture,joint,limb} from './mocap.js'
import {walkingLeg} from './footwork.js'
import {bone,face} from './psx.js'
import {T,V,group,box,blob,pole,rod,mesh,texture,sin,cos,PI,scene,batch} from './kit.js'
import {hip,label} from './ziarah.js'
import {elevation,foundation,deckFloor} from './geo.js'
import {crossroads,shopFloor} from './umi.js'
import {stairFloor} from './tangga.js'
import {laneFloor} from './gang.js'
import {office} from './kantor.js'
import {strideCycle} from './pov.js'
import {palette} from '../registry.mjs'
const timber=0x784027,ivory=0xffefcf,green=0x115442,brass=0xe4b453,dark=0x223238,glass=0x345e60
const yaw=.05
export const hall={x:185,z:-153,y:-33.14,yaw}
export function outside(x,z){
 return {x:hall.x+x*cos(yaw)+z*sin(yaw),z:hall.z-x*sin(yaw)+z*cos(yaw)}
}
export function inside(x,z){
 x-=hall.x;z-=hall.z
 return {x:x*cos(yaw)-z*sin(yaw),z:x*sin(yaw)+z*cos(yaw)}
}
const hallTile=p=>Math.abs(p.x)<=8.36&&p.z>=-5.75&&p.z<5.75
export function tileAt(x,z,p){
 return hallTile(p)||shopFloor(x,z,null)!==null||laneFloor(x,z,null)!==null
}
export function floor(x,z){
 const p=inside(x,z),base=elevation(x,z)
 if(hallTile(p))return hall.y
 return shopFloor(x,z,laneFloor(x,z,stairFloor(x,z,deckFloor(x,z,base))))
}

export function person(parent,staff=false,backpack=true,sleepwear=false){
 const pivot=group(parent),body=bone(pivot,'Pelvis'),spine=bone(body,'Spine'),neck=bone(spine,'Neck',0,1.402),head=bone(neck,'Head',0,.138)
 const skin=0xb8754e,hair=0x231d1b,pants=staff?0x705336:0x233444
 const shirt=new T.MeshLambertMaterial({color:staff?0xcdad74:0x187968})
 shirt.name='Kemeja'
 const round=(g,c,x,y,z,r,h,s=1)=>{
 const a=mesh(g,new T.CapsuleGeometry(r,h,2,8),c,x,y,z)
 a.scale.z=s;return a
 }
 round(body,shirt,0,1.155,0,.234,.225,.64)
 box(body,shirt,0,1.04,0,.446,.3,.273)
 pole(body,skin,0,1.39,0,.087,.17)
 for(const side of [-1,1]){
 box(body,staff?0xb89869:0xffe2aa,.065*side,1.338,.128,.139,.066,.048).rotation.z=side*.5
 blob(head,skin,side*.146,.008,.012,.036,.049,.033)
 }
 face(head,staff?3:0,1.12)
 blob(head,hair,0,.067,-.043,.156,.157,.13)
 if(sleepwear){
  blob(head,hair,0,.131,-.002,.157,.087,.159)
 }else{
  pole(head,0x1d232c,0,.172,0,.174,.147).scale.z=.186
  pole(head,staff?brass:0x393d43,0,.127,0,.176,.02).scale.z=.188
 }
 for(let i=0;i<4;i++)blob(body,brass,0,1.23-i*.086,.157,.012,.012,.01)
 for(const m of [...body.children])if(m.isMesh)spine.add(m)
 const legs=[],arms=[]
 for(const i of [-1,1]){
 const side=i>0?'.L':'.R'
 const leg=bone(body,'Thigh'+side,i*.112,.892,0),knee=bone(leg,'Shin'+side,0,-.415,0)
 round(leg,pants,0,-.188,0,.109,.251)
 round(knee,pants,0,-.19,0,.091,.256)
 blob(knee,pants,0,0,.005,.099,.107,.105)
 const shoe=bone(knee,'Foot'+side,0,-.403,0)
 if(sleepwear){
  blob(shoe,skin,0,-.014,.05,.083,.058,.136)
  blob(shoe,skin,0,-.033,.137,.082,.035,.075)
 }else{
  blob(shoe,dark,0,.008,.044,.101,.075,.177)
  box(shoe,staff?dark:ivory,0,-.049,.05,.18,.037,.296)
 }
 legs.push([leg,knee,shoe])
 const upper=bone(body,'UpperArm'+side,.256*i,1.293,0),lower=bone(upper,'Forearm'+side,0,-.279,0)
 upper.rotation.z=i*.107
 round(upper,shirt,0,-.102,0,.093,.192)
 round(lower,skin,0,-.126,0,.064,.196)
 blob(lower,skin,0,0,0,.068,.071,.07)
 pole(upper,staff?0xaf8650:0xe7bc72,0,-.213,0,.098,.043)
 const hand=bone(lower,'Hand'+side,0,-.291,.019)
 blob(hand,skin,0,0,0,.068,.093,.067)
 arms.push([upper,lower,hand])
 }
 if(staff){
 box(body,dark,-.117,1.22,.153,.107,.045,.018)
 box(body,ivory,.116,1.15,.155,.089,.11,.016)
 }else if(backpack){
 for(let i of [-1,1])box(body,0x593828,i*.161,1.25,0,.054,.29,.32)
 box(body,0x7f4023,0,1.136,-.211,.409,.458,.197)
 box(body,0xb76432,0,1.105,-.257,.391,.359,.155)
 box(body,0xd18442,0,1.271,-.306,.415,.156,.105).rotation.x=.1
 box(body,0x693727,0,1.195,-.365,.05,.133,.019)
 box(body,brass,0,1.157,-.379,.057,.035,.018)
 for(let i=-2;i<=2;i++)box(body,0xf6c383,i*.068,1.011,-.343,.036,.036,.012).rotation.z=PI/4
 }
 for(const m of [...body.children])if(m.isMesh)spine.add(m)
 const cycle=strideCycle()
 const feet=legs.map((leg,i)=>walkingLeg(leg,i?1:-1))
 const hip=V(0,.892,0),offset=V()
 const normal=V(0,1,0),up=V(0,1,0),ground=new T.Quaternion()
 let lastTime=-1
 function terrain(x,z){
  if(staff)return 0
  const a=pivot.rotation.y,c=cos(a),s=sin(a),p=pivot.position
  const delta=floor(p.x+x*c+z*s,p.z+z*c-x*s)-p.y
  // Do not pull an ankle down over the edge of a landing or into a wall.
  return Math.abs(delta)>.21?0:T.MathUtils.clamp(delta,-.102,.17)
 }
 const jumpQ=new T.Quaternion(),jumpRot=new T.Euler()
 const update=(dt,t,speed=0,air=0,landing=0)=>{
 
 // Riding takes ownership of the exact same rig until dismount.
 if(t-lastTime>dt+.2)cycle.reset()
 lastTime=t
 const gait=cycle.update(dt,speed)
 const {phase,mix,run,stance}=gait
 const a=phase*PI*2,breath=sin(2.15*t),idle=1-mix
 const weight=cos(a-PI*stance)
 const swingPhase=a-.17+1.08*run
 const twist=mix*(.072+.074*run)*cos(swingPhase)
 const relax=idle*Math.sin(t*.87+(staff?1.2:0))
 const lean=.022+mix*(.045+.18*run)+.006*breath
 const sway=-weight*mix*(.032-.013*run)+relax*.032
 const bob=T.MathUtils.lerp(.839-.034*cos(2*a-.32),.818-.045*cos(2*a-2*PI*stance),run)
 const height=(.868+.002*breath-.003*relax*relax)*idle+bob*mix-.088*landing
 // Pitch around the hips instead of tipping the entire character from y=0.
 body.rotation.set(lean,-twist+.055*relax,-.58*sway,'YXZ')
 const p=capture(gait,t+(staff?1:0))
 joint(body,p,2,.65,true)
 body.position.set(sway*.72+p[0]*.32,height+p[1]*.23,0).sub(offset.copy(hip).applyQuaternion(body.quaternion))
 if(!staff){
  // Estimate the road plane beneath the stance. Sharp steps stay horizontal.
  const dx=terrain(.2,0)-terrain(-.2,0),dz=terrain(0,.2)-terrain(0,-.2)
  normal.set(Math.abs(dx)<.12?-dx/.4:0,1,Math.abs(dz)<.12?-dz/.4:0).normalize()
  ground.setFromUnitVectors(up,normal)
 }
 const limit=Math.min(feet[0].place(body,gait,terrain,normal),feet[1].place(body,gait,terrain,normal))
 body.position.y+=Math.min(0,limit)
 head.rotation.set(-.82*lean+.016*mix*sin(2*a-.55),
   (staff?.22*sin(t):.08*sin(1.41*t)*idle)+.72*twist,.28*sway)
 joint(head,p,10,.62)
 head.express(head,pivot.life,air>.4?3:run>.7?2:undefined)
 for(let i=0;i<2;i++){
  feet[i].solve(body,ground)
  const side=i?1:-1,[upper,lower,hand]=arms[i]
  const swing=cos(swingPhase+i*PI-.04)*mix
  const lag=sin(swingPhase+i*PI-.04)*mix
  const elbow=.176+idle*(.17+.08*side+.052*sin(t*1.33+i))+.17*mix+.81*run*mix-.13*swing-.055*lag
  upper.position.y=1.293+idle*(.006*breath+.008*side*relax)
  upper.rotation.set(.063+idle*(.069+.04*side+.032*sin(t*1.04+i))+.094*mix+.21*run*mix+(.385+.25*run)*swing+.014*breath,
    -side*(.032+.15*run*mix),side*(.107+.027*idle+.032*mix+.042*swing))
  lower.rotation.set(-elbow,-side*.09*mix,-side*(.04+.13*run*mix))
  hand.rotation.set(.043*lag+.092*idle,.06*side*mix,-.05*side*mix)
  limb(p,i,upper,lower,hand,.67+.17*mix)
  if(air>0){
   const [leg,knee,foot]=legs[i]
   const pose=(part,x,y,z)=>part.quaternion.slerp(jumpQ.setFromEuler(jumpRot.set(x,y,z)),air)
   pose(leg,i?-.94:-.23,0,side*.08)
   pose(knee,i?1.17:1.03,0,0)
   pose(foot,-.21,0,0)
   pose(upper,i?.6:-1.02,0,side*.48)
   pose(lower,-.82,0,0)
  }
 }
 return gait
 }
 return {pivot,update,shirt,rig:{body,head,legs,arms}}
}
export function balai(collect){
 const tree=new T.Group(),g=group(tree,hall.x,hall.y,hall.z,yaw)
 office(g);crossroads(collect)
 box(g,ivory,0,2.17,-5.04,16.43,4.34,.38)
 box(g,green,0,2.12,-4.8,6.38,4.24,.21)
 label(g,['LAYANAN WARGA'],0,2.67,-4.57,4.79,.65)
 box(g,timber,0,.53,-1.45,5.8,1.06,1.03)
 box(g,green,0,.525,-.914,5.51,.788,.055)
 box(g,0xf6c072,0,1.063,-1.45,5.99,.1,1.12)
 label(g,['PENDAFTARAN RUMAH'],0,.558,-.852,3.1,.49)
 for(let i of [-1,1]){
 box(g,dark,i*1.55,1.41,-1.34,.86,.502,.1)
 box(g,dark,i*1.55,1.21,-1.34,.16,.23,.15)
 box(g,ivory,i*.893,1.164,-1.23,.39,.11,.35)
 }
 for(let i of [-1,0,1]){
 pole(g,dark,i*3.67,3.95,1.2,.031,.77)
 blob(g,0xffce78,i*3.67,3.54,1.2,.211,.229,.211)
 }
 const flag=group(g,-10.29,0,7.156)
 pole(flag,0xcacaca,0,3.55,0,.042,7.1);blob(flag,brass,0,7.13,0,.088,.088,.088)
 for(let j=0;j<12;j++)for(let k=0;k<=1;k++)box(flag,k?ivory:0xda2726,-.09-j*.142,6.72-k*.54,.1*sin(j*.66),.158,.545,.057).rotation.y=.43*cos(j*.66)
 batch(tree,scene,100)
 const clerk=person(group(scene,hall.x,hall.y,hall.z,yaw),true)
 clerk.pivot.position.set(.81,0,-2.42)
 return clerk
}
export function model(row,x,z,mapped){
 const pad=mapped?null:foundation([[x-3,z-3],[x+3,z-3],[x+3,z+3],[x-3,z+3]])
 const g=group(scene,x,pad?pad.floor:elevation(x,z),z)
 if(!mapped){
 const h=row.lantai*3.22
 const depth=pad.floor-pad.bottom
 box(g,0x88776a,0,-depth/2,0,6,depth,6)
 box(g,palette[row.warna],0,h/2,0,6,h,6)
 hip(g,0,h+.19,0,7,7,2)
 for(let i=0;i<4;i++){
 const f=group(g,0,0,0,i*PI/2)
 box(f,timber,0,1.18,3.02,1.1,2.36,.112)
 for(let k=0;k<row.lantai;k++)for(let s of [-1,1]){
 box(f,ivory,1.75*s,1.68+3.22*k,3.03,1.32,1.55,.1)
 box(f,glass,1.75*s,1.68+3.22*k,3.09,1.13,1.33,.055)
 box(f,timber,1.75*s,1.68+3.22*k,3.14,.055,1.33,.055)
 }
 }
 }
 const y=mapped?10:row.lantai*3.22+3
 const pin=group(g,0,y,0)
 const color=row.status==='Menunggu'?0xf6be43:0x23a379
 blob(pin,color,0,0,0,.52,.52,.52)
 pole(pin,color,0,-.54,0,.384,.87,true).rotation.x=PI
 blob(pin,ivory,0,0,.429,.2,.2,.105)
 return g
}
