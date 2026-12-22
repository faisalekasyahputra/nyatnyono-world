import * as T from 'three'
export {T}
export const {sin,cos,PI,abs,max,min,sqrt,atan2}=Math, tau=2*PI
let seed=4057
export const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
export const pick=list=>list[Math.floor(rand(0,list.length))]
export const V=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c)
export const scene=new T.Scene(), land=new T.Group(), animate=[]
// Residents, buses and their passengers add up to thousands of parts, most of them
// out of sight. Three.js recomputes all of them every frame, which is the largest
// single cost on a phone. Walk only what can be seen. A hidden branch is brought up
// to date in the frame which shows it again.
scene.matrixAutoUpdate=false
const everyNode=T.Object3D.prototype.updateMatrixWorld
function refresh(o,moved){
 // Cameras and skinned meshes keep further matrices of their own.
 if(o.updateMatrixWorld!==everyNode)return o.updateMatrixWorld(moved)
 if(o.matrixAutoUpdate)o.updateMatrix()
 if(o.matrixWorldNeedsUpdate||moved){
  o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
  o.matrixWorldNeedsUpdate=false;moved=true
 }
 for(const c of o.children)if(c.visible)refresh(c,moved);else if(moved)c.matrixWorldNeedsUpdate=true
}
scene.updateMatrixWorld=()=>{for(const c of scene.children)if(c.visible)refresh(c,false)}
export function group(parent,x=0,y=0,z=0,turn=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.rotation.y=turn;return g
}
// Lamp heads which belong to a hand-built place. Street lighting (lampu.js) makes
// them glow at dusk together with its own lamps.
export const lanterns=[]
export function lantern(g,x,y,z,{pool=true,post}={}){
 g.updateWorldMatrix(true,false)
 const at=(...p)=>{const v=g.localToWorld(V(...p));return {x:v.x,y:v.y,z:v.z}}
 lanterns.push({...at(x,y,z),pool,post:post&&at(...post)})
}
// Soft ambient occlusion is painted into a single world-aligned ground map.
export const groundMap=texture(1536,1536,(ctx,w)=>{
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,w)
 for(let j=0;j<5400;j++){
 const u=rand(0,w),v=rand(0,w),r=rand(3,57)
 const grad=ctx.createRadialGradient(u,v,0,u,v,r)
 grad.addColorStop(0,j%2?'#316b4722':'#ea902018');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(u-r,v-r,r*2,r*2)
 }
})
seed=4057
export function ao(x,z,w,d,strength=.62){
 const ctx=groundMap.image.getContext('2d')
 ctx.save();ctx.translate(768+x*8,768+z*8);ctx.scale(w*8,d*8)
 const grad=ctx.createRadialGradient(0,0,0,0,0,1)
 grad.addColorStop(0,'#182a1e');grad.addColorStop(.52,'#28312bb8');grad.addColorStop(1,'#40593b00')
 ctx.fillStyle=grad;ctx.globalAlpha=strength;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
const cube=new T.BoxGeometry(), cyl=new T.CylinderGeometry(1,1,1,9), cone=new T.ConeGeometry(1,1,9)
function pebble(detail){
 const geo=new T.IcosahedronGeometry(1,detail)
 const n=geo.attributes.normal, p=geo.attributes.position
 geo.computeVertexNormals()
 for(let i=0;i<p.count;i++){
 const v=V().fromBufferAttribute(p,i), a=V().fromBufferAttribute(n,i).lerp(v,.58).normalize()
 n.setXYZ(i,...a)
 }
 return geo
}
const ball=pebble(1), rock=pebble(0), mats=new Map()
export function mesh(g,geo,c,x=0,y=0,z=0,w=1,h=1,d=1){
 let mat=c
 if(!c.isMaterial){
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}))
 mat=mats.get(c)
 }
 const m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=m.castShadow=true;return m
}
export const box=(g,c,...p)=>mesh(g,cube,c,...p), blob=(g,c,...p)=>mesh(g,ball,c,...p), stone=(g,c,...p)=>mesh(g,rock,c,...p)
export const pole=(g,c,x,y,z,r,h,taper=false)=>mesh(g,taper?cone:cyl,c,x,y,z,r,h,r)
export function rod(g,c,a,b,r,taper=false){
 const dir=V(...b).sub(V(...a)),m=pole(g,c,...V(...a).addScaledVector(dir,.5),r,dir.length(),taper)
 m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return m
}
// Static pieces sharing a geometry use per-instance transforms and colours.
export function batch(root=land,parent=scene,cell=42){
 // Batched scenery never moves again, so its matrix is computed once.
 const place=m=>{m.updateMatrix();m.matrixAutoUpdate=false;parent.add(m)}
 root.updateMatrixWorld(true)
 const sets=new Map(),base=new T.MeshLambertMaterial()
 root.traverse(m=>{
 if(!m.isMesh)return
 const e=m.matrixWorld.elements,mat=m.material
 const key=[m.geometry.id,mat.name||mat.map||mat.vertexColors||mat.transparent||mat.isMeshBasicMaterial?mat.id:'',Math.floor(e[12]/cell),Math.floor(e[14]/cell)].join()
 if(!sets.has(key))sets.set(key,[])
 sets.get(key).push(m)
 })
 for(const parts of sets.values()){
 const m=parts[0],mat=m.material
 if(parts.length===1){m.matrixWorld.decompose(m.position,m.quaternion,m.scale);place(m);continue}
 const tint=!(mat.name||mat.map||mat.vertexColors||mat.transparent||mat.isMeshBasicMaterial)
 const inst=new T.InstancedMesh(m.geometry,tint?base:mat,parts.length)
 parts.forEach((part,i)=>{inst.setMatrixAt(i,part.matrixWorld);if(tint)inst.setColorAt(i,part.material.color)})
 inst.castShadow=m.castShadow;inst.receiveShadow=true;place(inst)
 }
 root.clear()
}
export function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const surface=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
export class Patch{
 p=[]; c=[]; uv=[]
 tri(a,b,c,color,u=[0,0],v=[1,0],w=[0,1]){
 this.p.push(...a,...b,...c);this.uv.push(...u,...v,...w)
 if(Array.isArray(color)){for(const k of color)this.c.push(...C(k))}else{const k=C(color);this.c.push(...k,...k,...k)}
 }
 quad(a,b,c,d,color,x=1,y=1,shift=0){
 this.tri(a,b,d,color,[0,0],[x,0],[shift,y]);this.tri(d,b,c,color,[shift,y],[x,0],[x-shift,y])
 }
 build(g=land,mat=surface,shadow=true){
 const geo=new T.BufferGeometry()
 for(const [key,data,size] of [['position',this.p,3],['color',this.c,3],['uv',this.uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
 geo.computeVertexNormals()
 const m=mesh(g,geo,mat);m.castShadow=shadow;return m
 }
}
export const h=z=>max(0,(22-z)*.059), road=z=>-3+7*sin(.11*z-1.2), river=x=>26-.005*x*x+1.8*sin(x*.17)
export const earth=0xa3c957, bark=0x734531, dark=0x41332c, cream=0xffedc4,trim=0xf5b657, green=0x177969
