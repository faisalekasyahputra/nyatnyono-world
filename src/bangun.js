import {T,V,PI,mesh} from './kit.js'
import {person} from './warga.js'
import {portrait} from './psx.js'

const {smoothstep,lerp,clamp}=T.MathUtils
export const wakeDuration=4.85
const half=PI/2

// A few rows of vertices let the batik fold towards the footboard as
// the knees come up. The edges stay in contact with the bedspread.
function quilt(scene,b,material){
 const cols=24,rows=16
 const geo=new T.PlaneGeometry(1,1,cols,rows)
 const {position,uv}=geo.attributes
 for(let i=0;i<uv.count;i++)uv.setXY(i,(.025+.95*uv.getX(i))/4,(2.025+.95*uv.getY(i))/4)
 const cloth=mesh(scene,geo,material)
 cloth.frustumCulled=false
 let previous
 return fold=>{
  if(previous===fold)return
  previous=fold
  for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++){
   const u=i/cols,v=j/rows,x=(u-.5)*2.058
   const z=lerp(-2.19+1.15*fold,-.735,v)
   const side=1-smoothstep(Math.abs(x-.32),.225,.68)
   const height=(.308+.022*Math.cos(7*v))*(1-fold)*side*(1-smoothstep(z,-1.27,-.91))
   const trim=Math.sin(PI*u)
   const crease=.018*Math.cos(u*34+v*5)+.014*Math.cos(13*v+u*5)+.055*fold*Math.cos(v*24)
   position.setXYZ(k,b+x,.825+height+.08*fold+trim*crease,z)
  }
  position.needsUpdate=true;geo.computeVertexNormals()
 }
}

// Two-link solution in the character's sagittal plane. Once the feet
// touch the floor the ankles stay planted as the pelvis rises over them.
function standLeg(hip,ankle){
 const a=.415,b=.403,down=hip.y-.071,forward=ankle-hip.x
 const d=clamp(Math.hypot(down,forward),.01,a+b)
 const bend=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1))
 const thigh=-Math.atan2(forward,down)-Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend))
 return [thigh,bend]
}

export function morning(scene,b,paint,shade){
 const {pivot,shirt,rig}=person(scene,false,false,true)
 const {body,head,arms,legs}=rig
 const face=head.getObjectByName('Wajah · PSX'),frames=portrait(0).tiles
 const cover=quilt(scene,b,paint)
 const hip=V(0,.892,0),offset=V()
 const shadow=mesh(scene,new T.PlaneGeometry(),shade,0,0,0,1,1,1)
 shadow.rotation.x=-half
 const feetShadow=mesh(scene,shadow.geometry,shade,b+1.57,.021,-1.83,.95,.75,1)
 feetShadow.rotation.x=-half
 pivot.name='Pemain · Bangun tidur'
 return function pose(shot,camera,color){
  const active=shot!=null
  pivot.visible=shadow.visible=feetShadow.visible=active
  if(!active){cover(1);return false}
  const t=Math.max(0,shot),s=(a,b)=>smoothstep(t,a,b)
  const breath=.008*Math.sin(shot*2.05),blink=t<.26||t>.53&&t<.69||t>1.82&&t<2.14||t>3.49&&t<3.61
  const lift=s(.32,1.49),stretch=s(1.31,1.93)-s(2.05,2.65)
  const turn=s(2.26,3.28),slide=s(2.46,3.59),lower=s(2.83,3.6)
  const lean=s(3.16,3.87)-s(3.87,4.45),stand=s(3.56,4.47)
  const reach=s(.24,.83)-s(.87,1.45),rest=1-s(.29,.8)
  const tuck=s(.2,.64)-s(.71,1.55)
  const tilt=-half*(1-lift)+.12*lift-.11*stretch+.43*lean-.1*stand+breath
  const yaw=half*turn
  pivot.rotation.y=yaw
  pivot.position.set(b+.32+.12*lift+.70*slide+.43*stand,
    .933-.035*lift+.035*turn-.161*s(3.27,3.85)+.112*s(3.9,4.49),
    -2.14+.12*lift+.19*turn)
  body.rotation.set(tilt,.06*reach-.095*stretch,0,'YXZ')
  body.position.copy(offset.copy(hip).applyQuaternion(body.quaternion)).negate()
  head.rotation.set(.146+.32*tuck-.244*stretch+.11*turn-.2*stand,
   .21-.19*lift+.35*s(2.08,2.67)-.36*s(2.67,3.55),.055*Math.sin(shot*1.6))
  face.geometry=frames[(stretch>.62?60:0)+(blink?8:t<.87?4:0)+(stretch>.62?2:0)]
  shirt.color.copy(color)
  cover(s(.5,1.55))
  for(let i=0;i<2;i++){
   const sign=i?1:-1
   const [thigh,shin,foot]=legs[i]
   const [upper,forearm,hand]=arms[i]
   const swing=s(2.4+i*.13,3.36+i*.13)
   const [plant,bend]=standLeg(pivot.position,b+1.59+sign*.022)
   const angle=lerp(-half-.13+.105*lift,plant,lower)
   const knee=lerp(.26-.16*lift,bend,lower)
   thigh.rotation.set(angle-tilt,0,sign*.047*(1-lower),'XYZ')
   shin.rotation.x=knee
   foot.rotation.x=lerp(-.63,0,swing)-angle-knee
   // Arms start alongside the body, reach forwards, stretch, then brace
   // on the mattress while the legs swing down over its edge.
   upper.rotation.set(-.11-.27*rest-.99*reach+.32*slide-.48*stand-.44*lean-.045*stretch,
    -sign*.05,sign*(.15+.09*reach+(2.48+i*.16)*stretch+.18*turn-.20*stand),'ZXY')
   forearm.rotation.set(-.42-.28*rest-.29*reach+.18*stretch+.18*turn,-sign*.069,-sign*(.12+.71*rest))
   hand.rotation.set(.06,.05*sign,-.12*sign)
  }
  shadow.position.set(pivot.position.x,.792,-2.32+.49*turn)
  shadow.scale.set(1.35-.44*stand,2.65-1.51*lift,1)
  feetShadow.scale.set(.98*lower,.81*lower,1)
  const portrait=camera.aspect<1,pan=s(0,4.6)
  const fov=portrait?74:48
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  camera.position.set(-4.69+1.12*pan,2.27-.58*pan,-.28+.52*pan)
  camera.lookAt(b+.29+1.12*slide,.97+.28*lift+.1*stretch-.36*lower+.08*stand,-2.16+.32*turn)
  return true
 }
}
