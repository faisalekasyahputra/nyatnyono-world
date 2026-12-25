import {T,scene,animate} from './kit.js'
import {leafSheet,cutoutData,species,plantGeometry,tuftGeometry} from './daun.js'
import {plant,hedges,names,landAt} from './tanam.js'
import {lotIndex,distanceTo,nearestRoad} from './tapak.js'
import {nearestStreet} from './roadside.js'
import {polygon} from './halang.js'
import {guardAt} from './medan.js'
import {ground2d} from './geo.js'
import {settings} from './setelan.js'

// Draws the planting plan with a handful of instanced meshes. Plants near the
// camera use the full model and sway in the wind. The rest are cross-shaped
// portraits photographed from those same models when the world loads.
const {sin,cos,floor,ceil,min,max,hypot,PI}=Math
const reach={Hemat:[46,330,14],Otomatis:[84,610,24],Tinggi:[128,740,34]}
const wind={value:0}

function swaying(material,key,{fade=[.8,2.1],bend=1}={}){
 material.onBeforeCompile=s=>{
  s.uniforms.wind=wind
  s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
   vec3 root=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
   float lift=max(0.,position.y);
   float gust=sin(wind*1.25+root.x*.09+root.z*.06)+.45*sin(wind*2.7+root.x*.31+position.y*.55);
   transformed.xz+=vec2(.017,.011)*${bend.toFixed(2)}*gust*lift*lift/(lift+3.2);
   transformed.y+=.012*${bend.toFixed(2)}*sin(wind*4.1+position.x*3.7+position.z*4.3+root.x)*min(1.,lift*.4);
  #endif`)
  // Shade the crown as one volume: cards seen from behind keep their normal.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
   .replace('#include <alphatest_fragment>',`diffuseColor.a*=smoothstep(${fade[0].toFixed(2)},${fade[1].toFixed(2)},length(vViewPosition));
   #include <alphatest_fragment>`)
 }
 material.customProgramCacheKey=()=>'daun-'+key
 return material
}

// Photograph every model from the side and from above into one small sheet.
const shot=160,across=8,down=4
function portraits(renderer,geometries,map){
 const w=shot*across,h=shot*down,target=new T.WebGLRenderTarget(w,h,{samples:4,type:T.UnsignedByteType})
 const mat=new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(1./2.2));')}
 const stage=new T.Scene(),mesh=new T.Mesh(geometries[0],mat),camera=new T.OrthographicCamera()
 stage.add(mesh)
 const old=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),auto=renderer.autoClear,shadows=renderer.shadowMap.enabled
 renderer.shadowMap.enabled=false
 renderer.setClearColor(0x000000,0)
 const boxes=geometries.map(g=>{
  const b=g.boundingBox
  return {r:max(-b.min.x,b.max.x,-b.min.z,b.max.z)*1.02,top:b.max.y*1.01}
 })
 renderer.setRenderTarget(target);renderer.clear();renderer.autoClear=false
 geometries.forEach((g,i)=>{
  mesh.geometry=g
  const {r,top}=boxes[i]
  for(const view of [0,1]){
   const x=i%across*shot,y=(floor(i/across)+view*2)*shot
   if(view)Object.assign(camera,{left:-r,right:r,top:r,bottom:-r,near:-40,far:40}),camera.position.set(0,0,0),camera.up.set(0,0,-1),camera.lookAt(0,-1,0)
   else Object.assign(camera,{left:-r,right:r,top,bottom:0,near:-40,far:40}),camera.position.set(0,0,0),camera.up.set(0,1,0),camera.lookAt(0,0,-1)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   target.viewport.set(x,y,shot,shot);target.scissor.set(x,y,shot,shot);target.scissorTest=true
   renderer.setRenderTarget(target);renderer.render(stage,camera)
  }
 })
 const data=new Uint8Array(w*h*4)
 renderer.readRenderTargetPixels(target,0,0,w,h,data)
 renderer.setRenderTarget(old);renderer.setClearColor(clear,alpha);renderer.autoClear=auto;renderer.shadowMap.enabled=shadows
 // Multisampled edges come back darkened by the empty background.
 for(let k=0;k<data.length;k+=4){const a=data[k+3]/255;if(a>0&&a<1)for(let c=0;c<3;c++)data[k+c]=min(255,data[k+c]/a**.45)}
 target.dispose();mat.dispose()
 return {map:cutoutData(data,w,h,across,down),boxes}
}
// Three upright planes and one level plane for views from above.
function portraitGeometry(){
 const pos=[],nor=[],uv=[],view=[],idx=[]
 const quad=(pts,normals,top)=>{
  const k=pos.length/3
  pts.forEach((p,i)=>{pos.push(...p);nor.push(...normals[i]);uv.push(i===1||i===2?1:0,i>1?1:0);view.push(top)})
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 for(let i=0;i<3;i++){
  const a=i*PI/3,x=cos(a),z=sin(a),side=s=>{const l=hypot(.62,.78);return [x*s*.62/l,.78/l,z*s*.62/l]}
  quad([[-x,0,-z],[x,0,z],[x,1,z],[-x,1,-z]],[side(-1),side(1),side(1),side(-1)],0)
 }
 quad([[-1,.6,1],[1,.6,1],[1,.6,-1],[-1,.6,-1]],Array(4).fill([0,1,0]),1)
 const g=new T.BufferGeometry()
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('view',new T.Float32BufferAttribute(view,1))
 return g
}
function hedgeGeometry(){
 // Rounded clipped block with leafy faces from the same sheet.
 const g=new T.BoxGeometry(1,.58,.44,1,2,1),p=g.attributes.position,uv=g.attributes.uv,col=[]
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)
  if(y>.2){p.setZ(i,p.getZ(i)*.72)}
  const u=uv.getX(i),v=uv.getY(i)
  uv.setXY(i,(2+.03+u*.94)/4,(1+.03+v*.6)/4)
  const s=.68+.55*(y+.29)/.58;col.push(s,s,s*.96)
 }
 g.translate(0,.25,0);g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
 return g
}

export function forest({renderer,coast,occupied,trunk,elevation,mode=()=>'Otomatis'}){
 const plan=plant({coast,occupied}),trees=plan.list,size=60
 const cells=new Map()
 for(const t of trees){
  t.y=elevation(t.x,t.z)
  const s=species[names[t.k]]
  if(s.trunk)trunk(t.x,t.z,s.trunk*t.s)
  const k=floor(t.x/size)*10007+floor(t.z/size)
  if(!cells.has(k))cells.set(k,{x:(floor(t.x/size)+.5)*size,z:(floor(t.z/size)+.5)*size,trees:[]})
  cells.get(k).trees.push(t)
 }
 shade(trees)
 const map=leafSheet(),geometries=names.map(plantGeometry)
 const leaves=swaying(new T.MeshLambertMaterial({map,alphaTest:.5,side:T.DoubleSide,vertexColors:true}),'pohon')
 leaves.name='Daun dan batang'
 const count=names.map((n,k)=>trees.reduce((a,t)=>a+(t.k===k),0))
 const near=geometries.map((g,k)=>{
  const m=new T.InstancedMesh(g,leaves,min(max(1,count[k]),1400))
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.setColorAt(0,new T.Color(1,1,1));m.instanceColor.setUsage(T.DynamicDrawUsage)
  m.name='Pohon '+names[k];m.frustumCulled=false;m.castShadow=true;m.receiveShadow=false;m.count=0
  scene.add(m)
  return m
 })
 const {map:photo,boxes}=portraits(renderer,geometries,map)
 const card=new T.MeshLambertMaterial({map:photo,alphaTest:.42,side:T.DoubleSide})
 card.onBeforeCompile=s=>{
  s.vertexShader='attribute float view;attribute float species;\n'+s.vertexShader.replace('#include <uv_vertex>',`
  vec2 slot=vec2(mod(species,${across}.),floor(species/${across}.)+view*2.);
  vMapUv=(slot+clamp(uv,.012,.988))/vec2(${across}.,${down}.);`)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
 }
 card.customProgramCacheKey=()=>'potret-pohon'
 const far=new T.InstancedMesh(portraitGeometry(),card,max(1,trees.length))
 far.name='Pohon jauh';far.frustumCulled=false;far.castShadow=far.receiveShadow=false;far.count=0
 far.instanceMatrix.setUsage(T.DynamicDrawUsage)
 far.setColorAt(0,new T.Color(1,1,1));far.instanceColor.setUsage(T.DynamicDrawUsage)
 const kinds=new T.InstancedBufferAttribute(new Float32Array(max(1,trees.length)),1);kinds.setUsage(T.DynamicDrawUsage)
 far.geometry.setAttribute('species',kinds);scene.add(far)

 // Gardens in front of the houses. Drawn only nearby.
 const garden=hedges(occupied)
 for(const {x,z,yaw} of garden.rows){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  polygon([[-.5,-.2],[.5,-.2],[.5,.2],[-.5,.2]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v]),false,'pagar tanaman',true)
 }
 const clipped=new T.MeshLambertMaterial({map,vertexColors:true})
 const hedge=new T.InstancedMesh(hedgeGeometry(),clipped,2600)
 const flowers=['bugenvil','perdu','pucuk','perdu'].map(n=>names.indexOf(n))
 hedge.name='Pagar tanaman'
 const tufts=new T.InstancedMesh(tuftGeometry(),swaying(new T.MeshLambertMaterial({map,alphaTest:.5,side:T.DoubleSide,vertexColors:true}),'rumput',{fade:[.3,.7],bend:7}),3600)
 tufts.name='Rumput'
 for(const m of [hedge,tufts]){
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));m.instanceColor.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false;m.count=0;m.receiveShadow=true;scene.add(m)
 }
 hedge.castShadow=true
 const plots=new Map()
 const plot=(x,z)=>{const k=floor(x/size)*10007+floor(z/size);if(!plots.has(k))plots.set(k,{rows:[],shrubs:[]});return plots.get(k)}
 for(const r of garden.rows){r.y=elevation(r.x,r.z);plot(r.x,r.z).rows.push(r)}
 for(const r of garden.shrubs){r.y=elevation(r.x,r.z);plot(r.x,r.z).shrubs.push(r)}

 const M=(a,o,x,y,z,sx,sy,sz,yaw)=>{
  const c=cos(yaw),s=sin(yaw)
  a[o]=c*sx;a[o+1]=0;a[o+2]=-s*sx;a[o+3]=0;a[o+4]=0;a[o+5]=sy;a[o+6]=0;a[o+7]=0
  a[o+8]=s*sz;a[o+9]=0;a[o+10]=c*sz;a[o+11]=0;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1
 }
 const tint=(a,o,t,base=1)=>{const v=base*(.86+.26*t);a[o]=v*(1+.1*(t-.5));a[o+1]=v;a[o+2]=v*(1-.16*(t-.5))}
 // Grass is generated per 7 m square and remembered while it stays close.
 const grass=new Map(),patch=7
 function meadow(i,j){
  const k=i*100003+j
  let list=grass.get(k)
  if(list)return list
  list=[]
  let seed=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0
  const rnd=()=>((seed=Math.imul(seed^seed>>>15,2246822519)+374761393>>>0)/4294967296)
  for(let n=0;n<17;n++){
   const x=(i+rnd())*patch,z=(j+rnd())*patch,s=.62+rnd()*.85,yaw=rnd()*6.3,t=rnd(),code=landAt(x,z)
   if(code===9)continue
   const road=nearestStreet(x,z,1.1)
   if(road&&road.gap<.95)continue
   const water=nearestRoad(x,z,.6,true)
   if(water&&water.gap<.3||guardAt(x,z)>.55)continue
   let free=!plan.trodden(x,z)
   if(free)for(const h of lotIndex.at(x,z,1.5))if(distanceTo(h,x,z)<1.3){free=false;break}
   if(free&&!occupied(x,z,.2))list.push({x,y:elevation(x,z)-.02,z,s,yaw,t})
  }
  if(grass.size>900)for(const old of [...grass.keys()].slice(0,400))grass.delete(old)
  grass.set(k,list)
  return list
 }
 const last=new T.Vector3(1e9,0,0),stamp=new T.Vector3(1e9,0,0)
 let seen=''
 function update(clock,camera){
  wind.value=clock
  const p=camera.position,level=mode()
  if(level+settings.rumput!==seen){seen=level+settings.rumput;last.x=stamp.x=1e9}
  const [close,distant,lawn]=reach[level]||reach.Otomatis,blades=lawn*({Mati:0,Sedang:1,Lebat:1.32}[settings.rumput])
  if(stamp.distanceToSquared(p)>9){
   stamp.copy(p)
   const a=tufts.instanceMatrix.array,c=tufts.instanceColor.array
   let n=0
   const R=ceil(blades/patch),ci=floor(p.x/patch),cj=floor(p.z/patch)
   if(p.y-elevation(p.x,p.z)<12)for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++)for(const g of meadow(i,j)){
    const d=hypot(g.x-p.x,g.z-p.z)
    if(d>blades||n>=3600)continue
    // Shrink towards the edge of the visible ring instead of popping in.
    const s=g.s*min(1,(blades-d)/5)
    M(a,n*16,g.x,g.y,g.z,s,s,s,g.yaw);tint(c,n*3,g.t,1.02);n++
   }
   tufts.count=n;tufts.instanceMatrix.needsUpdate=tufts.instanceColor.needsUpdate=true
  }
  const high=max(0,p.y-elevation(p.x,p.z)-20)
  if(last.distanceToSquared(p)<(high>60?400:30))return
  last.copy(p)
  // Wide map views see everything. On foot the haze hides the rest.
  const limit=high>60?1e9:distant,n=near.map(()=>0),fm=far.instanceMatrix.array,fc=far.instanceColor.array
  let f=0,h=0
  const inner=close*close,hm=hedge.instanceMatrix.array,hc=hedge.instanceColor.array
  for(const c of cells.values()){
   const gap=hypot(max(0,Math.abs(c.x-p.x)-size/2),max(0,Math.abs(c.z-p.z)-size/2))
   if(gap>limit)continue
   const mixed=gap<close&&high<30
   for(const t of c.trees){
    if(mixed&&(t.x-p.x)**2+(t.z-p.z)**2<inner&&n[t.k]<near[t.k].instanceMatrix.count){
     const m=near[t.k],i=n[t.k]++
     M(m.instanceMatrix.array,i*16,t.x,t.y,t.z,t.s,t.s,t.s,t.yaw);tint(m.instanceColor.array,i*3,t.tint)
    }else{
     const b=boxes[t.k],r=b.r*t.s
     M(fm,f*16,t.x,t.y,t.z,r,b.top*t.s,r,t.yaw);tint(fc,f*3,t.tint,.98);kinds.array[f++]=t.k
    }
   }
  }
  if(high<30)for(let i=floor((p.x-close)/size);i<=floor((p.x+close)/size);i++)for(let j=floor((p.z-close)/size);j<=floor((p.z+close)/size);j++){
   const g=plots.get(i*10007+j)
   if(!g)continue
   for(const r of g.rows)if(h<2600&&(r.x-p.x)**2+(r.z-p.z)**2<inner){M(hm,h*16,r.x,r.y,r.z,1,[.92,1.05,.8][r.k],1,r.yaw);tint(hc,h*3,.2+.3*r.k);h++}
   for(const r of g.shrubs){
    const k=flowers[r.k],m=near[k]
    if((r.x-p.x)**2+(r.z-p.z)**2>inner||n[k]>=m.instanceMatrix.count)continue
    const o=n[k]++;M(m.instanceMatrix.array,o*16,r.x,r.y,r.z,r.s,r.s,r.s,r.x);tint(m.instanceColor.array,o*3,.6)
   }
  }
  near.forEach((m,k)=>{
   m.count=n[k];m.visible=n[k]>0
   m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n[k]*16);m.instanceMatrix.needsUpdate=true
   m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,n[k]*3);m.instanceColor.needsUpdate=true
  })
  far.count=f
  for(const [a,w] of [[far.instanceMatrix,16],[far.instanceColor,3],[kinds,1]]){a.clearUpdateRanges();a.addUpdateRange(0,f*w);a.needsUpdate=true}
  hedge.count=h;hedge.visible=h>0;hedge.instanceMatrix.needsUpdate=hedge.instanceColor.needsUpdate=true
 }
 animate.push(update)
 return {trees,trodden:plan.trodden,inland:plan.inland,why:plan.why,hedges:garden.rows,shrubs:garden.shrubs,near,far,tufts,hedge}
}
// Soft pool of shade under each crown on the ground sheet. Crowns that touch share one
// shade. The pixels are filled in here, square by square: as one drawn shape, 80,000
// crowns keep an Android phone busy for minutes.
function shade(trees){
 const size=512,squares=new Map(),tile=document.createElement('canvas')
 tile.width=tile.height=size
 const paper=tile.getContext('2d'),image=paper.createImageData(size,size),pixels=new Uint32Array(image.data.buffer)
 const pools=[[1.02,.13],[.66,.17]].map(([reach,alpha])=>({reach,alpha:alpha/255,cover:new Uint8Array(size*size)}))
 ground2d(c=>{
  const {a:scale,e:left,f:top}=c.getTransform()
  for(const t of trees){
   const x=t.x*scale+left,y=t.z*scale+top,r=t.r*scale,m=r*1.3+1
   for(let i=Math.floor((x-m)/size);i<=(x+m)/size;i++)for(let j=Math.floor((y-m)/size);j<=(y+m)/size;j++){
    const key=i*4096+j
    if(!squares.has(key))squares.set(key,{x:i*size,y:j*size,crowns:[]})
    squares.get(key).crowns.push(x-i*size,y-j*size,r)
   }
  }
  c.setTransform(1,0,0,1,0,0)
  for(const {x:X,y:Y,crowns} of squares.values()){
   for(const {reach,cover} of pools){
    cover.fill(0)
    for(let n=0;n<crowns.length;n+=3){
     const r=crowns[n+2]*reach,x=crowns[n]+r*.18-.5,y=crowns[n+1]-.5,low=r*.94
     for(let v=Math.max(0,Math.floor(y-low));v<=Math.min(size-1,y+low+1);v++){
      const b=(v-y)/low
      for(let u=Math.max(0,Math.floor(x-r));u<=Math.min(size-1,x+r+1);u++){
       const a=(u-x)/r,edge=(1-Math.sqrt(a*a+b*b))*low+.5
       if(edge<=0)continue
       const k=v*size+u,full=edge>=1?255:edge*255
       if(full>cover[k])cover[k]=full
      }
     }
    }
   }
   const [wide,dense]=pools
   for(let k=0;k<pixels.length;k++){
    const a=1-(1-wide.cover[k]*wide.alpha)*(1-dense.cover[k]*dense.alpha)
    // #22371f, stored as alpha, blue, green, red.
    pixels[k]=a?(Math.round(a*255)<<24|0x1f3722)>>>0:0
   }
   paper.putImageData(image,0,0)
   c.drawImage(tile,X,Y)
  }
 })
}
