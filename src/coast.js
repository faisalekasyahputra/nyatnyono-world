import {bounds} from '../registry.mjs'
import data from './map.json'

// Playable survey footprint, including the northern extension in covered().
// All distances are in local map metres. This is a game contour, not a cadastre.
const east=lon=>(lon-data.lon)*data.sx,south=lat=>(data.lat-lat)*data.sz
const w=east(bounds.west),e=east(bounds.east),n=south(bounds.north),s=south(bounds.south)
const nw=east(110.3935),ne=east(110.40035),nn=south(-7.13175),ns=south(-7.1352)
export const forestWidth=100
export const villageOutline=[[w,n],[nw,n],[nw,nn],[ne,nn],[ne,ns],[e,ns],[e,s],[w,s]]
export const villageContour=villageOutline
function rect(x,z,left,top,right,bottom){
 const a=Math.max(left-x,x-right),b=Math.max(top-z,z-bottom)
 return a>0&&b>0?Math.sqrt(a*a+b*b):Math.max(a,b)
}
export function edgeDistance(x,z){
 return Math.min(rect(x,z,w,n,e,s),rect(x,z,nw,nn,ne,ns))
}
export function onLand(x,z){return edgeDistance(x,z)<=forestWidth+1e-6}

function outline(radius){
 const points=[]
 function arc(x,z,quadrant){
   for(let j=0;j<=24;j++){
     const a=(quadrant+j/24)*Math.PI/2
     points.push([x+radius*Math.cos(a),z+radius*Math.sin(a)])
   }
 }
 arc(w,n,2);points.push([nw-radius,n-radius]);arc(nw,nn,2)
 arc(ne,nn,3);arc(ne,ns,0);points.push([e+radius,ns+radius])
 arc(e,s,0);arc(w,s,1)
 return points
}
export const coastContour=outline(forestWidth)

// Shared by the terrain cutout, woodland floor and shallow-water shader.
// Rounding to millimetres keeps GLSL literals short and the mesh seam tight.
function rectGLSL(...coords){return 'vec4('+coords.map(x=>x.toFixed(3)).join(',')+')'}
export const coastShader=`
 float rectangleDistance(vec2 p,vec4 box){
   vec2 q=max(box.xy-p,p-box.zw);
   return length(max(q,0.))+min(max(q.x,q.y),0.);
 }
 float margin(vec2 p){
   return min(rectangleDistance(p,${rectGLSL(w,n,e,s)}),rectangleDistance(p,${rectGLSL(nw,nn,ne,ns)}));
 }
`

// These additions belong to the walkable world only. The geographic map
// keeps its full DEM and remains independent of the game shoreline.
const seaLevel=-240 // metres relative to the local 547 m datum, below the lowest sample in play
export function buildCoast({T,scene,animate,elevation,polygon,coversRoad}){
 let seed=712509
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const geometry=(pos,colors)=>{
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.computeVertexNormals()
   return geo
 }

 // Compact instanced trees. Taller crown and dark skirt share a trunk mesh
 // and a single draw call per forest tile. Only nearby tiles cast shadows.
 const treePos=[],treeColors=[]
 function tier(y,bottom,height,top,shade){
   const ring=(i,h,r)=>[r*Math.cos(i*Math.PI/3),h,r*Math.sin(i*Math.PI/3)]
   for(let i=0;i<6;i++){
     const a=ring(i,y,bottom),b=ring(i+1,y,bottom),c=ring(i+1,y+height,top),d=ring(i,y+height,top)
     const tint=new T.Color(shade).multiplyScalar(.88+.19*random())
     treePos.push(...a,...d,...b)
     for(let k=0;k<3;k++)treeColors.push(...tint)
     if(top){
       treePos.push(...d,...c,...b)
       for(let k=0;k<3;k++)treeColors.push(...tint)
     }
   }
 }
 tier(-1.5,.45,8,.19,0x875b39)
 tier(2.7,.39,2.15,4.4,0x234738)
 tier(4.85,4.4,3,3.6,0x3f783c)
 tier(7.85,3.6,2.8,1.8,0x528a40)
 tier(10.65,1.8,1.2,0,0x79a845)
 const tree=geometry(treePos,treeColors),leaves=new T.MeshLambertMaterial({vertexColors:true})
 const tiles=[],dummy=new T.Object3D(),spacing=9,tile=spacing*20
 for(let i=Math.floor((w-100)/tile);i*tile<ne+100;i++)for(let j=Math.floor((nn-100)/tile);j*tile<s+100;j++){
   const cx=(i+.5)*tile,cz=(j+.5)*tile,d=edgeDistance(cx,cz)
   if(d< -tile||d>forestWidth+tile)continue
   const roots=[]
   for(let m=0;m<20;m++)for(let k=0;k<20;k++){
     const x=cx+(m-9.5+random()*.74-.37)*spacing,z=cz+(k-9.5+random()*.74-.37)*spacing
     const dist=edgeDistance(x,z)
     if(dist<4||dist>forestWidth-5||random()<.12)continue
     if(x>1804&&Math.abs(z+1780)<2.4)continue // playable trail to the overlook
     if(!coversRoad?.(x,z,1.2))roots.push([x,z])
   }
   if(!roots.length)continue
   const grove=new T.InstancedMesh(tree,leaves,roots.length)
   grove.name='Hutan tepi desa'
   roots.forEach(([x,z],n)=>{
     const h=.63+random()*.82,r=.69+random()*.63
     dummy.position.set(x,elevation(x,z),z)
     dummy.scale.set(r,h,r)
     dummy.rotation.set(0,random()*6.28,0)
     dummy.updateMatrix()
     grove.setMatrixAt(n,dummy.matrix)
     grove.setColorAt(n,new T.Color().setRGB(.72+.52*random(),.69+.48*random(),.65+.56*random()))
     const a=.31*r
     polygon?.([[x-a,z-a],[x+a,z-a],[x+a,z+a],[x-a,z+a]])
   })
   grove.receiveShadow=true
   scene.add(grove);tiles.push({grove,cx,cz})
 }

 // Cut a rock face along the contour. Subdivide at DEM triangle edges so the
 // top lip follows the same interpolated elevation even on steep slopes.
 const rock=[],rockColors=[],rim=[]
 const x0=data.offsetX-data.dx*(data.size-1)/2,z0=data.offsetZ-data.dx*(data.size-1)/2
 for(let i=0;i<coastContour.length;i++){
   const [x,z]=coastContour[i],[x1,z1]=coastContour[(i+1)%coastContour.length]
   const u=x1-x,v=z1-z,n=Math.ceil(Math.hypot(u,v)/7),steps=new Set()
   for(let k=0;k<n;k++)steps.add(k/n)
   for(const [a,b] of [[x-x0,u],[z-z0,v],[x+z-x0-z0,u+v]]){
     for(let k=Math.ceil(Math.min(a,a+b)/data.dx);k*data.dx<Math.max(a,a+b);k++){
       const t=(k*data.dx-a)/b
       if(t>0&&t<1)steps.add(t)
     }
   }
   for(const t of [...steps].sort((a,b)=>a-b)){
     const p=x+t*u,q=z+t*v,y=elevation(p,q)
     rim.push([[p,y+.08,q],[p,y-1-random()*1.2,q],[p,seaLevel-2,q]])
   }
 }
 for(let i=0;i<rim.length;i++)for(let j=0;j<2;j++){
   const a=rim[i],b=rim[(i+1)%rim.length]
   rock.push(...a[j],...b[j],...b[j+1],...a[j],...b[j+1],...a[j+1])
   const tint=new T.Color(j===0?0x8b7d54:0x756858).multiplyScalar(.74+random()*.46)
   for(let k=0;k<6;k++)rockColors.push(...tint)
 }
 const face=new T.Mesh(geometry(rock,rockColors),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 face.name='Tebing pesisir';scene.add(face)

 const time={value:0}
 const chop=new T.DataTexture(Uint8Array.from({length:64*64},()=>random()*256),64,64,T.RedFormat)
 chop.wrapS=chop.wrapT=T.RepeatWrapping
 chop.magFilter=T.LinearFilter;chop.minFilter=T.LinearMipMapLinearFilter
 chop.generateMipmaps=true;chop.needsUpdate=true
 const ocean=new T.Mesh(new T.PlaneGeometry(5200,5200),new T.ShaderMaterial({
   uniforms:{clock:time,chop:{value:chop}},
   vertexShader:`
   varying vec3 point;
   void main(){
     point=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`,
   fragmentShader:`
   uniform float clock;
   uniform sampler2D chop;
   varying vec3 point;
   ${coastShader}
   void main(){
     vec2 p=point.xz;
     float d=margin(p)-${forestWidth.toFixed(1)};
     float range=length(cameraPosition-point);
     float slope=(cameraPosition.y-point.y)/range;
     vec2 tide=sin(p.yx*vec2(.051,.087)-clock*.17)+cos((p.xx-p.yy)*vec2(.017,.045)+clock*.27);
     float swell=sin(dot(p,vec2(.37,.25))+clock*1.2+tide.x)+sin(dot(p,vec2(-.11,.31))-clock+tide.y);
     float breeze=texture2D(chop,(p+tide*.76+vec2(clock*.63,0.))*vec2(.011,.038)).r;
     float ripples=sin(dot(p,vec2(.67,1.72))+swell*1.5+clock*1.4+tide.x*4.+breeze*3.)
       *cos(dot(p,vec2(-.94,1.13))+tide.y*2.+clock*.64);
     float shore=1.-smoothstep(3.,85.,d+swell*2.);
     vec3 water=mix(vec3(.017,.174,.295),vec3(.055,.54,.53),shore);
     water+=vec3(.018,.036,.043)*(swell*.35+ripples*.52)*(1.-smoothstep(120.,640.,range));
     float surf=1.-smoothstep(.1,1.6,abs(d+1.2*swell-2.));
     float shine=smoothstep(.7,.98,ripples)*smoothstep(.5,.82,breeze);
     water=mix(water,vec3(.83,1.,.97),clamp(.8*surf+.44*shine,0.,1.)*(1.-smoothstep(90.,330.,range)));
     float haze=max(1.-smoothstep(.01,.16,slope),smoothstep(950.,2330.,range));
     gl_FragColor=vec4(mix(water,vec3(.82,.89,.81),haze),1.);
     #include <colorspace_fragment>
   }`
 }))
 ocean.name='Laut Nyatnyono'
 ocean.rotation.x=-Math.PI/2
 ocean.renderOrder=3;scene.add(ocean)
 animate.push((t,camera)=>{
   const {x,z}=camera.position
   ocean.position.set(x,seaLevel,z);time.value=t
   for(const {grove,cx,cz} of tiles){
     const d2=(cx-x)**2+(cz-z)**2
     grove.visible=d2<760*760
     grove.castShadow=d2<193*193
   }
 })
}
