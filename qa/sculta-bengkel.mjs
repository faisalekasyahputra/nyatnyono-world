// Sculta is the source of every solid and its smoothed vertex normals.
// Pack the scene by moving part for the game. glTF is Y up and forward is +Z.
import {spawnSync} from 'node:child_process'
import {Matrix3,Matrix4,Quaternion,Vector3} from 'three'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const tmp='qa/tmp-route/sculta'
mkdirSync(tmp,{recursive:true})
const json={asset:{version:'2.0',generator:'Sculta-Pipe / bengkel Nyatnyono'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[{}],
 materials:[{name:'Cat, livery dan komponen',doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},roughnessFactor:.72,metallicFactor:0}}],
 images:[{mimeType:'image/jpeg',bufferView:0}],textures:[{source:0}]}
const chunks=[]
let length=0
function block(buffer,target){
 const index=json.bufferViews.push({buffer:0,byteOffset:length,byteLength:buffer.length,target})-1
 const pad=(4-buffer.length%4)%4
 chunks.push(buffer,Buffer.alloc(pad));length+=buffer.length+pad
 return index
}
block(readFileSync('src/materials/armada.jpg'))
function accessor(values,n,Type,componentType,normalized,position=false){
 const data=Type.from(values)
 let bytes=Buffer.from(data.buffer)
 if(n===3&&Type.BYTES_PER_ELEMENT===1){
  const packed=Buffer.alloc(data.length*4/3)
  for(let i=0;i<data.length/3;i++)bytes.copy(packed,i*4,i*3,i*3+3)
  bytes=packed
 }
 const bufferView=block(bytes,n===1?34963:34962)
 if(n===3&&Type.BYTES_PER_ELEMENT===1)json.bufferViews[bufferView].byteStride=4
 const obj={bufferView,componentType,normalized,count:data.length/n,type:n===1?'SCALAR':'VEC'+n}
 if(position){
  obj.min=[Infinity,Infinity,Infinity];obj.max=obj.min.map(x=>-x)
  data.forEach((x,i)=>{const j=i%3;obj.min[j]=Math.min(obj.min[j],x);obj.max[j]=Math.max(obj.max[j],x)})
 }
 return json.accessors.push(obj)-1
}
function combine(name,{p,n,c,u,f}){
 const attributes={POSITION:accessor(p,3,Float32Array,5126,undefined,true),NORMAL:accessor(n,3,Int8Array,5120,true),
  TEXCOORD_0:accessor(u,2,Uint16Array,5123,true),COLOR_0:accessor(c,3,Uint8Array,5121,true)}
 if(p.length/3>65535)throw Error('Too many vertices '+name)
 const indices=accessor(f,1,Uint16Array,5123)
 return json.meshes.push({name,primitives:[{attributes,indices,material:0}]})-1
}
function readScene(file){
 const buf=readFileSync(file)
 const end=20+buf.readUInt32LE(12),g=JSON.parse(buf.subarray(20,end))
 function extract(index){
  const a=g.accessors[index],v=g.bufferViews[a.bufferView]
  const bytes=buf.subarray(end+8+(v.byteOffset||0)+(a.byteOffset||0))
  const Type=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
  return new Type(bytes.buffer,bytes.byteOffset,a.count*(a.type==='VEC3'?3:1))
 }
 return g.nodes.filter(n=>n.mesh!=null).map(node=>{
  const prim=g.meshes[node.mesh].primitives[0]
  const p=extract(prim.attributes.POSITION).slice(),n=extract(prim.attributes.NORMAL).slice()
  const m=node.matrix?new Matrix4().fromArray(node.matrix):new Matrix4().compose(
   new Vector3(...(node.translation||[])),new Quaternion(...(node.rotation||[])),new Vector3(...(node.scale||[1,1,1])))
  const normal=new Matrix3().getNormalMatrix(m),v=new Vector3()
  for(let i=0;i<p.length;i+=3){
   v.fromArray(p,i).applyMatrix4(m).toArray(p,i)
   v.fromArray(n,i).applyNormalMatrix(normal).toArray(n,i)
  }
  return {name:node.name,p,n,f:extract(prim.indices)}
 })
}
const fmt=v=>Array.isArray(v)?'('+v.map(fmt).join(',')+')':Number(v.toFixed(6)),list=pts=>'['+pts.map(fmt).join(',')+']'
export function workshop(kind){
 const src=[],parts=new Map()
 let group='body'
 const rig=g=>group=g
 function emit(shader,code,smooth=44){
  const name=group+'_'+src.length
  parts.set(name,{group,shader})
  src.push(name+' = '+code+' | smooth('+smooth+')')
 }
 function box(m,at,size,b=0,rotation=[0,0,0]){
  emit(m,'box'+fmt(size)+(b?' | bevel(all,'+b+',segs=1)':'')+' | rot'+fmt(rotation)+' | move'+fmt(at),32)
 }
 function rod(m,a,b,r,s=8){
  emit(m,'tube('+list([a,b])+',r='+r+',segs='+s+')',52)
 }
 function tube(m,path,r,s=7){
  emit(m,'tube('+list(path)+',r='+r+',segs='+s+')',49)
 }
 function ring(m,at,r,t,n=24,k=6){
  emit(m,'torus('+r+','+t+',segs='+n+',rings='+k+') | rot(0,90,0) | move'+fmt(at),68)
 }
 function loft(m,frames,angle=53,ops=''){
  emit(m,'loft(['+frames.map(([z,pts])=>'('+fmt(z)+','+list(pts)+')').join(',')+'])'+ops,angle)
 }
 // Octagonal transverse sections let both the upper and lower radii vary.
 function hull(m,rows,angle,ops){
  loft(m,rows.map(([z,y,h,w,t=.67,b=.61,waist=.68])=>{
   const a=y+(h-y)*.23,c=y+(h-y)*waist
   return [z,[[-w*b,y],[w*b,y],[w,a],[w,c],[w*t,h],[-w*t,h],[-w,c],[-w,a]]]
  }),angle,ops)
 }
 function panel(m,rows,t=.005){
  emit(m,'sheet(['+rows.map(list).join(',')+'],t='+t+')',48)
 }
 function finish(spec){
  const file=tmp+'/'+kind
  writeFileSync(file+'.sculta',src.join('\n')+'\n')
  const r=spawnSync('sculta',['eval','--strict','--scene','--out',file+'.glb',file+'.sculta'],{encoding:'utf8',maxBuffer:8000000})
  if(r.status!==0){
   const why=r.stderr+' '+r.stdout
   console.error(why.slice(0,540),src[Number(why.match(/line (\d+)/)?.[1])-1])
   throw Error(kind+' failed Sculta validation')
  }
  const objects=readScene(file+'.glb')
  if(objects.length!==parts.size)throw Error(kind+' missing geometry '+objects.length+' / '+parts.size)
  const meshes={}
  for(const obj of objects){
   const {group,shader}=parts.get(obj.name)
   const [id,tint=0xffffff,projection='side']=typeof shader==='number'?[shader]:shader
   const mesh=meshes[group]??={p:[],u:[],n:[],c:[],f:[]}
   const base=mesh.p.length/3
   const low=[Infinity,Infinity,Infinity],high=low.map(v=>-v)
   const axes=[2,0,1],pos=[]
   for(let i=0;i<obj.p.length;i+=3){
    const q=[obj.p[i],-obj.p[i+2],obj.p[i+1]]
    pos.push(q)
    for(const j of axes){low[j]=Math.min(low[j],q[j]);high[j]=Math.max(high[j],q[j])}
   }
   const rgb=[16,8,0].map(s=>Math.round(255*((tint>>s&255)/255)**2.2))
   for(const [i,q] of pos.entries()){
    const norm=j=>(q[j]-low[j])/Math.max(.00001,high[j]-low[j])
    let u=projection==='side'?norm(2):norm(0),v=projection==='top'?norm(2):norm(1)
    if(projection==='flip')u=1-u
    if(projection==='left')u=1-norm(2)
    if(projection==='flat'){u=.49;v=.42}
    mesh.u.push(Math.round((id%4+.036+.928*u)*16383),Math.round((Math.floor(id/4)+.036+.928*(1-v))*16383))
    mesh.p.push(...q)
    mesh.n.push(...[obj.n[i*3],-obj.n[i*3+2],obj.n[i*3+1]].map(v=>Math.round(v*127)))
    mesh.c.push(...rgb)
   }
   for(const i of obj.f)mesh.f.push(i+base)
  }
  const children=[]
  for(const [name,m] of Object.entries(meshes)){
   const mesh=combine(kind+'_'+name,m)
   const axle=name.startsWith('front')?spec.front:name.startsWith('rear')?spec.rear:null
   const translation=axle==null?undefined:[spec.track?(name.endsWith('L')?1:-1)*spec.track:0,spec.radius,axle]
   children.push(json.nodes.push({name:kind+'_'+name,mesh,translation})-1)
  }
  const offset=({aerox:-1.16,supra:-.4,rxking:.4,mio:1.16,veloz:2.72,innova:-2.72})[kind]
  json.scenes[0].nodes.push(json.nodes.push({name:kind,children,extras:spec,translation:[offset,0,0]})-1)
  console.log(kind,objects.length,'solids',Object.values(meshes).reduce((s,m)=>s+m.f.length/3,0),'triangles')
 }
 return {rig,box,rod,tube,ring,hull,panel,loft,emit,finish}
}
export function exportFleet(){
 json.buffers[0].byteLength=length
 const text=Buffer.from(JSON.stringify(json)),head=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)])
 const u32=(...values)=>Buffer.from(new Uint32Array(values).buffer)
 const file=Buffer.concat([u32(0x46546c67,2,length+head.length+28,head.length,0x4e4f534a),head,u32(length,0x004e4942),...chunks])
 writeFileSync(tmp+'/armada.glb',file)
 const result=spawnSync('ffmpeg',['-loglevel','error','-y','-i','src/materials/armada.jpg','-i','src/materials/panel.jpg',
  '-filter_complex','hstack=inputs=2','-q:v','2',tmp+'/diffuse.jpg'],{encoding:'utf8'})
 if(result.status!==0)throw Error(result.error||result.stderr)
}
