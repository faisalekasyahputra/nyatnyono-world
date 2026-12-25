import {T,scene,land,animate,group,pole,rod} from './kit.js'
import {centre,curve,widthAt,drains,drainAt,walls,pavement,outset} from './lebar.js'
import {localRoads} from './roadside.js'
import {lotIndex,distanceTo} from './tapak.js'
import {rock,tar} from './ziarah.js'

// Solid edges of the main road: a lip of asphalt, the black and white kerbs of
// the gate street, concrete drains and a stone wall. Each one is a cross
// section swept along the road at its measured width, and it stops wherever
// another street, a front walk or a house needs the ground.
const {hypot,max,min,ceil,floor,abs,sin,atan2}=Math
// The main road ends at the turn towards the mosque.
const finish=2860
const asphalt=0x777676,concrete=0xa9a599,coal=0x2b2a29,cream=0xe9e2cf,paving=0xb8a69a,yellow=0xe0b658

function covered(x,z,s,margin){
 for(const q of localRoads(x-margin,x+margin,z-margin,z+margin)){
  const t=min(q.length,max(0,(x-q.x)*q.dx+(z-q.z)*q.dz))
  if(q.main&&abs(q.a+(q.b-q.a)*t/q.length-s)<30)continue
  if(hypot(x-q.x-t*q.dx,z-q.z-t*q.dz)<q.half+margin)return true
 }
 return false
}
// Points along one side, out metres from the edge of the asphalt. nx, nz point
// away from the road.
function runs(from,to,side,out,pitch,free){
 const list=[],n=ceil((to-from)/pitch)
 let run=null
 for(let i=0;i<=n;i++){
  const s=from+(to-from)*i/n,a=centre(s-1.2),b=centre(s+1.2),c=centre(s)
  const l=hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l
  const p={s,nx:-side*dz,nz:side*dx,dx,dz},m=curve(s)
  const o=out(s)+max(0,(m.x-c.x)*p.nx+(m.z-c.z)*p.nz)
  p.x=c.x+p.nx*o;p.z=c.z+p.nz*o
  const last=run?.at(-1)
  // The inside of a tight bend would fold over itself.
  if(last&&(p.x-last.x)*dx+(p.z-last.z)*dz<.05)continue
  if(free&&!free(p)){run=null;continue}
  if(!run)list.push(run=[])
  run.push(p)
 }
 return list.filter(r=>r.length>1)
}
class Sweep{
 p=[];n=[];c=[];uv=[];i=[]
 quad(points,normal,color,uv){
  const k=this.p.length/3,[a,b,,d]=points
  for(const q of points){this.p.push(...q);this.n.push(...normal);this.c.push(color.r,color.g,color.b)}
  this.uv.push(...uv||[0,0,1,0,1,1,0,1])
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]
  const facing=(u[1]*v[2]-u[2]*v[1])*normal[0]+(u[2]*v[0]-u[0]*v[2])*normal[1]+(u[0]*v[1]-u[1]*v[0])*normal[2]
  this.i.push(...facing>0?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2])
 }
 // section: [away from the road, height] from the road outwards. Surfaces face
 // up, or towards the road where the section climbs.
 along(run,section,color,caps=false){
  let far=0
  const at=(q,[u,h])=>[q.x+q.nx*u,q.y+h,q.z+q.nz*u]
  for(let j=1;j<run.length;j++){
   const a=run[j-1],b=run[j],l=hypot(b.x-a.x,b.z-a.z)
   for(let k=1;k<section.length;k++){
    const [u,h]=section[k-1],[v,g]=section[k],m=hypot(v-u,g-h)
    if(m<1e-6)continue
    const up=(v-u)/m,side=-(g-h)/m,c=color(j,k,a)
    if(c)this.quad([at(a,section[k-1]),at(b,section[k-1]),at(b,section[k]),at(a,section[k])],[a.nx*side,up,a.nz*side],c,[far*.31,(u+h)*.31,(far+l)*.31,(u+h)*.31,(far+l)*.31,(v+g)*.31,far*.31,(v+g)*.31])
   }
   far+=l
  }
  if(caps)for(const [q,sign] of [[run[0],-1],[run.at(-1),1]]){
   const c=color(1,2,q),low=min(...section.map(p=>p[1])),top=section.filter(p=>p[1]>low+.01)
   const l=top[0][0],r=top.at(-1)[0],h=max(...top.map(p=>p[1]))
   this.quad([at(q,[l,low]),at(q,[r,low]),at(q,[r,h]),at(q,[l,h])],[q.dx*sign,0,q.dz*sign],c)
  }
 }
 mesh(material,name){
  const g=new T.BufferGeometry()
  g.setIndex(this.i)
  for(const [key,data,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  const m=new T.Mesh(g,material)
  m.name=name;m.receiveShadow=true;m.matrixAutoUpdate=false
  g.computeBoundingSphere();scene.add(m)
  return m
 }
}
const tint=new Map()
// Small, repeatable differences between neighbouring pieces.
function shade(hex,k,j=0){
 const id=hex+'/'+k.toFixed(2)+'/'+(j%7)
 if(!tint.has(id))tint.set(id,new T.Color(hex).multiplyScalar(k*(1+.05*sin(j%7*2.4))))
 return tint.get(id)
}

export function roadEdges({height,walks=[],polygon,collect}){
 const matt=new T.MeshLambertMaterial({vertexColors:true}),shown=[]
 const paths=new Map(),cell=(x,z)=>floor(x/16)*100003+floor(z/16)
 for(const line of walks)for(let i=1;i<line.length;i++){
  const [a,b]=[line[i-1],line[i]],n=ceil(hypot(b[0]-a[0],b[1]-a[1])/.5)||1
  for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,id=cell(x,z);(paths.get(id)||paths.set(id,[]).get(id)).push([x,z])}
 }
 const walked=(x,z,r)=>{
  for(const i of [-16,0,16])for(const j of [-16,0,16])for(const q of paths.get(cell(x+i,z+j))||[])if(hypot(q[0]-x,q[1]-z)<r)return true
  return false
 }
 const housed=(x,z,r)=>lotIndex.at(x,z,r).some(l=>distanceTo(l,x,z)<r)
 const drained=(s,side)=>drains.some(([a,b,k])=>k===side&&s>a-.5&&s<b+.5)
 const ground=run=>{for(const p of run)p.y=height(p.x,p.z);return run}

 // 1. Asphalt lies a few centimetres above its shoulder.
 const lips=new Map()
 for(const side of [-1,1])for(const run of runs(outset+2,finish,side,s=>widthAt(s)/2,1.5,p=>(p.s<pavement.from||p.s>pavement.to)&&!covered(p.x,p.z,p.s,.35)))
  for(let j=0;j<run.length-1;j+=20){
   const part=ground(run.slice(j,j+21)),id=floor(part[0].s/160)
   if(!lips.has(id))lips.set(id,new Sweep())
   lips.get(id).along(part,[[-.3,.003],[-.05,.04],[.02,.035],[.09,-.09]],(i,k)=>shade(asphalt,k===3?.55:1))
  }
 // The same grain as the asphalt on the ground, see surface() in geo.js.
 const edge=new T.MeshLambertMaterial({vertexColors:true})
 edge.onBeforeCompile=s=>{
  s.uniforms.tar={value:tar.map}
  s.vertexShader='varying vec2 flat2;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n flat2=position.xz;')
  s.fragmentShader='uniform sampler2D tar;varying vec2 flat2;\n'+s.fragmentShader.replace('#include <map_fragment>',' diffuseColor.rgb*=.32+7.2*texture2D(tar,flat2*.1549).rgb;')
 }
 edge.customProgramCacheKey=()=>'tepi-aspal'
 for(const s of lips.values())shown.push([s.mesh(edge,'Tepi aspal'),210])

 // 2. The gate street. The gate itself already has 49 m of the same kerb.
 const kerbs=new Sweep(),lamps=group(land)
 for(const side of [-1,1])for(const run of runs(pavement.from,-6.35,side,s=>widthAt(s)/2-.01,.545,p=>!covered(p.x,p.z,p.s,.4))){
  // One level for the whole section, as on the bridge.
  for(const p of run)p.y=height(p.x+p.nx*.56,p.z+p.nz*.56)
  kerbs.along(run,[[0,-.15],[0,.153],[.237,.153],[.237,.1]],j=>shade(j%2?cream:coal,1,j),true)
  kerbs.along(run,[[.237,.1125],[.79,.1125],[.79,.146],[1.1,.146],[1.1,.1125],[1.565,.1125],[1.565,-.45]],(j,k)=>shade(k>1&&k<5?yellow:paving,k===6?.7:1,j),true)
  for(let j=11;j<run.length-2;j+=23){
   const p=run[j],lamp=group(lamps,p.x+p.nx*.87,p.y,p.z+p.nz*.87)
   pole(lamp,0x292727,0,.38,0,.202,.62);pole(lamp,0x923931,0,2.05,0,.081,3.5)
   for(const h of [.64,.78,3.56,3.72])pole(lamp,0x292727,0,h,0,.15,.081)
   pole(lamp,0xffedc4,0,4.05,0,.164,.59);pole(lamp,0x923931,0,4.44,0,.305,.23,true)
  }
 }
 shown.push([Object.assign(kerbs.mesh(matt,'Kerb gapura'),{castShadow:true}),240])
 collect?.(lamps)

 // 3. Open drains. The terrain cannot have holes, so the channel is drawn first
 // and an unseen lid keeps the ground from covering it again.
 const wall=.13,bed=.44,deep=.42,lid=new T.MeshBasicMaterial({colorWrite:false})
  for(const [from,to,side] of drains)for(const run of runs(from,to,side,drainAt,1,p=>{
  const x=p.x+p.nx*.35,z=p.z+p.nz*.35
  return !covered(x,z,p.s,.55)&&!walked(x,z,1)&&!housed(x,z,.5)
 })){
  if(run.length<4)continue
  for(const p of run)p.y=max(height(p.x,p.z),height(p.x+p.nx*(2*wall+bed),p.z+p.nz*(2*wall+bed)))
  const rims=new Sweep(),inside=new Sweep(),cover=new Sweep(),w=wall+bed,all=w+wall
  rims.along(run,[[0,-.2],[0,.06],[wall,.06]],(j,k)=>shade(concrete,k===1?.85:1,j))
  rims.along(run,[[w,.06],[all,.06],[all,-.3]],j=>shade(concrete,1,j+3))
  inside.along(run,[[wall,.06],[wall,-deep],[w,-deep],[w,.06]].map(([u,h])=>[u,h]),(j,k)=>shade(k===2?0x4d4a38:concrete,k===2?.8:.5,j))
  for(const [q,sign] of [[run[0],1],[run.at(-1),-1]]){
   const at=(u,h)=>[q.x+q.nx*u,q.y+h,q.z+q.nz*u]
   inside.quad([at(wall,-deep),at(w,-deep),at(w,.06),at(wall,.06)],[q.dx*sign,0,q.dz*sign],shade(concrete,.45))
   rims.quad([at(0,-.2),at(all,-.2),at(all,.06),at(0,.06)],[-q.dx*sign,0,-q.dz*sign],shade(concrete,.9))
  }
  cover.along(run,[[wall,.05],[w,.05]],()=>shade(concrete,1))
  const channel=inside.mesh(matt,'Dasar selokan'),hidden=cover.mesh(lid,'Bukaan selokan')
  channel.renderOrder=-3;hidden.renderOrder=-2;hidden.receiveShadow=false
  shown.push([rims.mesh(matt,'Selokan'),210],[channel,85],[hidden,85])
 }

 // 4. Low stone walls behind them.
 const masonry=new Sweep(),thick=.42
 for(const [from,to,side,tall] of walls)for(const run of runs(from,to,side,s=>drained(s,side)?drainAt(s)+.95:max(widthAt(s)/2+1.25,3.2),1.6,p=>!covered(p.x+p.nx*.2,p.z+p.nz*.2,p.s,.7)&&!walked(p.x,p.z,1.1)&&!housed(p.x,p.z,.7))){
  ground(run)
  masonry.along(run,[[0,-.4],[0,tall],[thick,tall],[thick,-1.4]],(j,k)=>shade(k===2?0xb9bb9c:0xd9dcc2,1.35,j),true)
  for(let j=1;j<run.length;j++){
   const a=run[j-1],b=run[j]
   polygon?.([[a.x,a.z],[b.x,b.z],[b.x+b.nx*thick,b.z+b.nz*thick],[a.x+a.nx*thick,a.z+a.nz*thick]])
  }
 }
 if(masonry.i.length){
  const stone=new T.MeshLambertMaterial({map:rock.map,vertexColors:true})
  shown.push([Object.assign(masonry.mesh(stone,'Tembok batu'),{castShadow:true}),240])
 }

 // Only what is close enough to be seen as an edge is drawn.
 const last=new T.Vector3(1e9,0,0)
 animate.push((t,camera)=>{
  if(last.distanceToSquared(camera.position)<36)return
  last.copy(camera.position)
  for(const [m,far] of shown){const b=m.geometry.boundingSphere;m.visible=b.center.distanceTo(last)-b.radius<far}
 })
 return shown.map(([m])=>m)
}
