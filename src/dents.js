import {T} from './kit.js'
import {panel} from './impact.js'
const {abs,max,min,sin,cos}=Math
const clamp=T.MathUtils.clamp
// Local coordinates at the panel, including the driver's hinged door.
// Rebuild from shared originals, never deform a sibling GLB instance.
function crush(mesh,offset,marks){
 const source=mesh.userData.originalPanel||mesh.geometry
 const {position:P,normal:N,uv:U,color:C}=source.attributes
 if(!P||!N)return
 if(!source.boundingBox)source.computeBoundingBox()
 const box=source.boundingBox.clone().translate(offset)
 const nearby=marks.filter(m=>box.distanceToPoint(m)<m.radius+1)
 if(!nearby.length&&!mesh.userData.originalPanel)return
 const vertices=[],normals=[],uvs=[],colors=[]
 let changed=0
 const vertex=i=>[P.getX(i)+offset.x,P.getY(i)+offset.y,P.getZ(i)+offset.z,N.getX(i),N.getY(i),N.getZ(i),
  U?.getX(i)||0,U?.getY(i)||0,C?.getX(i)??1,C?.getY(i)??1,C?.getZ(i)??1]
 function depth(m,u,v,inset){
  const r=(u*u+v*v)/(m.radius*m.radius)
  if(r>=1||inset>1.2||inset<-.19)return 0
  const fold=1-.26*Math.exp(-abs(u+.46*v)*24)-.16*sin(16*u+7*v)*cos(11*v)
  return m.depth*(1-r)**2*fold*(1-T.MathUtils.smoothstep(inset,.45,1.2))
 }
 function write([x,y,z,nx,ny,nz,u,v,r,g,b]){
  let shade=1,dx=0,dz=0
  for(const m of nearby){
   const a=(x-m.x)*m.nz-(z-m.z)*m.nx,h=(y-m.y)*1.24,k=(m.x-x)*m.nx+(m.z-z)*m.nz
   // The windscreen frame is stiffer than the grille below it.
   const stiffness=m.van&&m.nz>0?1-.87*T.MathUtils.smoothstep(y,.79,1.15):1
   const dent=depth(m,a,h,k)*stiffness
   if(!dent)continue
   // Transform the surface normal using the gradient of displacement.
   const du=(depth(m,a+.012,h,k)-depth(m,a-.012,h,k))/.024
   const dv=(depth(m,a,h+.012,k)-depth(m,a,h-.012,k))/.024
   const scale=(m.nx*nx+m.nz*nz)*stiffness
   nx+=du*m.nz*scale;ny+=dv*scale*1.24;nz-=du*m.nx*scale
   dx+=m.nx*dent;dz+=m.nz*dent
   shade*=1-.59*min(1,dent/m.depth)
   changed++
  }
  vertices.push(x-offset.x-clamp(dx,-.39,.39),y-offset.y,z-offset.z-clamp(dz,-.39,.39))
  const f=1/(Math.hypot(nx,ny,nz)||1)
  normals.push(nx*f,ny*f,nz*f);uvs.push(u,v);colors.push(r*shade,g*shade,b*shade)
 }
 // Split only long edges in the impact area. Original panels sometimes
 // contain only two triangles spanning the entire side of a coach.
 const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
 const half=(a,b)=>a.map((v,i)=>(v+b[i])*.5)
 function split(a,b,c,n){
  const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a)
  const size=max(ab,bc,ca)
  if(n<17&&size>.017&&nearby.some(m=>{
   const dx=max(0,min(a[0],b[0],c[0])-m.x,m.x-max(a[0],b[0],c[0]))
   const dy=max(0,min(a[1],b[1],c[1])-m.y,m.y-max(a[1],b[1],c[1]))
   const dz=max(0,min(a[2],b[2],c[2])-m.z,m.z-max(a[2],b[2],c[2]))
   return dx<=(m.nx?1.21:m.radius)&&dy<=m.radius&&dz<=(m.nz?1.21:m.radius)
  })){
   if(size===bc)[a,b,c]=[b,c,a]
   else if(size===ca)[a,b,c]=[c,a,b]
   const mid=half(a,b)
   split(a,mid,c,n+1);split(mid,b,c,n+1)
  }else{write(a);write(b);write(c)}
 }
 const I=source.index?.array
 for(let i=0,end=I?.length??P.count;i<end;i+=3)split(vertex(I?I[i]:i),vertex(I?I[i+1]:i+1),vertex(I?I[i+2]:i+2),0)
 if(mesh.userData.originalPanel)mesh.geometry.dispose()
 if(!changed){
  if(mesh.userData.originalPanel){
   mesh.geometry=source;mesh.material.dispose();mesh.material=mesh.userData.originalPaint
   delete mesh.userData.originalPanel;delete mesh.userData.originalPaint
  }
  return
 }
 if(!mesh.userData.originalPanel){
  mesh.userData.originalPanel=source;mesh.userData.originalPaint=mesh.material
  mesh.material=mesh.material.clone();mesh.material.vertexColors=true
 }
 const geometry=new T.BufferGeometry()
 for(const [name,values,n] of [['position',vertices,3],['normal',normals,3],['color',colors,3],['uv',uvs,2]]){
  geometry.setAttribute(name,new T.Float32BufferAttribute(values,n))
 }
 mesh.geometry=geometry
}
export function dent(b,contact,reverse=false){
 if(!b?.car||contact.force<2.05)return
 const spot=panel(b,contact,reverse)
 // A light motorcycle transfers less crushing energy to a coach.
 const power=clamp((contact.force-1.6)/11*(reverse&&contact.bike?.51:1),.05,1)
 const y=b.bus?.94:b.truck?.89:.73
 const marks=b.dents??=[]
 const prior=marks.find(p=>p.nx===spot.nx&&p.nz===spot.nz&&Math.hypot(p.x-spot.x,p.z-spot.z)<.32)
 if(prior)marks.splice(marks.indexOf(prior),1)
 const radius=max(prior?.radius||0,(b.bus?.61:.42)+power*.49)
 marks.push({...spot,van:b.kind==='l300',y,depth:min(.36,(prior?.depth||0)+.036+.245*power),radius})
 if(marks.length>7)marks.shift()
 b.model.traverse(m=>{
  if(!m.isMesh||m.isInstancedMesh||m.material.transparent||m.name==='Interior')return
  if(m.parent!==b.model&&m.parent.name!=='Pintu pengemudi')return
  const offset=m.position.clone()
  if(m.parent!==b.model)offset.add(m.parent.position)
  crush(m,offset,marks)
 })
 // Spring response is visual only, so a wheel never pushes a parked
 // vehicle through the collision envelope when the suspension settles.
 b.recoil={time:0,amplitude:power*(reverse?-.72:1),
  x:spot.nz*6/b.length,z:-spot.nx*2/b.width}
 b.level=undefined
}
