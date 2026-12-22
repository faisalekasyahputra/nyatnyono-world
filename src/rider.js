import {T,V,sin,PI} from './kit.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const smooth=T.MathUtils.smoothstep
const down=V(0,-1,0),hip=V(0,.892,0),soleHeight=.0675
const identity=new T.Quaternion()

function fingers(hand,sign){
 const parts=[]
 for(let i=0;i<4;i++){
   const x=sign*(i-1.5)*.028
   parts.push(new T.SphereGeometry(1,7,5).scale(.015,.056,.036)
     .rotateX(-.4).translate(x,.036-i*.003,.031))
 }
 parts.push(new T.SphereGeometry(1,7,5).scale(.024,.032,.052)
   .rotateY(-sign*.32).translate(-sign*.055,.012,.006))
 const grip=new T.Mesh(mergeGeometries(parts),hand.children[0].material)
 for(const part of parts)part.dispose()
 grip.visible=false
 hand.add(grip)
 return grip
}

// Solve in bike space. The palms and soles keep their own orientation, even
// though the bones that carry them rotate to face the elbow or knee.
function chain([upper,lower,end]){
 const a= -lower.position.y,b= -end.position.y
 const origin=V(),direction=V(),bend=V(),joint=V(),segment=V()
 const absolute=new T.Quaternion(),inverse=new T.Quaternion()
 const shafts=[upper,lower].flatMap(bone=>bone.children.filter(m=>m.isMesh)
   .map(mesh=>({mesh,y:mesh.position.y,h:mesh.scale.y})))
 const rest=[upper,lower,end].map(bone=>({
   bone,p:bone.position.clone(),q:bone.quaternion.clone(),scale:bone.scale.clone()
 }))
 function length(scale){
   lower.position.y=-a*scale
   end.position.set(0,-b*scale,0)
   for(const {mesh,y,h} of shafts){
     mesh.position.y=y*scale
     mesh.scale.y=h*scale
   }
 }
 function solve(body,target,pole,orientation){
   origin.copy(upper.position).applyQuaternion(body.quaternion).add(body.position)
   direction.subVectors(target,origin)
   const d=Math.max(.00001,direction.length())
   direction.divideScalar(d)
   // Allow a small extension on the outside arm at full steering lock.
   const scale=Math.max(1,d/(a+b-.002))
   length(scale)
   const along=(d*d+(a*a-b*b)*scale*scale)/(2*d)
   const height=Math.sqrt(Math.max(0,(a*scale)**2-along*along))
   bend.copy(pole).addScaledVector(direction,-direction.dot(pole)).normalize()
   joint.copy(origin).addScaledVector(direction,along).addScaledVector(bend,height)
   absolute.setFromUnitVectors(down,segment.subVectors(joint,origin).normalize())
   upper.quaternion.copy(body.quaternion).invert().multiply(absolute)
   inverse.copy(absolute).invert()
   absolute.setFromUnitVectors(down,segment.subVectors(target,joint).normalize())
   lower.quaternion.copy(inverse).multiply(absolute)
   end.quaternion.copy(absolute).invert().multiply(orientation)
 }
 function reset(){
   length(1)
   for(const {bone,p,q,scale} of rest){
     bone.position.copy(p);bone.quaternion.copy(q);bone.scale.copy(scale)
   }
 }
 return {solve,reset,end}
}

export function rider(actor){
 const {body,head,legs,arms}=actor.rig
 const torso=body.children.filter(part=>part!==arms[0][0]&&part!==arms[1][0]&&part!==legs[0][0]&&part!==legs[1][0])
 const limbs=[-1,1].map((sign,i)=>({
   sign,arm:chain(arms[i]),leg:chain(legs[i]),digits:fingers(arms[i][2],sign)
 }))
 const target=V(),pole=V(),grip=V(),offset=V()
 const bar=new T.Quaternion(),palm=new T.Quaternion()
 const neutral=V(0,1,0)
 function pose(bike,progress,side=1,steer=0,lean=0,pov=false,speed=0){
   const {seat,grips,feet}=bike
   const t=T.MathUtils.clamp(progress,0,1),s=side<0?-1:1
   const approach=smooth(t,0,.43),across=smooth(t,.39,.83),sit=smooth(t,.68,1)
   const reach=smooth(t,.04,.42),ride=smooth(t,.55,.97)
   const turn=-s*.46*sin(PI*Math.min(t/.8,1))+steer*.61*ride
   const pitch=.21*reach+(.15+.07*smooth(Math.abs(speed),0,14)+.21*Math.abs(steer))*ride
     +.055*sin(PI*across)
   const x=s*(.84-.442*approach-.398*across)+seat[0]*sit
   const y=.899-.036*sin(PI*approach)-.033*sin(PI*across)+.054*smooth(t,.63,.79)+(seat[1]+.095-.953)*sit
   const z=.025*approach+(seat[2]-.025)*smooth(t,.49,.96)
   body.rotation.set(pitch,turn,-lean*.19*ride,'YXZ')
   body.position.set(x,y,z).sub(offset.copy(hip).applyQuaternion(body.quaternion))
   head.rotation.set(-pitch*.89,steer*.28*ride-turn*.42,-lean*.32*ride)
   head.express(head,actor.pivot.life,Math.abs(speed)>4?2:undefined)
   for(const part of torso)part.visible=!pov

   bar.setFromAxisAngle(bike.axis??neutral,steer)
   const pivot=bike.pivot??offset.set(0,grips[1],grips[2])
   for(const {sign,arm,leg,digits} of limbs){
     const near=sign===s
     // Take two short steps beside the scooter, cross through its open
     // footwell with the inside foot first, then lift the supporting foot.
     const step=near?smooth(t,.205,.435):smooth(t,.015,.23)
     const lift=near?smooth(t,.63,.935):smooth(t,.39,.685)
     const start=s*.84+sign*.112
     const planted=start+(s*(near?.493:.32)-start)*step
     target.set(
       planted+(sign*feet[0]-planted)*lift,
       soleHeight+feet[1]*lift+.082*sin(PI*step)+.179*sin(PI*lift),
       .024*step+(feet[2]-.05-.024)*lift+.047*sin(PI*lift)
     )
     // Keep one shoe planted at a stop, then lift it onto the running board.
     if(near){
       const rest=smooth(t,.63,.92)*(1-smooth(Math.abs(speed),.04,1.24))
       target.x+=(s*.36-target.x)*rest
       target.y+=(soleHeight-target.y)*rest
       target.z+=(-.11-target.z)*rest
     }
     leg.solve(body,target,pole.set(sign*(.14+.25*across),0,1),identity)
     leg.end.children[0].scale.y=.078-.012*lift

     const hold=near?smooth(t,.025,.32):smooth(t,.37,.78)
     grip.set(sign*grips[0],grips[1],grips[2]).sub(pivot).applyQuaternion(bar).add(pivot)
     target.set(.315*sign,.734,.075).applyQuaternion(body.quaternion).add(body.position)
     target.lerp(grip,hold)
     target.y+=.126*sin(PI*hold)
     target.z+=.134*sin(PI*hold)
     palm.identity().slerp(bar,hold)
     arm.end.scale.set(1,1-.38*hold,1-.14*hold)
     digits.visible=hold>.65
     digits.scale.setScalar(smooth(hold,.65,1))
     arm.solve(body,target,pole.set(sign*.44,-.97,-.69),palm)
   }
 }
 function drive(b,t,pov,pull=null){
   const [sx,sy,sz]=b.seat
   const outside=b.doorX??-b.width/2,base=b.entry
   const board=smooth(t,.32,.66),slide=smooth(t,.51,.82),sit=smooth(t,.65,.86)
   const opened=pull?pull.open:smooth(t,.1,.33)*(1-smooth(t,.77,.988))*(base.swing??1)
   b.door(opened);b.cabin(pov)
   const pitch=(pull?.lean||0)+.025+.235*sin(PI*board)+(b.mpv?-.17:.091)*sit
   const turn=(pull?.turn||0)+1.06*(1-smooth(t,.43,.79))
   const tx=base.x+(outside-.095-base.x)*board+(sx-outside+.095)*slide
   // Lower into the coupe before sliding under the roof rail.
   const drop=b.mpv?smooth(t,.27,.55):sit
   const ty=.886+base.y+(.45*b.sill-base.y)*board+(sy-.886-.45*b.sill)*drop-.066*sin(PI*board)
   const tz=base.z+(b.doorZ-base.z)*board+(sz-b.doorZ)*slide
   body.rotation.set(pitch,turn,0,'YXZ')
   body.position.set(tx+(pull?.x||0),ty,tz+(pull?.z||0)).sub(offset.copy(hip).applyQuaternion(body.quaternion))
   head.rotation.set(-pitch*.85,-turn*.27+(pull?.look||0),0)
   head.express(head,actor.pivot.life,2)
   for(const part of torso)part.visible=!pov
   for(const {sign,arm,leg,digits} of limbs){
    const inside=sign>0
    const first=inside?smooth(t,.285,.49):smooth(t,.495,.67)
    const second=inside?smooth(t,.51,.72):smooth(t,.67,.83)
    const inset=(b.bus||b.sill>1)?.15:.01
    const start=base.z-sign*.105
    const tread=b.doorZ+((b.bus||b.sill>1)?.106:.32)
    target.set(base.x+(outside+inset-base.x)*first,
     soleHeight+base.y+(b.sill*((b.bus||b.sill>1)?.5:1)-base.y)*first+.125*sin(PI*first),
     start+(tread-start)*first)
    target.lerp(offset.set(sx+sign*.117,b.mpv?.29:sy-.406,sz+(b.mpv?.575:.345)),second)
    target.y+=.13*sin(PI*second)
    pole.set(1.06*(1-slide)+sign*.13,0,.42+.58*slide)
    palm.setFromEuler(footAngle.set(-.16*second,turn,0,'YXZ'))
    if(pull){
     target.x+=pull.x
     target.z+=pull.z
    }
    leg.solve(body,target,pole,palm)
    const hold=inside?smooth(t,.61,.81):smooth(t,.82,.995)
    const reach=inside?0:smooth(t,.01,.105)*(1-smooth(t,.26,.385))+
      smooth(t,.708,.806)*(1-smooth(t,.914,.999))
    target.set(sign*.307,.758,.14).applyQuaternion(body.quaternion).add(body.position)
    if(reach>0){
     const edge=b.doorZ+b.doorWidth*.5,angle=opened*(b.doorAngle??1.31)
     const grab=t>.5?b.doorWidth*.5:b.doorWidth*.78
     offset.set(outside+(t>.5?.09:-.05)-grab*sin(angle),b.sill+((b.bus||b.sill>1)?.38:.55),edge-grab*Math.cos(angle))
     target.lerp(offset,reach)
    }
    target.lerp(b.dash.hands[inside?1:0],hold)
    target.y+=.095*sin(PI*hold)
    if(pull?.driver){
     const d=pull.driver
     offset.copy(d.arms[inside?1:0][0].position)
     offset.y-=inside?.07:.16
     offset.applyQuaternion(d.body.quaternion).add(d.body.position)
     target.lerp(offset,pull.grip)
    }else if(pull){
     target.lerp(offset.set(tx+sign*.27+pull.x,ty+.43,tz+.24+pull.z),pull.grip)
    }
    // Limit reach as the door swings away, then grab the steering wheel.
    offset.copy(arms[inside?1:0][0].position).applyQuaternion(body.quaternion).add(body.position)
    target.sub(offset).clampLength(0,.571).add(offset)
    palm.identity().slerp(b.dash.palm,hold)
    arm.end.scale.set(1,1-.38*hold,1-.14*hold)
    digits.visible=hold>.65;digits.scale.setScalar(smooth(hold,.65,1))
    arm.solve(body,target,pole.set(sign*.46,-1,-.63),palm)
   }
 }
 const footAngle=new T.Euler()
 function reset(){
   for(const {arm,leg,digits} of limbs){
     arm.reset();leg.reset()
     leg.end.children[0].scale.y=.078
     digits.visible=false
   }
   for(const part of torso)part.visible=true
   body.position.set(0,0,0);body.rotation.set(0,0,0);head.rotation.set(0,0,0)
 }
 return {pose,drive,reset}
}
