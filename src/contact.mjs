// Ground-plane oriented rectangles, in metres. Vehicle meshes face local +Z.
// Use both rectangles' axes so a bike cannot slip between bumper samples.
export const bikeSize={beat:[.735,1.86],vespa:[.76,1.95],cub:[.72,1.86],pcx:[.77,2.05],drag:[.77,2.14],cafe:[.86,2.07],vario:[.72,2.06],lx:[.72,1.83]}
export function bodySize(v){
 const [w,l]=bikeSize[v.kind]||[]
 return {width:v.width??w,length:v.length??l}
}
// Signed gap along the best separating axis. Negative while the bodies intersect.
export function separation(a,b,p=a){
 const dx=b.x-p.x,dz=b.z-p.z
 const aw=a.width*.5,al=a.length*.5,bw=b.width*.5,bl=b.length*.5
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),u=Math.cos(b.yaw),v=Math.sin(b.yaw)
 const dot=Math.abs(c*u+s*v),cross=Math.abs(c*v-s*u)
 return Math.max(Math.abs(dx*c-dz*s)-aw-dot*bw-cross*bl,
  Math.abs(dx*s+dz*c)-al-cross*bw-dot*bl,
  Math.abs(dx*u-dz*v)-bw-dot*aw-cross*al,
  Math.abs(dx*v+dz*u)-bl-cross*aw-dot*al)
}
export function overlaps(a,b,gap=0,p=a){
 const dx=b.x-p.x,dz=b.z-p.z
 if(dx*dx+dz*dz>((a.width+a.length+b.width+b.length)*.5+gap*2)**2)return false
 return separation(a,b,p)<gap
}
// Whether b stops a on its way to p. Two bodies which already stand closer than
// the gap may always part or slide along each other. Without this exception a
// light touch would hold both of them forever.
export function blocks(a,b,gap,p){
 if(!overlaps(a,b,gap,p))return false
 if(!(Math.hypot(p.x-a.x,p.z-a.z)<.5))return true
 return separation(a,b,p)<separation(a,b)-1e-6
}
export function touches(person,v,r=.3){
 const dx=person.x-v.x,dz=person.z-v.z
 if(dx*dx+dz*dz>(v.length+r)**2)return false
 const c=Math.cos(v.yaw),s=Math.sin(v.yaw)
 const a=Math.max(0,Math.abs(dx*c-dz*s)-v.width/2),b=Math.max(0,Math.abs(dx*s+dz*c)-v.length/2)
 return a*a+b*b<r*r
}
// Front bumper look-ahead. Extend the body only in the direction of travel.
export function brakingZone(v,d){
 return {...v,x:v.x+Math.sin(v.yaw)*d*.5,z:v.z+Math.cos(v.yaw)*d*.5,length:v.length+d}
}
