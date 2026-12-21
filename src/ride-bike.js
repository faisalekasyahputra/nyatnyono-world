import * as T from 'three'
import {motorcycles,makeBike,painted} from './armada.js'
import {motorMerah} from './motor.js'
import {vespa} from './garasi.js'

// The model faces +Z. Locations in metres are in the unsteered bike frame.
const mounts={
 beat:{seat:[0,.788,-.25],grips:[.278,1.027,.41],feet:[.125,.254,.118],
  pivot:[0,1.027,.42],rake:.20,radius:.269,front:.602,rear:-.602},
 vespa:{seat:[0,.794,-.25],grips:[.307,.962,.261],feet:[.134,.24,.118],
  pivot:[0,.962,.299],rake:.49,radius:.22859,front:.69309,rear:-.60512}
}

// Recover the disconnected solids of a flattened mesh. Weld only for the
// connectivity test; the actual vertices keep their UV seams and normals.
function islands(geometry){
 const pos=geometry.attributes.position,idx=geometry.index
 const ids=idx?idx.array:Uint16Array.from({length:pos.count},(_,i)=>i)
 const parent=new Uint32Array(pos.count),points=new Map()
 const p=new T.Vector3()
 function root(i){
  while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
  return i
 }
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i)
  const key=[p.x,p.y,p.z].map(v=>Math.round(v*1e5)).join('/')
  parent[i]=points.get(key)??i
  points.set(key,i)
 }
 for(let i=0;i<ids.length;i+=3){
  const a=root(ids[i])
  parent[root(ids[i+1])]=a
  parent[root(ids[i+2])]=a
 }
 const groups=new Map()
 for(const i of ids){
  const r=root(i)
  if(!groups.has(r))groups.set(r,{box:new T.Box3(),indices:[]})
  const part=groups.get(r)
  part.box.expandByPoint(p.fromBufferAttribute(pos,i))
  part.indices.push(i)
 }
 return groups.values()
}

function separate(source,classic){
 source.updateMatrixWorld(true)
 const mesh=source.getObjectByProperty('isMesh',true)
 const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
 const pos=geo.attributes.position
 const bins={body:[],handle:[],front:[],rear:[]}
 for(const {box:{min,max},indices} of islands(geo)){
  const width=Math.max(Math.abs(min.x),Math.abs(max.x))
  let part='body'
  // Retract the centre stand and side stand for the drivable version only.
  if(max.y<.25&&min.z>-.3&&max.z<.04&&(min.y<.1||classic&&max.y<.18))continue
  if(classic){
   if(width<.062&&min.y<.001){
    // The parked Vespa's rear tyre is only a half-disc. Reuse the complete
    // front wheel at the rear so no gap ever appears as it rolls.
    if(max.z<0)continue
    part='front'
   }else if(min.z>.45&&max.y<.56)part='handle'
   else if(min.y>.926)part='handle'
   else if(max.y>1){
    // Headlamp housing and leg shield share a neck ring on this mesh.
    for(let i=0;i<indices.length;i+=3){
     const a=indices[i],b=indices[i+1],c=indices[i+2]
     const high=Math.max(pos.getY(a),pos.getY(b),pos.getY(c))
     bins[high>.942?'handle':'body'].push(a,b,c)
    }
    continue
   }
  }else{
   if(width<.063&&max.y<.54&&min.z>.32)part='front'
   else if(width<.063&&max.y<.54&&max.z<-.32)part='rear'
   else if(min.y>.964||min.z>.38&&width<.12&&max.y<.66)part='handle'
  }
  bins[part].push(...indices)
 }
 function piece(name){
  // Keep only used attributes so even precise Box3 queries follow moving parts.
  const g=new T.BufferGeometry(),remap=new Map()
  g.setIndex(bins[name].map(i=>{
   if(!remap.has(i))remap.set(i,remap.size)
   return remap.get(i)
  }))
  for(const [key,attr] of Object.entries(geo.attributes)){
   const copy=new T.BufferAttribute(new attr.array.constructor(remap.size*attr.itemSize),attr.itemSize,attr.normalized)
   for(const [from,to] of remap)copy.copyAt(to,attr,from)
   g.setAttribute(key,copy)
  }
  g.computeBoundingBox();g.computeBoundingSphere()
  const m=new T.Mesh(g,mesh.material)
  m.name=name;m.castShadow=m.receiveShadow=true
  return m
 }
 const front=piece('front')
 return {body:piece('body'),handle:piece('handle'),front,rear:classic?front.clone():piece('rear')}
}

// Analogue instrument faces are shared, while the needle belongs to one bike.
const faces={}
const arc=value=>T.MathUtils.degToRad(150+value*2)
function dial(classic){
 if(faces[classic])return faces[classic]
 const c=document.createElement('canvas')
 c.width=c.height=128
 const ctx=c.getContext('2d')
 ctx.translate(64,64)
 const dark='#202628',light='#f6edd2',ink=classic?dark:light
 for(const [r,col] of [[64,classic?'#adaba2':'#383c3f'],[58,'#101315'],[55,classic?light:dark]]){
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()
 }
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold 10px Arial'
 for(let v=0;v<=120;v+=5){
  const a=arc(v),x=Math.cos(a),y=Math.sin(a)
  ctx.fillStyle=ctx.strokeStyle=v>=100?'#ef533a':ink
  ctx.lineWidth=v%20?1:3
  ctx.beginPath();ctx.moveTo(51*x,51*y);ctx.lineTo((v%20?47:43)*x,(v%20?47:43)*y);ctx.stroke()
  if(v%20===0)ctx.fillText(v,33*x,33*y)
 }
 ctx.fillStyle=ink;ctx.font='bold 11px Arial';ctx.fillText('km/h',0,21)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter
 return faces[classic]=new T.MeshBasicMaterial({map})
}
function speedometer(handle,classic){
 const gauge=new T.Group()
 gauge.name='Speedometer'
 gauge.scale.setScalar(classic?.046:.066)
 gauge.position.set(0,classic?1.044:1.065,classic?.224:.345)
 gauge.rotation.set(-.71,Math.PI,0,'YXZ')
 const rim=new T.Mesh(new T.CylinderGeometry(1,1.04,.7,20).rotateX(Math.PI/2),new T.MeshLambertMaterial({color:classic?0x641d20:0x23252a}))
 rim.position.z=-.36
 const face=new T.Mesh(new T.CircleGeometry(1,20),dial(classic))
 const needle=new T.Mesh(new T.BoxGeometry(.05,.85,.024),new T.MeshBasicMaterial({color:0xff3a22}))
 needle.geometry.translate(0,.295,.023)
 gauge.add(rim,face,needle)
 handle.add(gauge)
 return needle
}

const templates={}
export async function rideBike(kind){
 if(motorcycles[kind]){
  await painted
  return localBike(kind)
 }
 const m=mounts[kind]
 if(!m)throw new Error('Motor tidak dikenal')
 const classic=kind==='vespa'
 const parts=await (templates[kind]??=Promise.resolve(classic?vespa():motorMerah()).then(source=>separate(source,classic)))
 const model=new T.Group(),steering=new T.Group()
 model.name=classic?'Vespa':'BeAT'
 const pivot=new T.Vector3(...m.pivot),axis=new T.Vector3(0,1,-m.rake).normalize()
 const handle=parts.handle.clone()
 const needle=speedometer(handle,classic)
 steering.name='Kemudi'
 steering.position.copy(pivot);handle.position.copy(pivot).negate()
 steering.add(handle)
 model.add(parts.body.clone(),steering)
 function wheel(name,parent,z,sourceZ){
  const axle=new T.Group(),wheel=parts[name].clone()
  wheel.name=name
  axle.name=name==='front'?'Roda depan':'Roda belakang'
  axle.position.set(0,m.radius,z).sub(parent.position)
  wheel.position.set(0,-m.radius,-sourceZ)
  // Put a tread vertex at y=0 at rest on the 14-sided BeAT tyre.
  if(!classic){
   wheel.rotation.x=Math.PI/14
   wheel.position.applyQuaternion(wheel.quaternion)
  }
  axle.add(wheel);parent.add(axle)
  return axle
 }
 const front=wheel('front',steering,m.front,m.front)
 const rear=wheel('rear',model,m.rear,classic?m.front:m.rear)
 function spin(roll,steer,speed=0){
  front.rotation.x=rear.rotation.x=roll
  steering.quaternion.setFromAxisAngle(axis,steer)
  needle.rotation.z=-Math.PI*.5-arc(Math.min(120,Math.abs(speed)*3.6))
 }
 spin(0,0)
 return {model,spin,pivot,axis,seat:[...m.seat],grips:[...m.grips],feet:[...m.feet],
  wheelbase:m.front-m.rear,radius:m.radius}
}

export function localBike(kind){
 const bike=makeBike(kind)
 const needle=speedometer(bike.model.getObjectByName('Kemudi'),false)
 // Each imported handlebar has a different offset from its grips.
 const [height,depth]=({pcx:[.01,.077],cub:[.016,.09],cafe:[.001,.032],
  drag:[.128,.022],vario:[.01,-.022],lx:[.073,-.034]})[kind]
 needle.parent.position.set(0,height,depth)
 needle.parent.scale.setScalar(.046)
 const turn=bike.spin
 bike.spin=(roll,steer,speed=0)=>{
  turn(roll,steer)
  needle.rotation.z=-Math.PI*.5-arc(Math.min(120,Math.abs(speed)*3.6))
 }
 return bike
}
