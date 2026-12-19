// Convert the user's specific Sketchfab pack to independent, centred metre-scale meshes.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const source=readFileSync(process.argv[2]||'C:/Users/ASUS/Downloads/pack_traffic_bussid_part_2.glb')
const offset=20+source.readUInt32LE(12)
const src=JSON.parse(source.subarray(20,offset)),bin=source.subarray(offset+8)
assert.equal(src.meshes.length,154)
assert.equal(src.asset.extras.title,'Pack Traffic BUSSID Part 2')
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const units=[
 ['HD 01',11.44,[...range(2,7),...range(114,119)]],
 ['HD 02',11.44,[...range(8,16),...range(120,125)]],
 ['HD 03',11.44,[...range(17,25),...range(126,131)]],
 ['HD 04',11.44,[...range(26,34),...range(132,137)]],
 ['SHD Doa Mertua',12.38,[...range(90,100),...range(138,145)]],
 ['SHD 01',12.38,[...range(102,112),...range(146,153)]],
 ['TransJakarta',11.8,range(80,89)],
 ...range(0,4).map(i=>['Truk '+(i+1),6,range(35+i*9,43+i*9)]),
 ['Tronton',8.3,[0]],['Kontainer',11.4,[1]]
]
assert.equal(new Set(units.flatMap(a=>a[2])).size,152)
function view(index){
 const {byteOffset=0,byteLength,byteStride}=src.bufferViews[index]

 return bin.subarray(byteOffset,byteOffset+byteLength)
}
function attr(index){
 const a=src.accessors[index],v=view(a.bufferView)
 const size={VEC3:3,VEC2:2,SCALAR:1}[a.type]
 const stride=src.bufferViews[a.bufferView].byteStride
 if(stride)assert.equal(stride,4*size)
 const type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType]
 return new T.BufferAttribute(new type(v.buffer,v.byteOffset+(a.byteOffset||0),a.count*size).slice(),size)
}
function part(i){
 const n=src.nodes[3+i*2]
 assert.equal(src.nodes[n.children[0]].mesh,i)
 const p=src.meshes[i].primitives[0]
 const g=new T.BufferGeometry()
 for(const [k,key] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0']])g.setAttribute(k,attr(p.attributes[key]))
 g.setIndex(attr(p.indices))
 const M=new T.Matrix4()
 for(const item of [src.nodes[0],src.nodes[1],n])M.multiply(new T.Matrix4().fromArray(item.matrix))
 g.applyMatrix4(M)
 if(M.determinant()<0)for(let k=0,a=g.index.array;k<a.length;k+=3)[a[k],a[k+1]]=[a[k+1],a[k]]
 return [p.material,g]
}
function save(selected,dest){
 const out={asset:{...src.asset,generator:'Nyatnyono World · BUSSID mesh assembly'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],textures:[],images:[],samplers:src.samplers,accessors:[],bufferViews:[]}
 const chunks=[],mats=new Map(),textures=new Map()
 let bytes=0
 function add(b){
 const idx=out.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:b.length})-1
 const pad=(-b.length)&3
 chunks.push(b,Buffer.alloc(pad));bytes+=b.length+pad
 return idx
 }
 function material(index){
 if(mats.has(index))return mats.get(index)
 const m=structuredClone(src.materials[index]),t=m.pbrMetallicRoughness.baseColorTexture
 if(t){
 if(!textures.has(t.index)){
 const {source,...other}=src.textures[t.index],image=src.images[source]
 const i=out.images.push({mimeType:image.mimeType,bufferView:add(view(image.bufferView))})-1
 textures.set(t.index,out.textures.push({...other,source:i})-1)
 }
 t.index=textures.get(t.index)
 }
 const id=out.materials.push(m)-1;mats.set(index,id);return id
 }
 function put(a,type,bounds){
 const array=type==='SCALAR'?Uint16Array.from(a.array):a.array
 return out.accessors.push({type,componentType:type==='SCALAR'?5123:5126,count:a.count,bufferView:add(Buffer.from(array.buffer,array.byteOffset,array.byteLength)),...bounds})-1
 }
 for(const [id,[name,length,indices]] of selected.entries()){
 const bounds=new T.Box3(),byMaterial=new Map()
 for(const i of indices){
 const [key,g]=part(i)
 g.computeBoundingBox();bounds.union(g.boundingBox)
 if(!byMaterial.has(key))byMaterial.set(key,[])
 byMaterial.get(key).push(g)
 }
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=length/size.z
 const primitives=[]
 for(const [key,parts] of byMaterial){
 const g=mergeGeometries(parts)
 g.translate(-center.x,-bounds.min.y,-center.z).scale(scale,scale,scale)
 g.computeBoundingBox()
 assert(g.attributes.position.count<65535)
 const {min,max}=g.boundingBox
 primitives.push({attributes:{POSITION:put(g.attributes.position,'VEC3',{min:min.toArray(),max:max.toArray()}),NORMAL:put(g.attributes.normal,'VEC3'),TEXCOORD_0:put(g.attributes.uv,'VEC2')},indices:put(g.index,'SCALAR'),material:material(key)})
 }
 const mesh=out.meshes.push({name,primitives})-1
 const extras={title:name,length,width:size.x*scale,height:size.y*scale}
 out.nodes.push({name,mesh,extras,translation:[(id%4)*4,0,Math.floor(id/4)*15]})
 out.scenes[0].nodes.push(id)
 console.log(name,extras.width.toFixed(2),extras.height.toFixed(2),length)
 }
 out.buffers=[{byteLength:bytes}]
 const json=Buffer.from(JSON.stringify(out)),j=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)])
 const word=(...values)=>Buffer.from(new Uint32Array(values).buffer)
 writeFileSync(dest,Buffer.concat([word(0x46546c67,2,28+j.length+bytes,j.length,0x4e4f534a),j,word(bytes,0x004e4942),...chunks]))
}
save(units,'BUSSID-Nyatnyono.glb')
save(units.slice(4,5),'Bus-Pariwisata.glb')
