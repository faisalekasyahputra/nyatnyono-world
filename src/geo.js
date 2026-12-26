import {buildHouses,layout,rooms,stairs} from './rumah.js'
import {lots,built,lotIndex,inside} from './tapak.js'
import {shape,groundAt,ground,footing,left,top,right,bottom} from './medan.js'
import {archHeight} from './tangga.js'
import {fieldDetails,observedPaving,roadFinish} from './field.js'
import {martGrade,martHold,createMart,martTile} from './mart.js'
import {T,scene,land,mesh,stone,blob,pole,texture,rand,pick,cos,sin,min,max,abs,animate} from './kit.js'
import {tar,soil,rock,ziarah,pilgrim,scooter,label} from './ziarah.js'
import {approach,approachRoute,gatePoint,stairBase,stairRise,stepsAt} from './lintasan.js'
import {buildCoast,coastShader,edgeDistance,forestWidth} from './coast.js'
import raw from './map.json'
import {buildings,strips,nearestStreet} from './roadside.js'
import {roadEdges} from './tepi.js'
import {ruas,widths,marking,centreLine,inner,centre,shoulder,widthAt,outset,branch,bank} from './lebar.js'
import {streams} from './air.js'
export const data={...raw,buildings}
const {heights,size,dx,offsetX,offsetZ,ways,areas}=data
const X0=offsetX-dx*(size-1)/2,Z0=offsetZ-dx*(size-1)/2
const ht=(i,j)=>heights[i+j*size]-547
const busLot=line(areas.find(([id])=>id===1396544933)[2])
// Paved vehicle access spans the drainage channel at the minimarket.
const forecourt=line([[1014.2,-1097.1],[1020.8,-1086],[1013.2,-1081.5],[1011.4,-1079.9],[1001.8,-1092.7],[1006.4,-1092.5]])
const apron=line([[-9,17],[-7,-5],[2,-6],[21,-6],[21,2],[9,3],[12,13],[4,12],[-3,16]].map(([u,v])=>[202.9+.8162*u-.5778*v,-249.6+.5778*u+.8162*v]))
// Align the landing with the access aisle. Leave the surrounding hills in the DEM.
function apronContains(x,z,r){
 const u=.8162*(x-202.9)+.5778*(z+249.6),v=-.5778*(x-202.9)+.8162*(z+249.6)
 return u>=-5-r&&u<=21+r&&v>=-6-r&&v<=12+r
}
function lotEdge(x,z){
 const u=.8162*(x-202.9)+.5778*(z+249.6),v=-.5778*(x-202.9)+.8162*(z+249.6)
 return max(-u-92,u+2,-v-7.5,v-28,v-.49*(u+69)-23)
}
// Local landings blend into the sampled DEM at the approaches.
const springFrame=(x,z)=>[(x+249)*Math.cos(1.94)-(z+144)*Math.sin(1.94),(x+249)*Math.sin(1.94)+(z+144)*Math.cos(1.94)]
let hold=0
const held=k=>{if(k>hold)hold=k;return k}
function grade(x,z,y){
 hold=0
 const blend=(r,v)=>{y+=(v-y)*held(1-T.MathUtils.smoothstep(r,0,10))}
 if(x>95&&x<235&&z> -342&&z< -203){
 blend(lotEdge(x,z),-46.5)
 // Small paved forecourt on the uphill side, away from the service lane.
 const u=.8162*(x-202.9)+.5778*(z+249.6),v=-.5778*(x-202.9)+.8162*(z+249.6)
 const rise=T.MathUtils.smoothstep(u,-1,8)
 blend(max(-u,u-20,abs(v+2)-4),-46.5+rise*.83)
 }
 // The office courtyard is nearly level. Blend its edge into the sloping lane.
 if(x>163&&x<207&&z>-170&&z< -125){
 const u=x-185,v=z+153
 const edge=max(abs(u)-11,-v-6,v-11+.36*u)
 y+=(-33.31-y)*held(1-T.MathUtils.smoothstep(edge,0,5))
 }
 // Continuous street grade across the junction. Keep the porch level and the
 // pavement below its sill up to the west gate. Rise more quickly past it.
 if(x>150&&x<204&&z> -149&&z< -103){
 const west=180.4-x
 const rise=west*.052+max(0,west-11.5)*.033
 const lane=max(0,z+128)*.066*T.MathUtils.smoothstep(x,176,181)
 const grade=-32.686+rise+lane
 const edge=max(160-x,x-194,-137-z,z+120)
 y+=(grade-y)*held(1-T.MathUtils.smoothstep(edge,0,10))
 // Small level shoulder below the orange tiles of the musala.
 const along=(x-173.4)*cos(1.18)-(z+115.81)*sin(1.18)
 const depth=(x-173.4)*sin(1.18)+(z+115.81)*cos(1.18)
 const apron=max(abs(along)-5.42,abs(depth-1.28)-1.58)
 y+=(-31.914-y)*held(1-T.MathUtils.smoothstep(apron,0,2.15))
 // Bench below the shop, terrace, gate and motorbike.
 const buffer=max(168.58-x,x-178.79,-128.84-z,z+121.6)
 y-=max(0,y+32.19)*(1-T.MathUtils.smoothstep(buffer,0,1.9))
 }
 const [a,b]=springFrame(x,z)
 blend(max(abs(a)-10,b-37,-b-14),11-.082*max(0,b-4.6))
 blend(max(abs(x+35)-14,abs(z+84)-20),4.55)
 const side=(x+69)*cos(2.11)-(z+76)*sin(2.11),along=(x+69)*sin(2.11)+(z+76)*cos(2.11)
 // The road climbs through the arch to Jl. Buntu. The coarse DEM
 // introduced an abrupt dip between these two known landings.
 const d=-along,lateral=side+.245*max(0,d-14)
 const edge=max(abs(lateral)-7,-d-23,d-66)
 if(edge<10)blend(edge,archHeight(d))
 blend(max(abs(x+144)-14,abs(z+74)-13),21)
 if(x>-139&&x<-123&&z<=-32&&z>=-64){
 const edge=max((abs(x+131)-2)/5, (z+36)/4,(-z-60)/4)
 y+=(stairBase+stairRise*stepsAt(z)-y)*held(1-T.MathUtils.smoothstep(edge,0,1))
 }
 held(martHold(x,z))
 return martGrade(x,z,y)
}
// One height for everything: feet, wheels, houses, trees and the drawn mesh.
let shaped=false
// The main road up to the mosque, its continuation to the west and the access
// to the coach park have a smooth profile.
function smoothRoads(){
 const way=id=>ways.find(w=>w[0]===id)[2],route=approachRoute(()=>0)
 const west=way(1166531011),[a,b]=route.points.at(-4),fork=west.findIndex(([x,z])=>x===a&&z===b)
 const end=route.nodes.at(-4),main=centreLine(outset,end),half=d=>widthAt(outset+d)/2
 return [
  {points:centreLine(outset,route.length),only:west[fork]},
  {points:[...main,...west.slice(fork+1)],half:d=>half(Math.min(d,2850-outset)),ways:[1166531011],rank:4000},
  {points:centreLine(end,route.length),half:()=>widthAt(2900)/2},
  ...branch.map(([id])=>({points:way(id),half:()=>ruas.find(r=>r[0]===id)[3]/2,ways:[id]}))
 ]
}
function prepare(){
 shaped=true
 shape({post:ht,spacing:dx,originX:X0,originZ:Z0,size,plain:sample,
  grade:(x,z,y)=>({y:grade(x,z,y),hold}),lines:smoothRoads(),banks:[{at:centre,...bank}],
  zones:[[90,-346,240,-198],[148,-176,212,-98],[-306,-200,-8,-14],[985,-1123,1050,-1060]]})
}
export function elevation(x,z){
 if(!shaped)prepare()
 return groundAt(x,z)??sample(x,z)
}
export function foundation(p){
 if(!shaped)prepare()
 return footing(p)
}
function sample(x,z){
 const u=(x-X0)/dx,v=(z-Z0)/dx,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 if(i<0||j<0||i>=size-1||j>=size-1)return 0
 // Interpolate over the same diagonal as the displayed terrain.
 const B=ht(i+1,j),D=ht(i,j+1)
 return a+b<1?ht(i,j)*(1-a-b)+B*a+D*b:ht(i+1,j+1)*(a+b-1)+B*(1-b)+D*(1-a)
}
const zone={residential:'#93a861',meadow:'#94b150',orchard:'#6f9340',farmland:'#a3bd4c',wood:'#4c7640',forest:'#406a3b',scrub:'#6c8c43',water:'#4f97a0',parking:'#c2bca4',industrial:'#b3aa93',recreation_ground:'#84ad54',aquaculture:'#62a096',cemetery:'#86a874',farmyard:'#a49a68',village_green:'#86ad55'}
const water={stream:4.6,river:6.8}
const paths=ruas.map(([,type,pts,w])=>({type,path:line(pts),w:water[type]||w||3,
 verge:type==='tertiary'?2*shoulder:1.9,color:!(widths[type]>=3)?'#dcc79a':type==='tertiary'||widths[type]>=5?'#777676':'#817f78'}))
for(const [s,p] of inner)paths.push({type:'tertiary',path:line(p),w:widthAt(s),verge:2*shoulder,color:'#777676'})
// Paved forecourts and the pedestrian approach are visual additions.
paths.push(...[{type:'plaza',w:5.52,path:line([[177,-130.23],[182.62,-130.44],[181.81,-124.14]])},{type:'plaza',w:10.84,path:line([[180,-143.6],[184,-145.1],[191,-147.61]])},{type:'plaza',w:4.25,path:line(approach)},{type:'plaza',w:10.4,path:line([[-249,-144],[-218,-156],[-211.5,-159.5]])},
 {type:'plaza',w:14.8,path:line([[-26,-93],[-44,-92],[-52,-87]])},
 {type:'plaza',w:8,path:line([[-55,-85],[-72,-75],[-86,-68]])},
 {type:'plaza',w:4.4,path:line([[-135,-76],[-131,-76],[-131,-33]])}].map(p=>({...p,verge:1.9,color:p.w<5?'#817f78':'#777676'})))
// Rounded corners where a side street meets the main road.
const corners=()=>{
 const list=[],seen=new Set(),at=new Map()
 for(const q of strips)if(q.main)for(const [x,z] of [[q.x,q.z],[q.u,q.v]])at.set(x+','+z,q)
 for(const q of strips)if(!q.main&&widths[q.type]>=3)for(const sign of [1,-1]){
  const [x,z]=sign>0?[q.x,q.z]:[q.u,q.v],m=at.get(x+','+z),dx=q.dx*sign,dz=q.dz*sign
  if(!m||seen.has(x+','+z+q.id+sign))continue
  seen.add(x+','+z+q.id+sign)
  const lean=abs(dx*m.dz-dz*m.dx)
  if(lean<.35)continue
  const r=2.3,wide=q.half/lean,out=(m.half-.15)/lean,far=(m.half+r)/lean,turn=(m.dx*-dz+m.dz*dx)<0?-1:1
  const edge=(k,more)=>[x+dx*out+m.dx*k*turn*(wide+more),z+dz*out+m.dz*k*turn*(wide+more)]
  const tip=k=>[x+dx*far-dz*k*q.half,z+dz*far+dx*k*q.half]
  const path=new Path2D()
  path.moveTo(...edge(-1,r));path.quadraticCurveTo(...edge(-1,0),...tip(-1))
  path.lineTo(...tip(1));path.quadraticCurveTo(...edge(1,0),...edge(1,r));path.closePath()
  list.push(path)
 }
 return list
}
function line(p){
 const path=new Path2D()
 p.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));return path
}
const bends=corners()
const streetPaths=new Map(ways.map(([id,,pts])=>[id,line(pts)]))
const lines=marking.map(([from,to,kind])=>({kind,path:line(centreLine(from,to))}))
const plazas=paths.filter(p=>p.type==='plaza')
const span=3648
// Redraw the local vector layer at 16cm per pixel for close views.
const focus=new T.Vector2(-5,-5)
const fine=texture(1536,1536,()=>{})
fine.anisotropy=4
export function updateStreets(x,z,d){
 if(d>350 || focus.distanceTo(new T.Vector2(.5+x/span,.5-(z+400)/span))*span<60)return
 const c=fine.image.getContext('2d')
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1536,1536)
 c.scale(6,6);c.translate(128-x,128-z)
 c.lineCap=c.lineJoin='round'
 c.fillStyle='#797774';c.fill(busLot);c.fill(apron);c.fill(forecourt)
 for(const border of [true,false]){
 for(const path of bends)if(border){c.strokeStyle='#a39a87';c.lineWidth=1.6;c.stroke(path)}else{c.fillStyle='#777676';c.fill(path)}
 for(const {type,path,w,verge,color} of paths){
 if(water[type])continue
 c.lineWidth=w+(border?verge:0)
 c.strokeStyle=border?'#a39a87':color==='#dcc79a'?'#ecd5a8':color;c.stroke(path)
 }
 }
 c.fillStyle='#8b8982';c.fill(forecourt)
 c.save()
 // Unmarked asphalt at the small Y junction and side lane.
 c.beginPath();c.rect(x-128,z-128,256,256)
 c.moveTo(152,-138);c.lineTo(200,-145);c.lineTo(185,-98);c.lineTo(164,-98);c.lineTo(152,-128);c.closePath()
 c.clip('evenodd')
 c.lineWidth=.12;c.lineCap='butt';c.strokeStyle='#dedbd0'
 for(const {kind,path} of lines){c.setLineDash(kind==='putus'?[3,5]:[]);c.stroke(path)}
 c.restore()
 observedPaving(c,x,z,streetPaths)
 // Blend the irregular, darker margins at the foot of the walls into the road.
 c.save()
 for(const [p,q,u,v] of [[156,-129,169,-129],[157,-129.63,162.36,-129.63],[169,-129.49,174,-129.49],[174,-129,180.12,-129],[180.23,-129,180.23,-122],[177.52,-119.92,173.32,-109.77]]){
 for(const [w,color] of [[1.29,'#24251924'],[.76,'#33341c4a'],[.43,'#21211964']]){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(p,q);c.lineTo(u,v);c.stroke()
 }
 }
 c.restore()
 fine.needsUpdate=true;focus.set(.5+x/span,.5-(z+400)/span)
}
export const warm={value:0}
// Way from each front step to its street. Trees and props keep off all of them.
export const approaches=lots.map(r=>{
 const p=nearestStreet(r.step.x,r.step.z,30)
 if(!p||p.d<.2)return null
 const k=(p.s.half-.1)/p.d,end=[p.x+(r.step.x-p.x)*k,p.z+(r.step.z-p.z)*k]
 return {r,gap:p.gap,line:[[r.x+r.nx*r.d/2,r.z+r.nz*r.d/2],[r.step.x,r.step.z],end]}
}).filter(Boolean)
// The short, clear ones are paved.
export const walks=approaches.filter(({r,gap,line:[,a,b]})=>{
 if(gap>17||(b[0]-a[0])*r.nx+(b[1]-a[1])*r.nz<-.4)return false
 const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.6)
 for(let i=1;i<n;i++){
  const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n
  if(lotIndex.at(x,z,.5).some(o=>inside(o,x,z,.4)))return false
 }
 return true
}).map(w=>w.line)
const walkPath=line2=>{const path=new Path2D();for(const p of line2)p.forEach(([x,z],i)=>i?path.lineTo(x,z):path.moveTo(x,z));return path}
const yard=(r,m)=>{
 const ux=r.nz,uz=-r.nx,a=r.w/2+m,b=r.d/2+m
 return [[-a,b+m*.5],[a,b+m*.5],[a,-b],[-a,-b]].map(([s,t])=>[r.x+ux*s+r.nx*t,r.z+uz*s+r.nz*t])
}
let sheet
// Extra painting on the ground sheet, in village metres, before first use.
export function ground2d(draw){
 const c=sheet.image.getContext('2d')
 c.save();c.setTransform(1,0,0,1,0,0);c.scale(4096/span,4096/span);c.translate(span/2,span/2+400)
 draw(c);c.restore();sheet.needsUpdate=true
}
function paint(){
 const res=4096
 return texture(res,res,(c,w)=>{
 c.scale(w/span,w/span);c.translate(span/2,span/2+400)
 c.fillStyle='#86aa4e';c.fillRect(-2000,-2400,4000,4000)
 c.lineCap=c.lineJoin='round'
 for(const [,type,p] of areas){
 const path=line(p);c.fillStyle=zone[type]||'#83ab4b';c.fill(path)
 // Feather the hard edge between two kinds of land.
 c.strokeStyle=c.fillStyle;c.globalAlpha=.35;c.lineWidth=7;c.stroke(path);c.globalAlpha=1
 if(['farmland','orchard','meadow'].includes(type)){
 const angles=rand(-1,1),k=type==='orchard'?8.5:3
 c.save();c.clip(path);c.rotate(angles);c.fillStyle=type==='farmland'?'#4f762f55':'#456b2326'
 const xs=p.map(([x,z])=>cos(angles)*x+sin(angles)*z),zs=p.map(([x,z])=>cos(angles)*z-sin(angles)*x)
 for(let z=min(...zs);z<max(...zs);z+=k)c.fillRect(min(...xs),z,max(...xs)-min(...xs),k*.28)
 c.restore()
 }
 }
 for(let j=0;j<21000;j++){
 const x=rand(-1700,1700),z=rand(-1950,900)
 c.fillStyle=pick(['#33602f16','#5a6f2f14','#d8d86414','#6f5a3410','#2f5a2c12'])
 c.beginPath();c.ellipse(x,z,rand(4,27),rand(3,17),x,0,6.29);c.fill()
 }
 // Swept yards: packed earth around the walls, fading into the grass.
 for(const [m,col] of [[3.1,'#a89a6430'],[2.1,'#ab9a6a55'],[1.2,'#b3a27a8c']]){
 c.fillStyle=col
 for(const r of [...lots,...built])c.fill(line(yard(r,m)))
 }
 for(const [width,col] of [[3.2,'#2f36241f'],[1.5,'#2d281d3d']]){
 c.lineWidth=width;c.strokeStyle=col
 for(const r of [...lots,...built]){const path=line(r.q);path.closePath();c.stroke(path)}
 }
 c.lineWidth=1.5;c.strokeStyle='#a8a391';c.stroke(walkPath(walks))
 for(const wet of [true,false])for(const pass of [0,1]){
 for(const {type,path,w,verge,color} of paths){
 if(wet!==!!water[type])continue
 c.lineWidth=pass?w:w+(wet?3:verge)
 // Beds are damp earth. The water itself is a mesh of its own, see air.js.
 c.strokeStyle=wet?(pass?'#6a7152':'#6f7c4c'):pass?color:'#a39a87';c.stroke(path)
 }
 }
 c.fillStyle='#7f7d78';c.fill(busLot);c.fill(apron);c.fill(forecourt)
 })
}
// Survey triangles outside the detailed village, for the wide map only.
function horizon(material){
 const pos=[],uv=[],idx=[]
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const x=X0+i*dx,z=Z0+j*dx,n=j*size+i
 pos.push(x,ht(i,j),z)
 if(i&&j&&!(x>left&&x<=right&&z>top&&z<=bottom))idx.push(n-size-1,n-1,n-size,n-1,n,n-size)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
 const m=mesh(scene,geo,material);m.castShadow=false;m.name='Medan sekitar'
}
function surface(world){
 const map=sheet=paint()
 map.anisotropy=8
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const mat=new T.MeshLambertMaterial({map})
 mat.name='Tanah Nyatnyono'
 mat.onBeforeCompile=s=>{
 s.uniforms.tar={value:tar.map};s.uniforms.soil={value:soil.map};s.uniforms.talud={value:rock.map}
 s.uniforms.localTex={value:fine};s.uniforms.focus={value:focus}
 // The ground sheet is projected from above, so the mesh needs no UVs.
 s.vertexShader='varying vec3 land;varying float steep;\n'+s.vertexShader.replace('#include <uv_vertex>',`
 vMapUv=vec2(.5+position.x/${span}.,.5-(position.z+400.)/${span}.);`)
 .replace('#include <begin_vertex>','#include <begin_vertex>\n land=position;steep=1.-normal.y;')
 s.fragmentShader='uniform sampler2D tar,soil,talud;uniform vec2 focus;uniform sampler2D localTex;varying vec3 land;varying float steep;\n'+s.fragmentShader
 s.fragmentShader=(world?coastShader:'')+s.fragmentShader.replace('#include <map_fragment>',`
 ${world?`
 vec2 localPos=land.xz;
 float outwards=margin(localPos);
 if(outwards>${forestWidth}.)discard;
 `:`
 vec2 edge=abs(vMapUv-.5);
 float t=smoothstep(.448,.494,max(edge.x,edge.y));
 `}
 vec2 uv2=(vMapUv-focus)*14.25;
 vec4 ink=texture2D(localTex,uv2+.5);
 float fade=1.-smoothstep(.39,.49,max(abs(uv2.x),abs(uv2.y)));
 // Two turned layers of tarmac, mixed in broad patches: no repeating crack.
 vec2 lay=vMapUv*565.;
 float mend=smoothstep(.36,.64,.5+.27*sin(land.x*.137+1.9*sin(land.z*.061))+.27*sin(land.z*.119+1.7*sin(land.x*.073)));
 vec3 grit=mix(texture2D(tar,lay).rgb,texture2D(tar,mat2(.79,.61,-.61,.79)*lay*.73+.37).rgb,mend);
 vec3 road=ink.rgb*(.32+7.2*grit);
 vec3 base=texture2D(map,vMapUv).rgb;
 float blade=texture2D(soil,vMapUv*480.).r,broad=texture2D(soil,vMapUv*61.).g;
 base*=mix(1.,.5+blade*3.1,.7)*mix(1.,.62+broad*2.4,.42);
 // Cut banks show stone lining. Steeper means more stone, less grass.
 float bank=smoothstep(.13,.3,steep+(blade-.16)*.5);
 vec3 wall=texture2D(talud,vec2(land.x+land.z,land.y*1.25)*.31).rgb*vec3(1.45,1.32,1.08);
 base=mix(base,mix(wall,base,.28),bank*.86);
 vec3 ground=mix(base,road,ink.a*fade);
 ${world?`
 vec3 cover=mix(vec3(.073,.157,.043),vec3(.41,.32,.14),smoothstep(90.,99.,outwards));
 float trail=abs(localPos.y+1780.+.24*sin(localPos.x*.36));
 cover=mix(cover,vec3(.385,.265,.135),smoothstep(1801.,1808.,localPos.x)*(1.-smoothstep(1.1,1.67,trail)));
 cover*=.58+texture2D(soil,vMapUv*580.).r*2.7;
 diffuseColor.rgb*=mix(ground,cover,smoothstep(0.,7.,outwards));
 `:`diffuseColor.rgb*=mix(ground,vec3(.058,.203,.098),t);`}`)
 }
 mat.customProgramCacheKey=()=>world?'desa-pesisir':'desa-peta'
 const terrain=ground(scene,mat,world?{keep:(x,z,r)=>edgeDistance(x,z)<=forestWidth+r}:{})
 if(!world)horizon(mat)
 animate.push((t,camera)=>terrain.update(camera))
 return terrain
}
// Verandas and front steps the player can walk on, in 12 m cells.
const decks=new Map(),deckKey=(x,z)=>Math.floor(x/12)*100003+Math.floor(z/12)
function deckAt(x,z){
 const list=decks.get(deckKey(x,z))
 if(list)for(const d of list){
  const u=(x-d.x)*d.ux+(z-d.z)*d.uz,v=(x-d.x)*d.vx+(z-d.z)*d.vz
  if(u>=d.l&&u<=d.r&&v>=d.a&&v<=d.b)return d
 }
}
export function deckFloor(x,z,base){
 const deck=deckAt(x,z)
 return deck?max(base,deck.y):base
}
// Sample only at foot contact. Reuse the painted paths in village coordinates,
// not texture pixels: the fine sheet moves with the camera.
export function pavingAt(x,z){
 if(martTile(x,z))return 'keramik'
 const deck=deckAt(x,z)
 if(deck)return deck.finish
 const c=fine.image.getContext('2d')
 c.save();c.resetTransform();c.lineCap=c.lineJoin='round'
 let paved=c.isPointInPath(busLot,x,z)||c.isPointInPath(apron,x,z)||c.isPointInPath(forecourt,x,z)
 if(!paved)for(const p of plazas){
  c.lineWidth=p.w
  if(c.isPointInStroke(p.path,x,z)){paved=true;break}
 }
 c.restore()
 if(paved)return 'beton'
 const road=nearestStreet(x,z,.96)
 if(!road)return
 if(road.gap<=0)return roadFinish(road.s,x,z)
 // On the pavement and drain covers of the main road the gap stays at 1 cm.
 return road.s.main&&road.gap<=.01?'beton':'kerikil'
}
// Generated houses: one entry per rectangle of the site plan.
function blocks({polygon,coast}){
 const sites=[]
 for(const r of lots){
 if(coast&&edgeDistance(r.x,r.z)>-6)continue
 const site={...layout(r),bottom:r.bottom,floor:r.floor},{q,w,d}=site
 const ux=(q[1][0]-q[0][0])/w,uz=(q[1][1]-q[0][1])/w,vx=(q[3][0]-q[0][0])/d,vz=(q[3][1]-q[0][1])/d
 const at=(x,z)=>[q[0][0]+ux*x+vx*z,q[0][1]+uz*x+vz*z]
 const outline=([l,e,a,b])=>[at(l,a),at(e,a),at(e,b),at(l,b)]
 site.plan=rooms(site)
 for(const part of site.plan.solid)polygon(outline(part))
 for(const part of site.plan.open)polygon(outline(part),true)
 const drop=(u,v)=>{const [a,b]=at(u,v);return r.floor-elevation(a,b)}
 const [sx,sz]=at(site.plan.door[0],0),street=nearestStreet(sx,sz,5)
 site.rise=max(0,drop(site.plan.door[0],-.55))
 site.stairs=stairs(site.plan,r.floor,w,street?street.gap-.08:5,drop)
 const finish=site.style||site.kind===1||site.kind===4?'keramik':site.kind===3?'kayu':'beton'
 const levels=[...site.plan.open.map(([l,e,a,b])=>({l,r:e,a,b,y:r.floor,finish})),...site.stairs.map(k=>({...k,finish:'beton'}))]
 for(const k of levels){
  Object.assign(k,{x:q[0][0],z:q[0][1],ux,uz,vx,vz})
  const xs=[],zs=[]
  for(const [x,z] of [at(k.l,k.a),at(k.r,k.a),at(k.r,k.b),at(k.l,k.b)]){xs.push(x);zs.push(z)}
  for(let i=Math.floor(min(...xs)/12);i<=Math.floor(max(...xs)/12);i++)for(let j=Math.floor(min(...zs)/12);j<=Math.floor(max(...zs)/12);j++){
   const id=i*100003+j
   if(!decks.has(id))decks.set(id,[])
   decks.get(id).push(k)
  }
 }
 sites.push(site)
 }
 return sites
}
export function buildGeo({polygon,collect,coast=false}){
 if(!shaped)prepare()
 const sites=blocks({polygon,coast})
 createMart(pilgrim,scooter,coast)
 fieldDetails(elevation,label,collect)
 const terrain=surface(coast)
 buildHouses(scene,sites,warm,animate,{stream:coast})
 if(typeof QA!=='undefined'&&QA)window.housing={sites,terrain}
 if(coast)buildCoast({T,scene,animate,elevation})
 roadEdges({height:elevation,walks,polygon,collect})
 const flowing=streams({polygon,keep:(x,z)=>!coast||edgeDistance(x,z)<forestWidth-4})
 if(typeof QA!=='undefined'&&QA)window.housing.streams=flowing
 ziarah(elevation,{collect,world:coast});return terrain
}
