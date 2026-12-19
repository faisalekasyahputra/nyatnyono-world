// Contact frame in the horizontal plane. +Z is the vehicle nose.
import {overlaps} from './contact.mjs'
const {sin,cos,abs,max,min,hypot}=Math
const clamp=(v,a,b)=>max(a,min(b,v))
const dot=(a,b)=>a.x*b.x+a.z*b.z
const axes=y=>[{x:cos(y),z:-sin(y)},{x:sin(y),z:cos(y)}]
const span=(v,[r,f],axis)=>(abs(dot(r,axis))*v.width+abs(dot(f,axis))*v.length)*.5
function between(a,b,p){
 const delta={x:b.x-p.x,z:b.z-p.z},A=axes(p.yaw),B=axes(b.yaw)
 let depth=Infinity,n
 for(const axis of [...A,...B]){
  const d=dot(delta,axis),penetration=span(a,A,axis)+span(b,B,axis)-abs(d)
  if(penetration>=depth)continue
  depth=penetration;n=d<0?{x:-axis.x,z:-axis.z}:axis
 }
 // Clip the incident edge to the reference face. A corner striking a
 // broad panel should leave its mark at the corner, not the panel centre.
 const t={x:n.z,z:-n.x}
 function edge(v,basis,sign){
  let lo=0,hi=0
  for(let i=0;i<2;i++){
   const h=(i?v.length:v.width)/2,along=dot(basis[i],n)*sign,u=dot(basis[i],t)*h
   if(abs(along)<.055){lo-=abs(u);hi+=abs(u)}
   else lo+=Math.sign(along)*u,hi+=Math.sign(along)*u
  }
  return [lo,hi]
 }
 const [l,r]=edge(a,A,1),[u,v]=edge(b,B,-1),off=dot(delta,t)
 const lateral=clamp((max(l,off+u)+min(r,off+v))*.5,l,r)
 const normal=span(a,A,n)
 return {x:p.x+normal*n.x+lateral*t.x,z:p.z+normal*n.z+lateral*t.z,n,other:b}
}
function stationary(b,p,hit,sign){
 const [r,f]=axes(p.yaw),w=b.width*.5,d=b.length*.5
 const points=[]
 const probe=(x,z,nx,nz)=>{
  const X=p.x+x*r.x+z*f.x,Z=p.z+x*r.z+z*f.z
  if(hit(X,Z))points.push({x:X+nx*.14,z:Z+nz*.14})
 }
 for(const s of [1,-1]){
  const m=Math.ceil(w*18),j=Math.ceil(d*18)
  for(let i=-m;i<=m;i++)probe((w-.1)*i/m,s*(d-.12),s*f.x,s*f.z)
  for(let i=-j;i<=j;i++)probe(s*(w-.1),(d-.12)*i/j,s*r.x,s*r.z)
 }
 if(!points.length)return {x:p.x+sign*f.x*d,z:p.z+sign*f.z*d,n:{x:f.x*sign,z:f.z*sign}}
 // Estimate the normal from the blocked arc around the contact patch.
 let x=0,z=0
 for(const q of points){x+=q.x;z+=q.z}
 x/=points.length;z/=points.length
 let nx=0,nz=0
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,c=cos(a),s=sin(a)
  if(hit(x+c*.38,z+s*.38)){nx+=c;nz+=s}
 }
 const len=hypot(nx,nz)
 return {x,z,n:len>.1?{x:nx/len,z:nz/len}:{x:f.x*sign,z:f.z*sign}}
}
export function impactAt(b,p,speed,fleet,hit){
 let target
 fleet.some(b,v=>{
  if(!overlaps(b,v,.045,p))return false
  target=v;return true
 })
 const c=target?between(b,target,p):stationary(b,p,hit,Math.sign(speed))
 const ahead=axes(b.yaw)[1],other=target?axes(target.yaw)[1]:ahead
 const relative=speed*dot(ahead,c.n)-(target?.speed??target?.velocity??0)*dot(other,c.n)
 const side=dot(axes(b.yaw)[0],c.n)
 return {...c,speed,side,bike:!b.car,force:max(abs(speed)*.15,relative),scrape:abs(speed)*abs(side)}
}
export function panel(b,c,reverse=false){
 const [r,f]=axes(b.yaw)
 const delta={x:c.x-b.x,z:c.z-b.z},s=reverse?-1:1
 const w=b.width*.5,d=b.length*.5
 let x=clamp(dot(r,delta),-w,w),z=clamp(dot(f,delta),-d,d)
 const lateral=w-abs(x),end=d-abs(z)
 const flank=lateral<end||lateral===end&&abs(dot(r,c.n))>.69
 const nx=flank?Math.sign(x||s*dot(r,c.n)):0,nz=flank?0:Math.sign(z||s*dot(f,c.n))
 if(flank)x=nx*w
 else z=nz*d
 return {x,z,nx,nz}
}
