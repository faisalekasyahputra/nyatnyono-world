// Plane impulse about the centre of mass, with roll about the tyre contact line.
const {abs,min,max,sign,sin,cos,hypot,PI}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
export function impulse(v,contact,deltaV){
 const {n}=contact
 const lateral=n.x*cos(v.yaw)-n.z*sin(v.yaw)
 const arm=(contact.z-v.z)*n.x-(contact.x-v.x)*n.z
 const spin=clamp(12*arm*deltaV/(v.width**2+v.length**2),-4.4,4.4)
 const side=sign(lateral)||sign(arm)||1
 if(!v.car){
  const falls=deltaV*(.65+.35*abs(lateral))>1.35
  return {spin,angle:falls?-side*1.36:0}
 }
 const h=v.height||2
 // Higher centre of gravity lowers the energy needed to pass the tipping point.
 const lateralSpeed=abs(lateral)*deltaV
 const threshold=clamp(8.1*Math.sqrt(v.width/h),6.3,10)
 const angle=lateralSpeed>threshold?-side*(lateralSpeed>threshold*1.17?PI:PI/2):0
 return {spin,angle}
}
export function tumbleSystem(fleet,clear,align,sound,overlaps){
 const moving=new Set()
 function launch(v,c,dv){
  if(dv<1.2||v.exitLocked)return
  const {spin,angle}=impulse(v,c,dv)
  if(!angle&&abs(spin)<.2)return
  if(v.tumble){
   if(!v.tumble.angle&&angle)Object.assign(v.tumble,{angle,age:0})
   return
  }
  const duration=v.car?(abs(angle)>2?1.17:.81):.41
  v.tumble={age:0,angle,spin,duration,roll:0,landed:0}
  if(v.traffic) v.traffic.velocity=v.speed=0
  moving.add(v)
 }
 function tick(dt,sliding){
  for(const v of moving){
   const a=v.tumble
   a.age+=dt
   const t=a.age
   if(abs(a.spin)>.01){
    const yaw=v.yaw+a.spin*dt
    const p={x:v.x,z:v.z,yaw}
    if(clear(v,p)&&!fleet.some(v,w=>overlaps(v,w,.045,p))){
     v.yaw=yaw
    }
    a.spin=sign(a.spin)*max(0,abs(a.spin)-dt*(v.car?1.9:3.1))
   }
   if(a.angle){
    const f=min(1,t/a.duration)
    const recovery=ease((t-a.duration-(v.car?5:3))/(v.car?1.45:.94))
    const after=max(0,t-a.duration)
    const bounce=.09*Math.exp(-6*after)*abs(sin(17*after))
    a.roll=a.angle*(ease(f)-bounce)*(1-recovery)
    const landings=Math.floor(abs(a.angle)*ease(f)/(PI/2)+.00001)
    if((!v.car&&f===1&&!a.landed)||landings>a.landed){
     a.landed++
     sound(v.car?'metal':'bike',v,v.car?8:5)
     if(sliding.has(v))sound('slide',v,5)
    }
    if(recovery===1)a.angle=a.roll=0
   }
   align(v)
   if(!a.angle&&abs(a.spin)<=.01&&!sliding.has(v)){
    if(v.traffic)v.traffic.recoverYaw=v.yaw
    v.tumble=null
    moving.delete(v)
   }
  }
 }
 return {launch,tick}
}

// Rotate the whole assembly including occupants about its centre, then
// support it on the bottommost edge. align() has already sampled the grade.
export function onEdge(v){
 const angle=v.tumble?.roll
 if(!angle)return
 const h=v.car?v.height*.5:.51
 const half=v.car?v.width*.47:.175
 const lift=h*abs(cos(angle))+half*abs(sin(angle))
 v.node.translateY(lift)
 v.node.rotateZ(angle)
 v.node.translateY(-h)
}
