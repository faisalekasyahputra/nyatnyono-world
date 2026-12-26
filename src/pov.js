import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {T,PI,cos,sin,group,mesh} from './kit.js'

// One cycle is two steps. The third-person rig and the near camera both use
// distance travelled, so walking against a wall doesn't animate a running loop.
export function strideCycle(){
 const {damp,lerp,smoothstep}=T.MathUtils
 const gait={phase:0,mix:0,run:0,stride:0,stance:.526,contact:false}
 let span=0
 function update(dt,speed){
  const v=Math.abs(speed),moving=v>.025
  const running=smoothstep(v,2.28,3.85)
  const length=.54+1.09*smoothstep(v,.05,2.55)+2.05*smoothstep(v,2.45,6.3)
  if(gait.mix<.01&&moving){
   span=length
   gait.phase=.25
   gait.run=running
  }
  if(moving)span=damp(span,length,12,dt)
  gait.mix=damp(gait.mix,moving?Math.min(1,v/.78):0,moving?12:15,dt)
  gait.run=damp(gait.run,running,10,dt)
  gait.stride=span*gait.mix
  // Never exceed a leg's reach as the sprint stride lengthens.
  gait.stance=Math.min(lerp(.526,.38,gait.run),.86/Math.max(1,span))
  // Accelerated guided tours cap at a plausible sprint cadence.
  const before=gait.phase
  if(moving)gait.phase=(before+dt*Math.min(1.85,v/Math.max(.54,span)))%1
  // The two heels plant at phase 0 and .5, even if a frame skips the exact instant.
  gait.contact=gait.phase<before||before<.5&&gait.phase>=.5
  return gait
 }
 return {update,reset(){span=gait.phase=gait.mix=gait.run=gait.stride=0}}
}

// A separate near pass keeps fingers clear of walls and of the map's far clip plane.
function arms(shirt){
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(60,1,.02,2)
 const light=new T.DirectionalLight(0xffead1,2.25)
 light.position.set(-.6,1,.37)
 scene.add(light,new T.HemisphereLight(0xfff6e7,0xc7907c,1.93))
 const skin=new T.MeshStandardMaterial({color:0xbe805b,roughness:.76})
 const nail=new T.MeshStandardMaterial({color:0xd89b79}),cuff=new T.MeshLambertMaterial({color:0xf5c674})
 const sphere=new T.SphereGeometry(1,16,10)
 const round=(g,c,x,y,z,w,h,d)=>mesh(g,sphere,c,x,y,z,w,h,d)
 // Model one relaxed, loosely curled hand, then mirror at the shoulder.
 const hands=[-1,1].map(side=>{
 const pivot=group(scene),hand=group(pivot)
 pivot.scale.x=side
 const arm=group(hand,0,0,0)
 arm.rotation.set(-.91,.16,.17,'YXZ')
 const cone=(color,r1,r2,start,len)=>mesh(arm,new T.CylinderGeometry(r1,r2,len,18),color,0,-start-len/2,0)
 cone(skin,.032,.055,0,.222)
 cone(shirt,.059,.076,.118,.276)
 cone(cuff,.06,.061,.126,.009)
 const palm=group(hand,0,0,0)
 palm.rotation.set(-.13,.22,.56)
 round(palm,skin,0,0,-.014,.036,.036,.052)
 round(palm,skin,.002,.006,-.059,.035,.045,.063)
 for(let i=0;i<4;i++){
 const z=-.095+.004*(i-1)**2,y=.032-i*.0185,r=.012-i*.00055
 round(palm,skin,.006,y,z+.007,r*1.53,r,r*1.84)
 round(palm,skin,-.005,y,z-.014,r,r*.91,.029).rotation.y=.48
 round(palm,skin,-.022,y-.003,z-.024,.019,r*.9,r).rotation.y=-.15
 round(palm,skin,-.031,y-.005,z-.013,r*.79,r*.83,.019)
 }
 round(palm,skin,-.022,.026,-.048,.019,.019,.039).rotation.y=.51
 round(palm,skin,-.039,.031,-.077,.014,.014,.025).rotation.x=-.41
 round(palm,nail,-.044,.042,-.084,.008,.002,.011).rotation.x=-.41
 // Merge fixed skin parts into one draw per side.
 hand.updateMatrixWorld(true)
 const parts=[]
 hand.traverse(m=>{if(m.material===skin)parts.push(m)})
 const inv=hand.matrixWorld.clone().invert()
 const shapes=parts.map(m=>m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)))
 for(const m of parts)m.removeFromParent()
 mesh(hand,mergeGeometries(shapes),skin)
 return hand
 })
 return {draw(renderer,aspect,phase,mix,run){
 if(aspect!==lens.aspect){lens.aspect=aspect;lens.updateProjectionMatrix()}
 // Keep hands inside the portrait frame and above the touch pads.
 const compact=T.MathUtils.smoothstep(aspect,.5,1.4)
 for(let i=0;i<2;i++){
 const arm=hands[i],a=phase+i*PI-.18+run*1.08
 const swing=.5-.5*cos(a),reach=swing*mix
 const drive=run*mix
 arm.scale.setScalar(.57+.31*compact)
 arm.position.set(
   aspect*(.176+.046*compact-reach*(.035+.024*drive)+.009*mix*cos(a)),
   -.41+mix*(.137-.05*compact)+reach*.082+drive*(.032+.026*swing)+.008*mix*sin(a*2-.43),
   -.46-reach*(.086+.025*drive))
 arm.rotation.set(-.18+.36*reach+.15*drive,.23-.1*reach+.07*mix*cos(a),-.12+.14*reach+.05*drive)
 }
 const auto=renderer.autoClear
 renderer.autoClear=false
 renderer.clearDepth()
 renderer.render(scene,lens)
 renderer.autoClear=auto
 }}
}

export function footsteps(shirt=new T.MeshLambertMaterial({color:0x187968}),sway=()=>true){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const cycle=strideCycle()
 let phase=0,mix=0,run=0,lastY=null,model
 const reset=()=>{cycle.reset();phase=mix=run=0;lastY=null}
 function update(camera,dt,speed){
 const gait=cycle.update(dt,speed)
 phase=gait.phase*2*PI
 mix=gait.mix
 run=gait.run
 const y=camera.position.y
 lastY=lastY===null||Math.abs(lastY-y)>1.2?y:T.MathUtils.lerp(lastY,y,1-Math.exp(-dt*16))
 camera.position.y=lastY
 if(reduce.matches||!sway()||mix<.015)return
 const amp=mix*(1+.37*run)
 camera.position.y-=.022*cos(phase*2)*amp
 camera.translateX(.019*sin(phase)*amp)
 camera.rotateZ(.006*sin(phase)*amp)
 camera.rotateX(.003*sin(phase*2-.45)*amp)
 }
 function draw(renderer,camera){
 if(mix<.08)return
 model??=arms(shirt)
 model.draw(renderer,camera.aspect,phase,mix,run)
 }
 return {update,draw,reset}
}
