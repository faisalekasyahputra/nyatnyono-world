// Pack Blender triangle streams into a shared, meshopt-compressed GLB.
import {splitPanel} from './panel.mjs'
import {MeshoptEncoder as enc,MeshoptSimplifier as sim} from './tmp-route/node_modules/meshoptimizer/index.js'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
await Promise.all([enc.ready,sim.ready])
const ext='EXT_meshopt_compression'
const g={asset:{version:'2.0'},extensionsUsed:[ext],extensionsRequired:[ext],scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],images:[],textures:[],accessors:[],bufferViews:[],buffers:[{}, {extensions:{[ext]:{fallback:true}}}]}
let length=0,decoded=0
const chunks=[],plain=[]
function add(b){
 const offset=length,n=(4-b.length%4)%4
 chunks.push(b,Buffer.alloc(n));length+=b.length+n
 return {buffer:0,byteOffset:offset,byteLength:b.length}
}
function access(data,type,componentType,stride,count,mode='ATTRIBUTES',etc={}){
 const bytes=enc.encodeGltfBuffer(new Uint8Array(data.buffer),count,stride,mode,0)
 const view={buffer:1,byteOffset:decoded,byteLength:data.byteLength,extensions:{[ext]:{...add(bytes),mode,byteStride:stride,count}}}
 if(mode==='ATTRIBUTES')view.byteStride=stride
 plain.push(Buffer.from(data.buffer),Buffer.alloc((4-data.byteLength%4)%4))
 decoded+=Math.ceil(data.byteLength/4)*4
 return g.accessors.push({bufferView:g.bufferViews.push(view)-1,type,componentType,count,...etc})-1
}
function partIsCabin(name,material,a,start,end){
 if(material==='Material.005'||name==='69'||name==='74')return true
 if(material==='Material.003')return false
 for(let i=start;i<end;i+=11)if(Math.abs(a[i])>.79||Math.abs(a[i+2])>.9||a[i+1]>1.116)return false
 return true
}
const rawParts=[]
function pack(name,source,center,target,material,far=false,protectedCount=0,panelCount=0){
 const vertices=new Map(),idx=new Uint32Array(source.length/11)
 const pos=[],others=[]
 for(let j=0,i=0;j<source.length;j+=11,i++){
  const v=source.subarray(j,j+11)
  const key=v.join('/')
  let n=vertices.get(key)
  if(n===undefined){
   n=vertices.size;vertices.set(key,n)
   for(let a=0;a<3;a++)pos.push(v[a]-center[a])
   for(let a=3;a<11;a++)others.push(v[a])
  }
  idx[i]=n
 }
 const p=Float32Array.from(pos),attr=Float32Array.from(others)
 const shell=/^(kuhl|a90|rz)_(body|driver|exit|driverGlass|exitGlass)$/.test(name)
 // Simplify mechanical parts separately. Otherwise the many small metal
 // fittings use up the triangle budget at the expense of broad, glossy panels.
 const boundary=idx.length-panelCount,regular=boundary-protectedCount
 const detail=idx.subarray(0,regular)
 let ids=detail.length<=target*3?detail:sim.simplifyWithAttributes(detail,p,3,attr,8,
  [.022,.022,.022,.048,.048,.023,.023,.023],null,target*3,far?.019:shell?.0018:.008,
  far?['Permissive','Prune']:shell?['Permissive','LockBorder','RegularizeLight']:['Permissive','RegularizeLight'])[0]
 if(protectedCount||panelCount){
  const skin=idx.subarray(boundary)
  const bike=name.startsWith('pcx_')
  const limit=bike?(name==='pcx_fork'?5100:37500):39000
  // Lock panel borders, including the matching cuts along the moving doors.
  const reduced=skin.length<=limit*3?skin:sim.simplifyWithAttributes(skin,p,3,attr,8,
   [.07,.07,.07,.048,.048,.023,.023,.023],null,limit*3,bike?.0006:.00038,
   ['LockBorder','RegularizeLight'])[0]
  const merged=new Uint32Array(ids.length+protectedCount+reduced.length)
  merged.set(ids);merged.set(idx.subarray(regular,boundary),ids.length)
  merged.set(reduced,ids.length+protectedCount)
  ids=merged
 }
 if(!far){
  const stream=new Float32Array(ids.length*11)
  for(let i=0;i<ids.length;i++){
   const j=ids[i]
   for(let a=0;a<3;a++)stream[11*i+a]=p[3*j+a]+center[a]
   for(let a=0;a<8;a++)stream[11*i+a+3]=attr[8*j+a]
  }
  rawParts.push(stream)
 }
 const [map,n]=enc.reorderMesh(ids,true,true)
 if(!n)throw Error(name+' vertices '+n)
 const points=new Float32Array(n*3),norm=new Int8Array(n*4),uv=new Uint16Array(n*2),col=new Uint8Array(n*4)
 const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
 for(let i=0;i<map.length;i++){
  const v=map[i];if(v>=n)continue
  for(let j=0;j<3;j++){
   const x=points[v*3+j]=Math.round(p[i*3+j]*4096)/4096
   min[j]=Math.min(min[j],x);max[j]=Math.max(max[j],x)
   norm[v*4+j]=Math.round(attr[i*8+j]*127)
   col[v*4+j]=Math.round(attr[i*8+5+j]*255)
  }
  col[v*4+3]=255
  for(let j=0;j<2;j++)uv[v*2+j]=Math.round(attr[i*8+3+j]*65535)
 }
 const attributes={POSITION:access(points,'VEC3',5126,12,n,undefined,{min,max}),NORMAL:access(norm,'VEC3',5120,4,n,undefined,{normalized:true}),TEXCOORD_0:access(uv,'VEC2',5123,4,n,undefined,{normalized:true}),COLOR_0:access(col,'VEC4',5121,4,n,undefined,{normalized:true})}
 const wide=n>65535
 const indices=access(wide?ids:Uint16Array.from(ids),'SCALAR',wide?5125:5123,wide?4:2,ids.length,'TRIANGLES')
 const mesh=g.meshes.push({name,primitives:[{attributes,material,indices}]})-1
 return g.nodes.push({name,mesh,translation:center})-1
}
for(const [no,id] of ['pcx','cub','drag','cafe','vario','lx','rz','kuhl','a90'].entries()){
 const dir='qa/tmp-route/bengkel/'+id+'/'
 const [m,names]=JSON.parse(read(dir+'parts.json'))
 const data=read(dir+'faces.bin'),a=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
 const car=!!m.track,parts={},panels={},fixed={},r=m.radius,f=m.front
 const cutout=id==='pcx'
 const image=g.images.push({mimeType:cutout?'image/png':'image/jpeg',bufferView:g.bufferViews.push(add(read(dir+(cutout?'atlas.png':'atlas.jpg'))))-1})-1
 const mat=g.materials.push({name:id,doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:g.textures.push({source:image})-1},metallicFactor:0,roughnessFactor:.65}})-1
 if(cutout)Object.assign(g.materials[mat],{alphaMode:'MASK',alphaCutoff:.42})
 let lens,glass,cursor=0
 for(const [name,material,len] of names){
  const end=cursor+len*11
  if(car&&/Interior_Geo|Engine_Geo|WindowInside|SeatBelt_Geo|^KUHL:GrilleAlpha7_Geo/.test(name)){cursor=end;continue}
  // Remove duplicate driving controls, seats and internal door skins.
  if(id==='rz'&&partIsCabin(name,material,a,cursor,end)){cursor=end;continue}
  const force=name.startsWith('fix_')?name.slice(4):id==='drag'?name.startsWith('rcb.')||name==='front_brake'?'front':name.startsWith('roda_')?'rear':/^(stang|batok|front_|asroda.bk$)/.test(name)?'fork':'body':id==='vario'?({'wheel.vario':'front','wheel.vario.001':'rear',stang_vario:'fork'}[name]||'body'):null
  // Connected islands keep spokes and wheel bearings separate from mudguards.
  const parent=new Int32Array(len),lookup=new Map()
  function root(i){while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i}
  for(let j=0,i=cursor;j<len;j++,i+=11){
   const hash=Math.round(a[i]*10000)*2**32+Math.round(a[i+1]*10000)*65536+Math.round(a[i+2]*10000)
   parent[j]=lookup.get(hash)??j;lookup.set(hash,j)
   if(j%3)parent[root(j)]=root(j-j%3)
  }
  const islands=new Map()
  for(let j=0,i=cursor;j<len;j++,i+=11){
   const key=root(j)
   if(!islands.has(key))islands.set(key,[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,0])
   const box=islands.get(key)
   const dy=a[i+1]-r,dz=Math.abs(a[i+2])-f
   box[6]=Math.max(box[6],dy*dy+dz*dz)
   for(let k=0;k<3;k++){box[k]=Math.min(box[k],a[i+k]);box[k+3]=Math.max(box[k+3],a[i+k])}
  }
  for(const [key,[l,b,t,h,u,v,radialSq]] of islands){
   const x=(l+h)/2,y=(b+u)/2,z=(t+v)/2
   let part=force||'body'
   if(!force){
    // Only the rim, tyre and brake rotor spin. Guard, hose and fixed
    // caliper share the steering pivot. Rear swingarms stay on the body.
    if(id==='cub'&&name==='pCube61')part='chain'
    else if(id==='cub'&&/^polySurface(815|1058|925)$/.test(name))part='skip'
    else if(id==='cub'&&z<-.39&&Math.abs(x)>.078)part='body'
    else if(id==='cub'&&z>.38&&Math.abs(x)>.058)part='fork'
    else if(id==='cub'&&(/^(phong5|phong2|lambert26)$/.test(material)||name==='polySurface1370'))part='body'
    else if(id==='cafe'&&z>.45&&z<.645&&x<-.05&&h-l<.06&&b>.209&&u<.47)part='fork'
    else if(id==='cafe'&&z<-.2&&b<.42&&v>-.47&&t<-.58&&Math.abs(x)>.062)part='body'
    else if(id==='pcx'&&/^Object_(51|53|83|102|104)$/.test(name))part='fork'
    else if(id==='pcx'&&/^Object_(96|98|100)$/.test(name))part='front'
    else if(id==='pcx'&&/^Object_(208|210|212)$/.test(name))part='rear'
    else if(id==='pcx'&&z<0)part='body'
    else if(id==='cub'&&['lambert7','lambert8'].includes(material)&&radialSq<(r+.025)**2)part=z>0?'front':'rear'
    else if(radialSq<(r+.012)**2&&Math.abs(Math.abs(z)-f)<r*.98&&Math.abs(y-r)<r*.95&&u<2*r+.024&&v-t<r*2.16&&
      (car?Math.abs(x)>m.track-.22&&h-l<.45:Math.max(-l,h)<.119)){
     part=(z>0?'front':'rear')+(car?(x<0?'R':'L'):'')
    }else if(!car){
     if(t>f-.302&&b<r*2.12||b>m.grips[1]-.11&&z>.05||t>f-.344&&b<.48&&u>.66)part='fork'
     if(b<.06&&t>-.41&&v<.16&&u<.45)part='skip'
    }else if(/glass_surr|Window/i.test(material)||id==='rz'&&material==='Material.003')part='glass'
   }
   if(car&&/call?iper/i.test(material))part=z>0?(x<0?'brakeR':'brakeL'):'body'
   if((id==='pcx'&&material==='tranparente')||(id==='rz'&&['182','183','52_T'].includes(name))||material==='Light_Glass')part='lens'
   islands.set(key,part)
  }
  const paint=(id==='a90'||id==='kuhl')?material.includes('PaintTNR'):
   id==='pcx'&&/^(Body|plastic_marrom|bolha)$/.test(material)
  const preserve=name.startsWith('fix_')||id==='pcx'&&/^(banco|PCX_AZUL-Lateral|logo|uni_hondaChromeLogo_alpha)$/.test(material)
  const group=paint?panels:preserve?fixed:parts
  for(let j=0,i=cursor;j<len;j+=3,i+=33){
   let part=islands.get(root(j))
   if(part==='skip')continue
   if(car&&!force&&(part==='body'||part==='glass')&&splitPanel(group,part,a,i,m,id==='rz'))continue
   const list=group[part]??=[]
   for(let k=i;k<i+33;k++)list.push(a[k])
  }
  cursor=end
 }
 const children=[],distant=[]
 for(const part of new Set([...Object.keys(parts),...Object.keys(fixed),...Object.keys(panels)])){
  const base=parts[part]||[],keep=fixed[part]||[],skin=panels[part]||[]
  const values=new Float32Array(base.length+keep.length+skin.length)
  values.set(base);values.set(keep,base.length);values.set(skin,base.length+keep.length)
  const wheel=/^(front|rear)/.test(part)
  const center=part.startsWith('brake')?[part.endsWith('R')?-m.track:m.track,r,f]:wheel?[car?(part.endsWith('R')?-m.track:m.track):0,r,part.startsWith('front')?f:-f]:[0,0,0]
  const target=id==='lx'?50000:wheel?car?3200:3650:part==='body'?car?(skin.length?25500:52000):(skin.length?11800:15500):part==='fork'?4750:part==='chain'?3800:8100
  if(part==='lens')lens=g.materials.push({name:id+'_lens',alphaMode:'BLEND',pbrMetallicRoughness:{baseColorFactor:[.54,.71,.82,.27],metallicFactor:.12,roughnessFactor:.17}})-1
  const pane=/glass$/i.test(part)
  if(pane)glass??=g.materials.push({name:id+'_glass',alphaMode:'BLEND',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[.45,.56,.68,.53],metallicFactor:.15,roughnessFactor:.21}})-1
  children.push(pack(id+'_'+part,values,center,target,part==='lens'?lens:pane?glass:mat,false,
   keep.length/11,skin.length/11))
  const src=rawParts.pop()
  if(part!=='cabin')distant.push(src)
 }
 const farData=new Float32Array(distant.reduce((n,v)=>n+v.length,0))
 let at=0
 for(const v of distant){farData.set(v,at);at+=v.length}
 children.push(pack(id+'_far',farData,[0,0,0],car?16800:4000,mat,true))
 // A standalone GLB viewer must never draw the distant shell on top of
 // the full body. The game restores its scale when detaching it for LOD.
 g.nodes[children.at(-1)].scale=[0,0,0]
 console.log(id,children.map(i=>g.nodes[i].name+':'+g.accessors[g.meshes[g.nodes[i].mesh].primitives[0].indices].count/3).join(' '),length)
 g.scenes[0].nodes.push(g.nodes.push({name:id,translation:[(no-4)*2.5,0,0],children,extras:m})-1)
}
g.buffers[0].byteLength=length;g.buffers[1].byteLength=decoded
// Signed byte normals use glTF's mesh quantization extension.
g.extensionsUsed.push('KHR_mesh_quantization')
g.extensionsRequired.push('KHR_mesh_quantization')
function output(path,buffers,size){
const json=Buffer.from(JSON.stringify(g)),head=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
const u32=(...v)=>Buffer.from(Uint32Array.from(v).buffer)
write(path,Buffer.concat([u32(0x46546c67,2,size+head.length+28,head.length,0x4e4f534a),head,u32(size,0x004e4942),...buffers]))
}
output('Armada-Desa.glb',chunks,length)
// Blender import needs a copy with uncompressed views. Keep this out of the game.
g.extensionsUsed.shift()
g.extensionsRequired.shift()
for(const view of g.bufferViews)if(view.buffer===1){
 delete view.extensions
 view.buffer=0
 view.byteOffset+=length
}
g.buffers=[{byteLength:length+decoded}]
output('qa/tmp-route/bengkel/garage.glb',[...chunks,...plain],length+decoded)
