import {archHeight} from './tangga.js'
import {fieldDetails,observedPaving} from './field.js'
import {martGrade,createMart} from './mart.js'
import {T,scene,land,V,C,Patch,mesh,stone,blob,pole,box,texture,rand,pick,cos,sin,min,max,abs,animate} from './kit.js'
import {tar,soil,clay,ziarah,compound,pilgrim,scooter,label} from './ziarah.js'
import {approach,gatePoint,stairBase,stairRise,stepsAt} from './lintasan.js'
import {buildCoast,coastShader,edgeDistance,forestWidth} from './coast.js'
import raw from './map.json'
import {buildings,widths as streets,coversRoad} from './roadside.js'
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
function grade(x,z,y){
 const blend=(r,v)=>{y+=(v-y)*(1-T.MathUtils.smoothstep(r,0,10))}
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
 y+=(-33.31-y)*(1-T.MathUtils.smoothstep(edge,0,5))
 }
 // Continuous street grade across the junction. Keep the porch level and the
 // pavement below its sill up to the west gate. Rise more quickly past it.
 if(x>150&&x<204&&z> -149&&z< -103){
 const west=180.4-x
 const rise=west*.052+max(0,west-11.5)*.033
 const lane=max(0,z+128)*.066*T.MathUtils.smoothstep(x,176,181)
 const grade=-32.686+rise+lane
 const edge=max(160-x,x-194,-137-z,z+120)
 y+=(grade-y)*(1-T.MathUtils.smoothstep(edge,0,10))
 // Small level shoulder below the orange tiles of the musala.
 const along=(x-173.4)*cos(1.18)-(z+115.81)*sin(1.18)
 const depth=(x-173.4)*sin(1.18)+(z+115.81)*cos(1.18)
 const apron=max(abs(along)-5.42,abs(depth-1.28)-1.58)
 y+=(-31.914-y)*(1-T.MathUtils.smoothstep(apron,0,2.15))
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
 y+=(stairBase+stairRise*stepsAt(z)-y)*(1-T.MathUtils.smoothstep(edge,0,1))
 }
 return martGrade(x,z,y)
}
export function elevation(x,z){return grade(x,z,sample(x,z))}
function sample(x,z){
 const u=(x-X0)/dx,v=(z-Z0)/dx,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 if(i<0||j<0||i>=size-1||j>=size-1)return 0
 // Interpolate over the same diagonal as the displayed terrain.
 const B=ht(i+1,j),D=ht(i,j+1)
 return a+b<1?ht(i,j)*(1-a-b)+B*a+D*b:ht(i+1,j+1)*(a+b-1)+B*(1-b)+D*(1-a)
}
const zone={residential:'#b5c184',meadow:'#b1cb58',orchard:'#739e3c',farmland:'#bad455',wood:'#417c46',forest:'#376941',scrub:'#709444',water:'#55bac5',parking:'#c2bca4',industrial:'#b3aa93',recreation_ground:'#8ebf60',aquaculture:'#69b6ab',cemetery:'#92b888'}
const widths={...streets,stream:4.6}
const paths=ways.map(([id,type,pts])=>({id,type,pts,path:line(pts),w:widths[type]||3}))
// Paved forecourts and the pedestrian approach are visual additions.
paths.push({type:'plaza',w:5.52,path:line([[177,-130.23],[182.62,-130.44],[181.81,-124.14]])},{type:'plaza',w:10.84,path:line([[180,-143.6],[184,-145.1],[191,-147.61]])},{type:'plaza',w:4.25,path:line(approach)},{type:'plaza',w:10.4,path:line([[-249,-144],[-218,-156],[-211.5,-159.5]])},
 {type:'plaza',w:14.8,path:line([[-26,-93],[-44,-92],[-52,-87]])},
 {type:'plaza',w:8,path:line([[-55,-85],[-72,-75],[-86,-68]])},
 {type:'plaza',w:4.4,path:line([[-135,-76],[-131,-76],[-131,-33]])})
function line(p){
 const path=new Path2D()
 p.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));return path
}
const streetPaths=new Map(paths.map(p=>[p.id,p.path]))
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
 for(const water of [true,false])for(const border of [true,false]){
 for(const {type,path,w} of paths){
 if(water!==(type==='stream'))continue
 c.lineWidth=w+(border?(water?3:1.9):0)
 c.strokeStyle=water?(border?'#477d54':'#518a8d'):border?'#a39a87':w<3?'#ecd5a8':w<5?'#817f78':'#777676';c.stroke(path)
 }
 }
 c.fillStyle='#8b8982';c.fill(forecourt)
 c.save()
 // Unmarked asphalt at the small Y junction and side lane.
 c.beginPath();c.rect(x-128,z-128,256,256)
 c.moveTo(152,-138);c.lineTo(200,-145);c.lineTo(185,-98);c.lineTo(164,-98);c.lineTo(152,-128);c.closePath()
 c.clip('evenodd')
 c.lineWidth=.135;c.lineCap='butt';c.strokeStyle='#dedbd0';c.setLineDash([2.65,4.1])
 for(const {type,path} of paths)if(type==='tertiary')c.stroke(path)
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
function surface(world){
 const res=4096
 const map=texture(res,res,(c,w)=>{
 c.scale(w/span,w/span);c.translate(span/2,span/2+400)
 c.fillStyle='#8fb851';c.fillRect(-2000,-2400,4000,4000)
 const mask=document.createElement('canvas');mask.width=mask.height=1824
 const m=mask.getContext('2d',{willReadFrequently:true})
 m.scale(.5,.5);m.translate(span/2,span/2+400)
 c.lineCap=m.lineCap=c.lineJoin=m.lineJoin='round'
 for(const [,type,p] of areas){
 const path=line(p);c.fillStyle=zone[type]||'#88b64c';c.fill(path)
 m.fillStyle=({residential:'#440000',orchard:'#aa0000',wood:'#ff0000',forest:'#ff0000',scrub:'#990000'})[type]||'#000';m.fill(path)
 if(['farmland','orchard','meadow'].includes(type)){
 const angles=rand(-1,1),k=type==='orchard'?6:3
 c.save();c.clip(path);c.rotate(angles);c.fillStyle='#456b2333'
 const xs=p.map(([x,z])=>cos(angles)*x+sin(angles)*z),zs=p.map(([x,z])=>cos(angles)*z-sin(angles)*x)
 for(let z=min(...zs);z<max(...zs);z+=k)c.fillRect(min(...xs),z,max(...xs)-min(...xs),k*.28)
 c.restore()
 }
 }
 for(let j=0;j<18000;j++){
 const x=rand(-1700,1700),z=rand(-1800,950)
 c.fillStyle=pick(['#43733d10','#5570400e','#fae62811'])
 c.beginPath();c.ellipse(x,z,rand(6,29),rand(4,19),x,0,6.29);c.fill()
 }
 for(const [,p] of buildings){
 const path=line(p)
 m.lineWidth=6;m.fillStyle=m.strokeStyle='#000';m.fill(path);m.stroke(path)
 for(const [size,col] of [[6,'#3546262a'],[3,'#33270f44']]){
 c.lineWidth=size;c.strokeStyle=col;c.stroke(path)
 }
 }
 for(const water of [true,false])for(const pass of [0,1]){
 for(const {type,path,w} of paths){
 if(water!==(type==='stream'))continue
 if(pass===0){m.lineWidth=w+6;m.strokeStyle='#000';m.stroke(path)}
 c.lineWidth=pass?w:w+(water?3:1.9)
 c.strokeStyle=water?(pass?'#518a8d':'#477d54'):pass?(w<3?'#ecd5a8':w<5?'#817f78':'#777676'):'#a39a87';c.stroke(path)
 }
 }
 c.fillStyle='#7f7d78';c.fill(busLot);c.fill(apron);c.fill(forecourt)
 const pixels=m.getImageData(0,0,1824,1824).data
 for(let j=0;j<85000;j++){
 const x=rand(-1620,1620),z=rand(-2025,835),i=Math.floor((x+1824)/2),k=Math.floor((z+2224)/2)
 const p=(k*1824+i)*4,dist=Math.hypot(x,z+120)
 const weight=pixels[p+3]?pixels[p]/255:.15
 if(rand()>weight*(dist<650?1:.52))continue
 if(x>157&&x<199&&z> -163&&z< -107)continue
 if(Math.hypot(x-gatePoint[0],z-gatePoint[1])<43)continue
 if(x> -126&&x< -14&&z< -42&&z> -122||Math.hypot(x+144,z+74)<23||Math.hypot(x+241,z+147)<39)continue
 const r=rand(2.1,5.4),y=elevation(x,z)
 const color=pick([0x32683f,0x265b38,0x4b782f,0x587a32,0x436831,0x819143,0x406d39])
 if(world&&edgeDistance(x,z)>0)continue
 if(lotEdge(x,z)<r||apronContains(x,z,r)||coversRoad(x,z,r))continue
 c.fillStyle='#233f2477';c.beginPath();c.ellipse(x+r*.28,z,r*1.16,r,.1,0,6.29);c.fill()
 world?.trunk(x,z,dist<550?r*.13:r*.69)
 stone(land,color,x,y+r*.97,z,r,r*1.32,r)
 if(dist<550){
 blob(land,color,x+r*.51,y+r*1.57,z,r*.71,r*.89,r*.77)
 pole(land,0x835331,x,y+r*.49,z,r*.13,r*1.52)
 }
 }
 })
 map.anisotropy=8
 const pos=[],uv=[],idx=[]
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
 const x=X0+i*dx,z=Z0+j*dx,n=j*size+i
 pos.push(x,ht(i,j),z);uv.push(.5+x/span,.5-(z+400)/span)
 if(world&&edgeDistance(x,z)>forestWidth+dx*1.42)continue
 if(i&&j&&!(x>990&&x<=1050&&z> -1130&&z<= -1070)&&!(x>90&&x<=240&&z> -350&&z<= -200)&&!(x>150&&x<=210&&z> -200&&z<= -80)&&!(x> -330&&x<=30&&z> -230&&z<=10))idx.push(n-size-1,n-1,n-size,n-1,n,n-size)
 }
 for(let z=-1130;z<=-1070;z++)for(let x=990;x<=1050;x++){
 const n=pos.length/3
 pos.push(x,elevation(x,z),z);uv.push(.5+x/span,.5-(z+400)/span)
 if(z> -1130&&x>990)idx.push(n-62,n-1,n-61,n-1,n,n-61)
 }
 for(let z=-350;z<=-200;z+=2)for(let x=90;x<=240;x+=2){
 const n=pos.length/3
 pos.push(x,elevation(x,z),z);uv.push(.5+x/span,.5-(z+400)/span)
 if(z> -350&&x>90)idx.push(n-77,n-1,n-76,n-1,n,n-76)
 }
 for(let z=-200;z<=-80;z++)for(let x=150;x<=210;x++){
 const n=pos.length/3
 pos.push(x,elevation(x,z),z);uv.push(.5+x/span,.5-(z+400)/span)
 if(z> -200&&x>150)idx.push(n-62,n-1,n-61,n-1,n,n-61)
 }
 for(let z=-230;z<=10;z+=2)for(let x=-330;x<=30;x+=2){
 const n=pos.length/3
 pos.push(x,elevation(x,z),z);uv.push(.5+x/span,.5-(z+400)/span)
 if(z> -230&&x> -330)idx.push(n-182,n-1,n-181,n-1,n,n-181)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const mat=new T.MeshLambertMaterial({map})
 mat.onBeforeCompile=s=>{
 s.uniforms.tar={value:tar.map};s.uniforms.soil={value:soil.map}
 s.uniforms.localTex={value:fine};s.uniforms.focus={value:focus}
 s.fragmentShader='uniform sampler2D tar,soil;uniform vec2 focus;uniform sampler2D localTex;\n'+s.fragmentShader
 s.fragmentShader=(world?coastShader:'')+s.fragmentShader.replace('#include <map_fragment>',`
 ${world?`
 vec2 localPos=(vMapUv-.5)*vec2(${span}.,-${span}.)-vec2(0.,400.);
 float outwards=margin(localPos);
 if(outwards>${forestWidth}.)discard;
 `:`
 vec2 edge=abs(vMapUv-.5);
 float t=smoothstep(.448,.494,max(edge.x,edge.y));
 `}
 vec2 uv2=(vMapUv-focus)*14.25;
 vec4 ink=texture2D(localTex,uv2+.5);
 float fade=1.-smoothstep(.39,.49,max(abs(uv2.x),abs(uv2.y)));
 vec3 road=ink.rgb*(.32+7.2*texture2D(tar,vMapUv*565.).rgb);
 vec3 base=texture2D(map,vMapUv).rgb;
 base*=mix(vec3(1.),.52+texture2D(soil,vMapUv*480.).rrr*3.,.64);
 vec3 ground=mix(base,road,ink.a*fade);
 ${world?`
 vec3 cover=mix(vec3(.073,.157,.043),vec3(.41,.32,.14),smoothstep(90.,99.,outwards));
 float trail=abs(localPos.y+1780.+.24*sin(localPos.x*.36));
 cover=mix(cover,vec3(.385,.265,.135),smoothstep(1801.,1808.,localPos.x)*(1.-smoothstep(1.1,1.67,trail)));
 cover*=.58+texture2D(soil,vMapUv*580.).r*2.7;
 diffuseColor.rgb*=mix(ground,cover,smoothstep(0.,7.,outwards));
 `:`diffuseColor.rgb*=mix(ground,vec3(.058,.203,.098),t);`}`)
 }
 mat.customProgramCacheKey=()=>world?'village-coast':'village-map'
 const t=mesh(scene,geo,mat);t.castShadow=false
 return t
}
const wallArt=texture(256,128,(c,w,h)=>{
 c.fillStyle='#fff';c.fillRect(0,0,w,h)
 c.fillStyle='#999187';c.fillRect(0,112,w,16)
 c.fillStyle='#85624c';c.fillRect(27,36,56,61);c.fillRect(152,35,50,93)
 c.fillStyle='#375160';c.fillRect(31,41,48,52)
 c.fillStyle='#f4dec0';c.fillRect(52,41,5,52);c.fillRect(29,56,52,4)
 const fade=c.createLinearGradient(0,0,0,80);fade.addColorStop(0,'#301e19a6');fade.addColorStop(1,'#29132100');c.fillStyle=fade;c.fillRect(0,0,w,80)
})
const roofArt=texture(128,128,c=>{
 c.fillStyle='#fff';c.fillRect(0,0,128,128)
 for(let i=0;i<16;i++){c.fillStyle='#662c182e';c.fillRect(i*8,0,2,128);c.fillStyle='#502e1824';c.fillRect(0,i*8,128,1)}
})
const facade=new T.MeshLambertMaterial({side:T.DoubleSide,map:wallArt,vertexColors:true})
facade.onBeforeCompile=s=>{
 s.uniforms.warm=warm
 s.fragmentShader='uniform float warm;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
 vec2 w=fract(vMapUv);
 if(w.x>.12 && w.x<.325 && w.y>.271 && w.y<.68) totalEmissiveRadiance += warm*vec3(1.,.56,.105);
 `)
}
const tile=new T.MeshLambertMaterial({side:T.DoubleSide,map:roofArt,vertexColors:true})
const terracotta=[0xa6543c,0xad6947,0x8d5341,0x955641,0xb06845,0x734435,0x943e26,0x995337,0x86563d,0x797f82]
tile.onBeforeCompile=s=>{
 s.uniforms.tiles={value:clay}
 s.fragmentShader='uniform sampler2D tiles;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 float shade=texture2D(tiles,vMapUv).r;
 diffuseColor.rgb*=.53+shade*4.3;`)
}
function blocks(world){
 const cells=new Map()
 for(const [id,p] of buildings){
 if([1396579682,1396579655,1396589308,1396589281,1396589280].includes(id))continue
 if([535722211,1085741481,1411612518,1411612521,1411612524,1396579653].includes(id))continue
 if(id===1411615081||id===1396579624||id===1396579637)continue
 if(compound(id,p,elevation))continue
 if(p.length<3||[1396579728,1396579666,1396579665,1396579722,1396579660,1396579661,1396579662].includes(id))continue
 const [cx,cz]=p[0],key=Math.floor(cx/370)+','+Math.floor(cz/370)
 const base=p.map(([x,z])=>elevation(x,z))
 const low=min(...base)-.55,H=max(...base)+rand(3.25,4.45)+(id%7===0?2.81:0)
 const color=pick([0xffe8b6,0xf2c694,0xffeed1,0xd7f0cc,0xd2e6e3,0xffdda0])
 const roof=pick(terracotta)
 if(world&&edgeDistance(cx,cz)>0)continue
 world?.polygon(p)
 if(!cells.has(key))cells.set(key,[new Patch(),new Patch()])
 const [walls,roofs]=cells.get(key)
 let u=1,v=0,length=0
 for(let i=0;i<p.length;i++){
 const [x,z]=p[i],[X,Z]=p[(i+1)%p.length],l=Math.hypot(X-x,Z-z)
 walls.quad([x,low,z],[X,low,Z],[X,H,Z],[x,H,z],color,max(1,Math.round(l/6)),H-low>7?2:1)
 if(l>length){length=l;u=(X-x)/l;v=(Z-z)/l}
 }
 const local=p.map(([x,z])=>[(x-cx)*u+(z-cz)*v,(z-cz)*u-(x-cx)*v])
 const xs=local.map(a=>a[0]),zs=local.map(a=>a[1]),a=min(...xs),b=max(...xs),c=min(...zs),d=max(...zs)
 const pt=(x,z,y)=>[cx+x*u-z*v,y,cz+x*v+z*u]
 const peak=H+min(4.6,(d-c)*.34,(b-a)*.34),mid=(c+d)/2
 if(p.length===4&&Math.abs(T.ShapeUtils.area(local.map(x=>new T.Vector2(...x))))>.935*(b-a)*(d-c)){
 const f=min((b-a)*.44,(d-c)*.43),A=pt(a-.36,c-.36,H),B=pt(b+.36,c-.36,H),D=pt(a-.36,d+.36,H),E=pt(b+.36,d+.36,H)
 const L=pt(a+f,mid,peak),R=pt(b-f,mid,peak)
 roofs.quad(B,A,L,R,roof,length/4,(d-c)/7,f/4);roofs.quad(D,E,R,L,roof,length/4,(d-c)/7,f/4)
 roofs.tri(A,D,L,roof);roofs.tri(E,B,R,roof)
 }else{
 const tris=T.ShapeUtils.triangulateShape(p.map(a=>new T.Vector2(...a)),[])
 const P=p.map(([x,z])=>[x,H,z])
 for(const [i,j,k] of tris)roofs.tri(P[i],P[j],P[k],roof)
 }
 }
 for(const [wall,roof] of cells.values()){wall.build(scene,facade);roof.build(scene,tile)}
}
export function buildGeo(world){
 blocks(world)
 createMart(pilgrim,scooter,world)
 fieldDetails(elevation,label,world?.collect)
 const terrain=surface(world)
 if(world)buildCoast({T,scene,animate,elevation,coversRoad,polygon:world.polygon})
 ziarah(elevation,world?.collect);return terrain
}
