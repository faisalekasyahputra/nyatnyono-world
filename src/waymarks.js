import {T,scene} from './kit.js'
import {floor} from './warga.js'

// The spacing is measured backwards from the destination, so marks stay
// anchored to the ground while the visible route shortens.
export function waymarks(){
 const geometry=new T.BufferGeometry()
 const coords=new T.BufferAttribute(new Float32Array(18*12*3),3)
 geometry.setAttribute('position',coords)
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
  color:0xffde31,side:T.DoubleSide,transparent:true,opacity:.88,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false
 }))
 mesh.frustumCulled=false;mesh.visible=false;mesh.name='Panduan rute'
 scene.add(mesh)
 const shape=[[-.48,-.25],[0,.1],[0,.31],[-.48,-.25],[0,.31],[-.48,-.04]]
 return function update(trail,length,drive,position){
  const interval=drive?6:3.8
  let index=0,skip=length%interval
  for(let i=1;i<trail.length&&index<coords.count;i++){
   const a=trail[i-1],b=trail[i],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
   if(d<.01)continue
   if(drive&&b.lastWalk)break
   while(skip<d&&index<coords.count){
    const x=a.x+dx*skip/d,z=a.z+dz*skip/d
    skip+=interval
    if(Math.hypot(x-position.x,z-position.z)<1.65)continue
    for(const sign of [-1,1])for(const [side,front] of shape){
     const p=x+(dx*front+dz*side*sign)/d,q=z+(dz*front-dx*side*sign)/d
     coords.setXYZ(index++,p,floor(p,q)+.062,q)
    }
   }
   skip-=d
  }
  mesh.visible=index>0
  if(index){coords.needsUpdate=true;geometry.setDrawRange(0,index)}
 }
}
