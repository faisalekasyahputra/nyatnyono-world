import * as T from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
const file=readFileSync('qa/mocap/Xbot.glb')
const end=20+file.readUInt32LE(12)
const {nodes,animations,accessors,bufferViews}=JSON.parse(file.subarray(20,end))
function array(index){
 const a=accessors[index],v=bufferViews[a.bufferView]
 if(a.componentType!==5126||v.byteStride)throw Error('Unexpected layout')
 return new Float32Array(file.buffer,file.byteOffset+end+8+v.byteOffset+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))
}
const joints={},objects=nodes.map(n=>{
 const b=new T.Bone()
 joints[n.name.replace('mixamorig:','')]=b
 if(n.translation)b.position.fromArray(n.translation)
 if(n.rotation)b.quaternion.fromArray(n.rotation)
 if(n.scale)b.scale.fromArray(n.scale)
 return b
})
nodes.forEach((n,i)=>n.children?.forEach(j=>objects[i].add(objects[j])))
const point=k=>joints[k].getWorldPosition(new T.Vector3())
const quat=k=>joints[k].getWorldQuaternion(new T.Quaternion())
function sample(a,i){
 for(const {sampler,target} of a.channels){
 const s=a.samplers[sampler],values=array(s.output)
 const key={rotation:'quaternion',translation:'position',scale:'scale'}[target.path]
 const prop=objects[target.node][key]
 prop.fromArray(values,Math.min(i,accessors[s.output].count-1)*(key==='quaternion'?4:3))
 }
 joints.Armature.updateMatrixWorld()
}
const clips=animations.filter(a=>['idle','walk','run','agree','headShake'].includes(a.name))
// Mixamo Xbot: right-handed, Y up, +Z forward. Armature scale .01.
// Collapse spine/shoulder and neck chains in world space before localizing.
const relative=(a,b)=>a.clone().invert().multiply(b).normalize()
const packed=[],metadata={}
for(const name of ['idle','walk','run','agree','headShake']){
 const a=clips.find(c=>c.name===name),times=array(a.samplers[0].input)
 const rows=[],contacts=[]
 for(let i=0;i<times.length;i++){
  sample(a,i)
  const pelvis=quat('Hips'),chest=quat('Spine2'),hip=point('Hips')
  const row=[hip.x,hip.y,...pelvis.toArray(),...relative(pelvis,chest).toArray(),...relative(chest,quat('Head')).toArray()]
  for(const side of ['Right','Left']){
   // Source arms extend along +/- X, target arms along -Y.
   const rest=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),side==='Left'?Math.PI/2:-Math.PI/2)
   let parent=chest
   for(const key of ['Arm','ForeArm','Hand']){
    const world=quat(side+key).multiply(rest)
    row.push(...relative(parent,world).toArray())
    parent=world
   }
  }
  for(const side of ['Right','Left']){
   const foot=point(side+'Foot'),toe=point(side+'ToeBase')
   const pitch=new T.Euler().setFromQuaternion(quat(side+'Foot'),'YXZ').x
   row.push(foot.x-hip.x,foot.y,foot.z-hip.z,pitch)
   if(side==='Left'&&Math.min(foot.y-.089,toe.y)<.014)contacts.push(i)
  }
  if(row.length!==46||!row.every(Number.isFinite))throw Error('Invalid sample')
  rows.push(row)
 }
 metadata[name]={at:packed.length/46,count:rows.length,duration:+times.at(-1).toFixed(6)}
 console.log(name,metadata[name], 'left support',contacts[0],contacts.at(-1),'root travel',point('Hips').z)
 // Recenter horizontal drift. Keep only the bounce about mean hip height.
 for(const k of [0,1]){
  const mean=rows.reduce((s,r)=>s+r[k],0)/rows.length
  for(const r of rows)r[k]-=mean
 }
 for(const row of rows)packed.push(...row.map(x=>Math.round(x*10000)))
}
writeFileSync('src/retarget.bin',Buffer.from(new Int16Array(packed).buffer))
writeFileSync('src/retarget.json',JSON.stringify(metadata))
