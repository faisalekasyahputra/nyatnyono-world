import {T,V,PI,sin,cos} from './kit.js'
// The rig faces +Z. Solve a thigh and calf toward the ankle, keeping the
// knee forward and the shoe level independently of the torso's orientation.
export function walkingLeg([upper,lower,shoe],side){
 const thigh=-lower.position.y,calf=-shoe.position.y
 const down=V(0,-1,0),direction=V(),knee=V(),shin=V()
 const root=V(),target=V(),bend=V(),hip=V()
 const q=new T.Quaternion(),inverse=new T.Quaternion()
 const {smoothstep,lerp}=T.MathUtils
 let pitch=0,gaitMix=0
 function place(body,gait,terrain,normal){
  const {phase,mix,run,stride,stance}=gait
  gaitMix=mix
  const t=(phase+(side>0?.5:0))%1
  const contact=Math.min(1,t/stance),swing=Math.max(0,(t-stance)/(1-stance))
  const reach=stride*stance
  // During stance the foot moves backward exactly as fast as the root.
  // Early heel-off lets the trailing leg reach without stretching either bone.
  const travel=.5-contact+smoothstep(swing,0,1)
  const toeOff=lerp(.4,.72,run),strike=lerp(.19,.06,run)
  pitch=mix*(toeOff*smoothstep(contact,.61,1)*(1-smoothstep(swing,.14,.78))
   -strike*(1-smoothstep(contact,0,.27)+smoothstep(swing,.65,1)))
  let lift=sin(PI*swing)**2*mix*(.074+run*(.201+.081*cos(PI*swing)))
  // Rotate over the heel or the toe of the actual sole (.296 m long).
  // Only blend airborne ankles, leaving ground contacts to IK.
  if(gait.capture&&swing>0){
   const k=side<0?38:42,w=.48*sin(PI*swing)**2
   lift+=(Math.max(0,Math.min(.39,gait.capture[k+1]-.09))*mix-lift)*w
   pitch+=(gait.capture[k+3]*mix-pitch)*w
  }
  const end=pitch>0?.198:-.098,c=cos(pitch),s=sin(pitch)
  const push=lerp(.03,.116,run)*mix
  const recovery=sin(PI*swing)**2*(1-swing)*run*mix*.23
  const z=.044*side*(1-mix)+travel*reach+end*(1-c)+.0675*s-push-recovery
  const x=side*(.121-.024*mix+.017*lift)
  const clearance=Math.max(.0675*c+end*s,Math.hypot(.071*c,.18*s)+.044*s)
  target.set(x,clearance/normal.y+lift+terrain(x,z),z)
  root.copy(upper.position).applyQuaternion(body.quaternion).add(body.position)
  const dx=x-root.x,dz=z-root.z
  return target.y+Math.sqrt(Math.max(0,(thigh+calf-.005)**2-dx*dx-dz*dz))-root.y
 }
 function solve(body,ground){
  hip.copy(upper.position).applyQuaternion(body.quaternion).add(body.position)
  direction.subVectors(target,hip)
  const d=Math.max(.01,direction.length())
  direction.divideScalar(d)
  const along=(d*d+thigh*thigh-calf*calf)/(2*d)
  bend.set(.065*side,0,1).addScaledVector(direction,-direction.dot(bend)).normalize()
  knee.copy(direction).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,thigh*thigh-along*along)))
  shin.subVectors(target,hip).sub(knee).normalize()
  q.setFromUnitVectors(down,knee.normalize())
  upper.quaternion.copy(body.quaternion).invert().multiply(q)
  inverse.copy(q).invert()
  q.setFromUnitVectors(down,shin)
  lower.quaternion.copy(inverse).multiply(q)
  shoe.rotation.set(pitch,(.055+.072*(1-gaitMix))*side,0,'YXZ')
  shoe.quaternion.premultiply(ground).premultiply(q.invert())
 }
 return {place,solve}
}
