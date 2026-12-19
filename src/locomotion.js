// Movement on the ground plane. Keep a held side-step in world space while
// the follow camera catches up, so a held direction never causes a spin.
export function locomotion({position,canStep}){
 const {sin,cos,hypot,atan2,exp,PI}=Math
 let vx=0,vz=0,anchor=null,previous=0,relax=0
 const wrap=a=>atan2(sin(a),cos(a))
 function reset(){vx=vz=relax=0;anchor=null}
 function turn(){anchor=null;relax=1.1}
 function update({dt,u,v,run,yaw,facing,follow,street}){
  relax=Math.max(0,relax-dt)
  const n=hypot(u,v),intent=n>.13,angle=atan2(u,-v)
  if(!intent||!follow||street||relax>0||Math.abs(angle)<.06||Math.abs(wrap(angle-previous))>.65)anchor=null
  previous=angle
  const speed=intent?Math.min(1,(n-.13)/.87)*(run?6.12:2.25):0
  if(intent&&follow&&!street&&!relax&&Math.abs(angle)>=.06&&Math.abs(angle)<1.75)anchor??=yaw
  const dir=(anchor??yaw)-angle
  const damp=1-exp(-dt*(intent?13:23))
  vx+=(-sin(dir)*speed-vx)*damp;vz+=(-cos(dir)*speed-vz)*damp
  const length=hypot(vx,vz)
  if(!intent&&length<.03){vx=vz=0;return {yaw,facing,speed:0}}
  const parts=Math.max(1,Math.ceil(length*dt/.12)),sx=position.x,sz=position.z
  const dx=vx*dt/parts,dz=vz*dt/parts
  for(let i=0;i<parts;i++){
   if(canStep(position.x+dx,position.z+dz)){position.x+=dx;position.z+=dz}
   else if(canStep(position.x+dx,position.z))position.x+=dx
   else if(canStep(position.x,position.z+dz))position.z+=dz
  }
  const x=position.x-sx,z=position.z-sz,actual=hypot(x,z)/dt
  if(actual>.02){
   facing+=wrap((street?yaw+PI:atan2(x,z))-facing)*(1-exp(-dt*16))
   if(anchor!==null&&intent)yaw+=wrap(dir-yaw)*(1-exp(-dt*3.85))
  }
  return {yaw,facing,speed:actual}
 }
 return {update,turn,reset}
}
