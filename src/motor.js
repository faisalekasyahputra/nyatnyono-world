import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A single 256x256 nearest-filtered atlas. Each cell is one painted material.
let prototype
function build(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 const cells=[
 ['#700e16','#e42320','#ff6442'],['#951618','#ff3921','#ffafa0'],['#400e16','#9e111a','#ef3122'],['#111215','#27272d','#434343'],
 ['#1c1b20','#464447','#76726a'],['#111114','#1c1d20','#393a39'],['#222325','#454544','#82817c'],['#474543','#8c8c88','#dfdbcd'],
 ['#93a1ae','#ebf6ff','#ffffff'],['#8b3610','#fc8821','#ffe694'],['#73131d','#d91020','#ff614c'],['#2b3038','#525359','#979b9e'],
 ['#201f25','#363735','#64635f'],['#ada982','#f0e6b4','#fffde6'],['#4c4646','#717475','#bfc5c6'],['#880f13','#f6311b','#ffd1ab']
 ]
 let seed=572
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const [i,cols] of cells.entries()){
 const colors=cols.map(c=>new T.Color(c))
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const line=y+x*.23
 const shine=Math.max(0,1-Math.abs(line-10)*.33)
 const level=T.MathUtils.clamp(.70-y*.019+shine*.48+random()*.26+((x+y)%2)*.093,0,1.4)
 const base=colors[0].clone().lerp(colors[1],Math.min(1,level))
 if(level>1)base.lerp(colors[2],(level-1)*2.3)
 if(i===8&&x%5===0)base.multiplyScalar(.82)
 if(i===5&&y%6===1)base.multiplyScalar(.72)
 ctx.fillStyle='#'+base.getHexString();ctx.fillRect(i%4*32+x,Math.floor(i/4)*32+y,1,1)
 }
 }
 // Small lettering and decals share the same texture as the panels.
 ctx.fillStyle='#14161b';ctx.fillRect(128,0,128,40)
 ctx.font='italic 900 22px Arial';ctx.fillStyle='#f7f6ee';ctx.fillText('HONDA',156,28,94)
 for(let i=0;i<4;i++)ctx.fillRect(134+i*2,12+4*i,20-4*i,3)
 ctx.fillStyle='#b10f1a';ctx.fillRect(128,48,128,80)
 for(const [x,y,c] of [[131,119,'#f9e3d0'],[150,116,'#2b2025'],[170,109,'#e5cabe']]){
 ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+18,y);ctx.lineTo(x+72,51);ctx.fill()
 }
 ctx.save();ctx.translate(134,78);ctx.rotate(.18);ctx.font='italic 900 33px Arial'
 ctx.strokeStyle='#ffffff';ctx.lineWidth=5;ctx.strokeText('BeAT',0,0,112);ctx.fillStyle='#15171d';ctx.fillText('BeAT',0,0,112);ctx.restore()
 const texture=new T.CanvasTexture(canvas)
 texture.name='Cat merah dan logam';texture.colorSpace=T.SRGBColorSpace
 texture.magFilter=T.NearestFilter;texture.minFilter=T.NearestMipmapLinearFilter
 const parts=[]
 const vec=(...p)=>new T.Vector3(...p)
 function put(geo,id){
 const g=geo.index?geo.toNonIndexed():geo
 g.computeVertexNormals()
 for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name)
 const uv=g.attributes.uv
 for(let i=0;i<uv.count;i++){
 const [x,y,w,h]=id===16?[128,0,128,40]:id===17?[128,48,128,80]:[(id%4)*32,Math.floor(id/4)*32,32,32]
 uv.setXY(i,(x+1+uv.getX(i)*(w-2))/256,1-(y+1+(1-uv.getY(i))*(h-2))/256)
 }
 parts.push(g)
 }
 function quad(id,a,b,c,d,uv=[0,0,1,0,1,1,0,1]){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3))
 geo.setAttribute('uv',new T.Float32BufferAttribute([...uv.slice(0,6),...uv.slice(0,2),...uv.slice(4,8)],2))
 put(geo,id)
 }
 function bar(id,a,b,r,R=r,n=7){
 const dir=vec(...b).sub(vec(...a)),m=vec(...a).lerp(vec(...b),.5)
 const g=new T.CylinderGeometry(R,r,dir.length(),n)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.normalize()))
 put(g.translate(m.x,m.y,m.z),id)
 }
 function loft(id,sections,vertical=false){
 const rings=sections.map(([z,lo,hi,w])=>[[.75,0],[1,.24],[.95,.76],[.59,.98],[0,1],[-.59,.98],[-.95,.76],[-1,.24],[-.75,0]].map(([u,v])=>{
 const h=lo+(hi-lo)*v
 return vertical?[u*w,z,h]:[u*w,h,z]
 }))
 for(let j=1;j<rings.length;j++)for(let i=0;i<9;i++){
 const k=(i+1)%9,a=rings[j-1],b=rings[j]
 const u=(j-1)/(rings.length-1),v=j/(rings.length-1),lo=Math.min(i,8-i)*.24,hi=Math.min(k,8-k)*.24
 quad(id,a[i],a[k],b[k],b[i],[u,lo,u,hi,v,hi,v,lo])
 }
 for(const ring of [rings[0],rings.at(-1)])for(let k=1;k<ring.length-1;k+=2){
 const end=Math.min(ring.length-1,k+2)
 if(k+2===end)quad(id,ring[0],ring[k],ring[k+1],ring[end])
 else{
 const a=ring[0],b=ring[k],c=ring[k+1]
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3))
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
 put(geo,id)
 }
 }
 }
 // Wheels, ventilated front hub, alloy spokes and swing arm.
 for(const z of [-.602,.602]){
 const tire=new T.TorusGeometry(.215,.054,6,14).rotateY(Math.PI/2).translate(0,.269,z)
 put(tire,5)
 put(new T.TorusGeometry(.172,.019,5,14).rotateY(Math.PI/2).translate(0,.269,z),6)

 bar(6,[-.062,.269,z],[.062,.269,z],.052,.052,10)
 for(let i=0;i<5;i++){
 const a=i*Math.PI*.4
 bar(3,[0,.269+.03*Math.cos(a),z+.03*Math.sin(a)],[0,.269+.172*Math.cos(a+.2),z+.172*Math.sin(a+.2)],.026,.016,5)
 }
 }
 bar(7,[-.042,.269,.602],[-.05,.269,.602],.102,.102,12)
 for(let i=0;i<12;i++){
 const a=i*Math.PI/6,y=.269+.08*Math.sin(a),z=.602+.08*Math.cos(a)
 bar(5,[-.051,y,z],[-.052,y,z],.006,.006,5)
 }
 bar(6,[-.052,.269,.602],[-.059,.269,.602],.058,.058,9)
 for(const s of [-1,1]){
 bar(6,[s*.077,.264,.61],[s*.077,.485,.535],.026,.025)
 bar(7,[s*.077,.485,.535],[s*.077,.65,.48],.016,.016)
 bar(6,[s*.08,.28,-.61],[s*.13,.295,-.14],.055,.065)
 bar(3,[s*.11,.269,-.61],[s*.135,.61,-.53],.028)
 bar(7,[s*.095,.269,.602],[s*.07,.269,.602],.022)
 }
 // Underbody, foot well and saddle.
 loft(3,[[-.818,.6,.74,.103],[-.6,.556,.74,.15],[-.42,.49,.711,.171],[-.265,.202,.693,.18],[-.131,.162,.635,.147],[.012,.147,.237,.172],[.336,.162,.232,.186],[.431,.24,.384,.147]])
 loft(12,[[-.114,.223,.254,.174],[.321,.217,.257,.178]])
 loft(3,[[-.814,.774,.83,.131],[-.737,.743,.87,.172],[-.58,.717,.856,.187],[-.354,.685,.806,.196],[-.201,.655,.78,.184],[-.093,.652,.768,.166],[-.05,.656,.714,.128]])
 loft(3,[[-.875,.657,.767,.14],[-.701,.596,.761,.179],[-.423,.503,.725,.196],[-.21,.419,.696,.194],[-.085,.388,.682,.161],[-.055,.448,.676,.117]])
 for(const s of [-1,1]){
 const p=(x,y,z)=>[s*x,y,z]
 const a=p(.153,.772,-.84),b=p(.215,.723,-.606),c=p(.222,.568,-.405),d=p(.184,.298,-.14),e=p(.213,.412,-.341),f=p(.206,.578,-.627)
 quad(0,f,e,c,b)
 quad(0,e,d,p(.205,.458,-.265),c)
 quad(2,a,f,b,p(.188,.76,-.714))
 quad(0,p(.195,.715,-.615),p(.222,.568,-.405),p(.215,.568,-.254),p(.2,.673,-.31))
 quad(17,p(.218,.556,-.582),p(.233,.449,-.343),p(.238,.599,-.318),p(.222,.723,-.64),s===-1?[0,0,1,0,1,1,0,1]:[1,0,0,0,0,1,1,1])
 quad(1,p(.213,.406,-.34),p(.186,.299,-.144),p(.205,.38,-.203),p(.226,.464,-.318))
 bar(3,p(.176,.696,-.651),p(.17,.822,-.797),.017)
 bar(3,p(.17,.822,-.797),p(.109,.865,-.877),.017)
 bar(3,p(.109,.865,-.877),p(0,.87,-.9),.017)
 for(let j=0;j<9;j++)bar(7,p(.115,.311+.029*j,-.602+.005*j),p(.115,.32+.029*j,-.6+.005*j),.035,.035,8)
 quad(3,p(.087,.325,-.886),p(.092,.354,-.939),p(.132,.73,-.866),p(.14,.671,-.687))
 quad(6,p(.093,.331,-.921),p(.099,.364,-.937),p(.14,.723,-.865),p(.145,.712,-.85))
 }
 quad(3,[-.092,.341,-.932],[.092,.341,-.932],[.135,.693,-.867],[-.135,.693,-.867])
 loft(10,[[-.906,.668,.761,.108],[-.812,.662,.782,.143]])
 bar(3,[-.175,.337,-.779],[-.168,.243,-.271],.068,.056,8)
 quad(6,[-.245,.321,-.737],[-.231,.237,-.342],[-.226,.29,-.389],[-.243,.39,-.768])
 bar(7,[-.176,.34,-.784],[-.175,.337,-.778],.052)
 bar(3,[-.176,.341,-.786],[-.176,.34,-.784],.034)
 bar(3,[.174,.305,-.64],[.144,.31,-.22],.088,.107,8)
 bar(6,[.147,.24,-.121],[.218,.018,-.272],.014)
 // Stepped fairing, swept lenses, mudguard and handlebar pod.
 loft(3,[[.156,.27,.361,.178],[.296,.249,.421,.202],[.442,.275,.442,.198],[.649,.307,.504,.177],[.875,.382,.49,.131],[.993,.405,.488,.082]],true)
 loft(0,[[.577,.358,.45,.177],[.664,.362,.53,.207],[.796,.371,.527,.206],[.937,.362,.48,.182]],true)
 loft(0,[[.382,.459,.538,.066],[.47,.448,.574,.098],[.589,.537,.604,.119],[.718,.542,.587,.113],[.854,.512,.526,.066]])
 for(const s of [-1,1]){
 const p=(x,y,z)=>[x*s,y,z]
 const tip=p(0,.619,.677),wing=p(.096,.64,.65),edge=p(.188,.772,.537),top=p(.182,.934,.394)
 const brow=p(0,.704,.655),side=p(.083,.726,.642)
 const nose=p(0,.952,.472)
 quad(0,brow,side,top,nose,[.04,.06,.95,.13,1,.91,.15,1])
 quad(0,side,p(.184,.839,.496),p(.181,.932,.427),top)
 quad(3,p(.189,.314,.31),p(.137,.5,.43),wing,p(.207,.669,.363))
 quad(0,p(.21,.549,.351),p(.113,.552,.522),wing,p(.218,.673,.384))
 quad(2,p(.218,.673,.384),wing,edge,top)
 quad(3,p(0,.577,.523),tip,wing,p(.13,.53,.469))
 quad(8,tip,wing,side,brow,[.03,.06,.99,.07,.94,.87,.05,.84])
 quad(8,p(0,.637,.678),p(.096,.66,.654),p(.086,.691,.651),p(0,.67,.674))
 quad(8,wing,edge,p(.184,.836,.499),side)
 quad(8,p(.093,.673,.652),p(.163,.761,.563),p(.173,.805,.534),p(.091,.7,.645))
 quad(9,p(.155,.759,.573),p(.17,.774,.554),p(.168,.793,.547),p(.149,.773,.583))
 quad(0,p(.172,.835,.505),p(.199,.856,.454),top,p(.16,.914,.449))
 quad(0,p(.078,.722,.642),p(.181,.841,.501),p(.183,.938,.405),p(.101,.95,.466))
 // Mirror, switch housing and levers.
 bar(3,p(.149,1.034,.437),p(.171,1.156,.438),.012,.008)
 bar(3,p(.171,1.156,.438),p(.282,1.226,.408),.008)
 put(new T.SphereGeometry(1,9,5).scale(.09,.054,.038).rotateZ(.16*s).translate(s*.282,1.229,.412),3)
 put(new T.SphereGeometry(1,9,5).scale(.078,.045,.012).rotateZ(.16*s).translate(s*.282,1.23,.387),11)
 bar(3,p(.156,1.036,.434),p(.211,1.035,.424),.038,.039)
 bar(3,[s*.145,1.027,.447],[s*.351,1.027,.389],.021,.024)
 bar(7,[s*.21,1.012,.482],[s*.322,.992,.456],.009)
 }
 loft(0,[[.97,.362,.535,.06],[1.02,.35,.549,.166],[1.076,.364,.512,.165],[1.101,.391,.482,.084]],true)
 quad(11,[-.022,1.038,.55],[.022,1.038,.55],[.082,1.102,.481],[-.082,1.102,.481])
 quad(0,[-.181,.928,.399],[.181,.928,.399],[.075,.956,.479],[-.075,.956,.479])
 bar(3,[0,.866,.519],[0,.889,.557],.025)
 quad(16,[-.123,.864,.579],[.123,.864,.579],[.123,.917,.542],[-.123,.917,.542])
 for(let i=0;i<3;i++)bar(5,[-.048,.766+i*.016,.62-i*.011],[.048,.766+i*.016,.62-i*.011],.006)
 
 const geometry=mergeGeometries(parts)
 const mat=new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:.74,metalness:.06,flatShading:true})
 const bike=new T.Mesh(geometry,mat)
 bike.name='Skuter merah Nyatnyono';bike.castShadow=bike.receiveShadow=true
 return bike
}
export function motorMerah(){
 prototype??=build()
 return prototype.clone()
}
