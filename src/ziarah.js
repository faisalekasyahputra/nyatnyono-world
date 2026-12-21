import {resident} from './npc-memory.js'
import {archHeight,treads} from './tangga.js'
import {bay,pedestrian} from './parking.js'
import {villager} from './villager.js'
import {terminal} from './terminal.js'
import {motorMerah} from './motor.js'
import {userGate} from './gapura.js'
import {T,V,C,scene,group,mesh,box,blob,pole,rod,texture,Patch,rand,pick,PI,tau,cos,sin,max,min,animate,batch} from './kit.js'
import {gatePoint,gateYaw,approachRoute,eastStreet,journey,flights,stairRise,stairBase} from './lintasan.js'
import asphalt from './materials/asphalt_02.jpg'
import stone from './materials/japanese_stone_wall.jpg'
import roof from './materials/clay_roof_tiles.jpg'
import plaster from './materials/grey_plaster.jpg'
import timber from './materials/wood_table.jpg'
import moss from './materials/mossy_stone_wall.jpg'
import grass from './materials/grass_ground.jpg'
const loader=new T.TextureLoader()
const paint=(url,scale=1,shade=0xffffff)=>{
 const map=loader.load(url)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 const mat=new T.MeshLambertMaterial({map,color:C(shade).multiplyScalar(scale),side:T.DoubleSide})
 return mat
}
const stonewall=paint(stone,.48,0xd2d2e0),rock=paint(moss,1.6),wood=paint(timber,1.25),board=paint(timber,2),tile=paint(roof,1.24),white=paint(plaster,2.58,0xf0f6ff),slate=paint(plaster,.28,0xc0cfee)
export const tar=paint(asphalt,1.63,0xf0f0ff),soil=paint(grass,1.35),clay=tile.map
white.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
 diffuseColor.rgb*=mix(vec3(.265,.27,.276),texture2D(map,vMapUv).rgb,.16);`)}
const iron=0x413e38,metal=0xbdbfc2,sand=0xe2d4bf,teak=0x713b23,gold=0xeebe6f,cream=0xfff6df,coal=0x292a2c,green=0x39855c,grey=0x858488
const root=new T.Group()
const panel=new T.PlaneGeometry(1,1)
const screen=(g,mat,x,y,z,w,h)=>mesh(g,panel,mat,x,y,z,w,h,1)
function label(g,lines,x,y,z,w,h,bg='#203b32',fg='#ffe79d'){
 const map=texture(1024,384,(c,W,H)=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(12,12,W-24,H-24)
 c.textAlign='center';c.textBaseline='middle'
 lines.forEach((line,i)=>{c.font='bold '+min(185,Math.round(H*.76/lines.length),Math.round(1670/line.length))+'px Georgia';c.fillText(line,W/2,H*(.5+(i-(lines.length-1)/2)*.76/lines.length),W-60)})
 })
 const material=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x7a7a7a})
 box(g,teak,x,y,z,w+.055,h+.06,.09);screen(g,material,x,y,z+.051,w,h)
}
const carving=new T.MeshLambertMaterial({map:texture(256,1024,c=>{
 c.fillStyle='#7c462a';c.fillRect(0,0,256,1024)
 c.strokeStyle='#ce9954';c.lineWidth=5;c.strokeRect(9,9,238,1006)
 for(let j=0;j<4;j++){
 c.save();c.translate(128,128+j*256)
 for(let i=0;i<12;i++){
 c.rotate(PI/6);c.beginPath();c.ellipse(0,51,19,45,.22,0,tau);c.stroke()
 c.fillStyle='#e5ac58';c.beginPath();c.arc(0,106,5,0,tau);c.fill()
 }
 c.restore()
 }
})})
function column(g,x,y,z,w,h){
 box(g,wood,x,y+h/2,z,w,h,w);screen(g,carving,x,y+h*.53,z+w*.505,w*.85,h*.8)
 for(const j of [0,.11,.88,.98])box(g,j===.11||j===.88?gold:teak,x,y+j*h,z,w*1.2,h*.035,w*1.23)
}
export function hip(g,x,y,z,w,d,r,s=.42,c=tile){
 const m=group(g,x,y,z),p=new Patch(),a=w/2,b=d/2,f=a*s
 const A=[-a,0,b],B=[a,0,b],D=[-a,0,-b],E=[a,0,-b],L=[-f,r,0],R=[f,r,0]
 p.quad(A,B,R,L,cream,w/3.2,b/2.4,(a-f)/3.2);p.quad(E,D,L,R,cream,w/3.2,b/2.4,(a-f)/3.2)
 p.tri(B,E,R,cream,[0,0],[d/3,0],[d/6,r/1.7]);p.tri(D,A,L,cream,[0,0],[d/3,0],[d/6,r/1.7])
 p.build(m,c)
 for(const [a,b] of [[A,L],[D,L],[B,R],[E,R],[L,R]])rod(m,0x754739,a,b,.096)
 box(m,teak,0,-.09,0,w,.19,d)
 box(m,cream,0,-.22,0,w-.15,.07,d-.14)
}
function stars(g,x,y,z,r){
 function point(i){const a=i*PI/8,R=i%2?r*.761:r;return [x+R*sin(a),y+R*cos(a),z]}
 for(let i=0;i<16;i++)rod(g,grey,point(i),point(i+1),.084*r)
}
function shutter(g,x,y,z){
 const m=group(g,x,y,z)
 stars(m,0,1.12,.065,1.44)
 box(m,teak,0,0,.08,1.65,2.27,.16)
 for(const s of [-1,1]){
 const X=s*.392
 box(m,0x442618,X,0,.18,.686,2.08,.09)
 for(let j=0;j<24;j++)box(m,board,X,j*.084-.935,.25,.65,.062,.116).rotation.x=-.43
 rod(m,teak,[0,1.86,.18],[s*.81,1.125,.18],.099)
 }
 const patch=new Patch()
 patch.tri([-.83,1.097,.16],[.83,1.097,.16],[0,1.85,.16],0x582f21);patch.build(m)
 stars(m,0,1.385,.19,.254);blob(m,gold,0,1.385,.194,.105,.105,.044)
}
function railing(g,x1,y1,x2,y2,z){
 const a=[x1,y1,z],b=[x2,y2,z],n=Math.ceil(Math.abs(x2-x1)/.23)
 for(let i=0;i<=n;i++){
 const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n
 pole(g,metal,x,y+.5,z,i%5?.016:.041,1)
 if(i%3===0)box(g,metal,x,y+.52,z,.155,.155,.044).rotation.z=PI/4
 }
 for(const dy of [.17,.89,1.04])rod(g,metal,[x1,y1+dy,z],[x2,y2+dy,z],dy===1.04?.043:.023)
}
function flag(g,x,y,z){
 pole(g,metal,x,y,z,.018,1.37)
 box(g,0xe1362a,x+.106,y+.42,z,.213,.45,.063)
 box(g,cream,x+.106,y-.06,z,.213,.51,.063)
}
function mosque(){
 const g=group(root,-35,4.55,-85,PI)
 contact(g,0,.053,1.12,17,5.72)
 // North entrance, raised prayer hall and gallery on the east.
 box(g,stonewall,0,-.94,-9,21,7.4,18)
 box(g,white,0,6.67,-9,21,8.04,18)
 box(g,slate,0,3.81,-.02,20.99,2.42,.13)
 box(g,slate,0,8.2,-.02,20.99,1.49,.13)
 for(const y of [2.58,6.63,10.67]){
 box(g,grey,0,y,-9,21.85,.28,19.15)
 box(g,cream,0,y+.15,-9,22.16,.13,19.47)
 box(g,0x9f927a,0,y-.19,-9,21.45,.085,18.86)
 }
 hip(g,0,11,-9,23.1,20.4,3.66,.16)
 box(g,white,0,14.06,-9,8.4,1.71,7.73)
 for(let j=0;j<4;j++){
 const h=group(g,0,0,-9,j*PI/2)
 for(let i=-3;i<=3;i++){
 const z=j%2?4.21:3.88
 box(h,0x163e35,i*1.068,14.26,z,.524,.524,.07).rotation.z=PI/4
 stars(h,i*1.068,14.26,z+.045,.455)
 }
 }
 hip(g,0,14.97,-9,10,9,2.7,.095)
 pole(g,0x816542,0,18.22,-9,.27,1.36,true)
 for(let i=-2;i<=2;i++){
 shutter(g,i*3.08,8.25,.11)
 if(i)shutter(g,i*3.08,4.26,.11)
 }
 const tower=group(g,9.32,0,-1.88)
 box(tower,stonewall,0,-1.33,0,3.5,7.4,4.32)
 box(tower,white,0,8.67,0,3.54,12.8,4.37)
 for(const j of [3.74,13.43])stars(tower,0,j,2.39,1.21)
 for(const s of [-1,1])box(tower,grey,s*.53,8.52,2.31,.128,8.13,.18)
 box(tower,grey,0,15,0,4.28,.28,4.96);box(tower,cream,0,15.19,0,4.59,.137,5.18)
 for(const s of [-1,1])for(const j of [-1,1])box(tower,white,j*1.43,16.36,s*1.72,.46,2.43,.46)
 for(let j=0;j<4;j++){
 const face=group(tower,0,0,0,PI*j/2),w=j%2?1.75:1.46,z=j%2?1.47:1.73
 if(j%2){for(const y of [3.74,13.43])stars(face,0,y,1.84,1.21)
 for(const s of [-1,1])box(face,grey,s*.53,8.52,1.84,.128,8.13,.18)}
 for(let k=-6;k<=6;k++)box(face,0x352421,k*w/7,16.37,z,.106,2.2,.116)
 for(let k=-4;k<=4;k++)box(face,0x392720,k*w/7,18.36,z*.67,.119,1.27,.122)
 }
 hip(tower,0,17.55,0,4.94,5.42,.67,.063)
 box(tower,cream,0,17.9,0,2.62,.156,2.76)
 hip(tower,0,19.08,0,3.18,3.43,1.08,.041)
 const twin=tower.clone();twin.position.z=-16.04;g.add(twin)
 const east=group(g,-10.52,0,-9,-PI/2)
 for(let j=-2;j<=2;j++)for(let y of [4.21,8.27])shutter(east,j*3.1,y,.02)
 const west=group(g,10.51,0,-9,PI/2)
 for(let i=-1;i<=1;i++)for(let y of [4.21,8.27])shutter(west,i*3.04,y,.02)
 for(const x of [-5.12,5.12])box(west,white,x,7.43,.74,.32,1.31,.34)
 for(const y of [6.73,7.86])box(west,teak,0,y,.78,10.28,.103,.135)
 for(let i=-21;i<=21;i++)box(west,cream,i*.23,7.28,.78,.11,1.14,.12)
 box(west,white,0,6.62,.45,10.5,.28,1.29)
 for(let k of [-1,1]){
 const wing=group(g,-5.2,0,-9+k*8.99,k>0?0:PI)
 if(k<0)for(let j=-1;j<=3;j++)for(const y of [4.26,8.25])shutter(wing,-j*2.94,y,.07)
 }
 const m=group(g,0,0,.18)
 box(m,wood,0,4.29,.15,2.45,3.18,.18)
 for(const s of [-1,1]){
 box(m,teak,s*.59,4.34,.27,1.08,2.91,.09);box(m,wood,s*.59,4.27,.34,.87,2.46,.065)
 column(m,1.58*s,2.61,2.07,.26,3.34)
 column(m,1.58*s,2.61,.35,.26,3.34)
 
 for(let i=0;i<16;i++){
 const h=2.6-i*.1625,x=s*(1.78+i*.304)
 box(m,slate,x,h-.09,1.28,.319,.193,2.29);box(m,stonewall,x,h/2-.11,1.28,.314,h,2.16)
 box(m,0xbcbcbc,x,h,1.28,.324,.036,2.31)
 }
 railing(m,1.66*s,2.61,6.52*s,.03,2.42)
 rod(m,metal,[1.69*s,2.62,2.42],[6.52*s,.04,2.42],.058)
 }
 box(m,stonewall,0,1.3,1.1,3.36,2.6,2.57)
 box(m,cream,0,2.52,1.1,3.53,.19,2.79)
 box(m,wood,0,3.11,2.07,3.16,.97,.17)
 label(m,['MASJID','SUBULUSSALAM','PENINGGALAN WALIYULLOH','HASAN MUNADI'],0,3.14,2.2,2.37,.88,'#855132')
 label(m,['NAHDLATUL ULAMA','N    U'],0,5.29,2,1.82,.78,'#785136')
 hip(m,0,5.95,1,4.7,3.56,1.11,.41)
 for(let i=-16;i<=16;i++)blob(m,teak,i*.134,5.68,2.72,.065,.115,.064)
 for(let s of [-1,1])rod(m,teak,[s*2.05,5.94,2.72],[s*2.42,6.29,2.72],.087)
 // Woven runners in the east gallery, clear of the steps.
 box(g,0x185347,-11.23,.062,5.73,4.12,.044,10.77)
 for(const x of [-13.21,-11.96,-10.68,-9.4])box(g,0xd6b467,x,.09,5.73,.05,.012,10.7)
 for(const z of [.45,11.01])box(g,0xe5c489,-11.23,.09,z,4.12,.012,.076)
 const side=group(g,-8.14,0,5.73,PI/2)
 box(side,white,0,3.06,-3.2,13.24,.58,6.4)
 box(side,white,0,7,-3.2,13.47,.33,6.61)
 box(side,white,0,5.12,-5.44,13.13,4,2.05)
 for(let j=-1;j<=1;j++)shutter(side,j*4,4.81,-4.35)
 railing(side,-6.5,3.3,6.5,3.3,.03)
 const back=group(side,0,0,-6.49,PI)
 for(let j=-1;j<=1;j++)shutter(back,j*4,4.81,.04)
 box(side,slate,0,5.45,-6.47,13.18,1.44,.077)
 for(let i=-1;i<=1;i++)for(const z of [-.72,-5.15]){
 box(side,white,i*5.54,1.03,z,.58,4.17,.58)
 box(side,0xab9480,i*5.54,.53,z,.66,1.25,.66)
 for(const y of [.12,1.17,2.78])box(side,grey,i*5.54,y,z,.72,.1,.72)
 }
 hip(side,0,7.3,-3.2,14.54,7.39,2.07,.58)
 box(side,grey,0,-1.47,-3.13,13.4,3,6.9);box(side,white,6.53,3.06,-2.57,1.97,.54,5.4)
}
function stairs(g,z,w,n,h=.157,run=.29){
 for(let j=0;j<n;j++){
 const H=(n-j)*h,d=z+(j+.5)*run
 box(g,slate,0,H/2,d,w+.19*j,H,run)
 box(g,grey,0,H,d,w+.19*j,.038,run+.02)
 for(const s of [-1,1])box(g,0xe2a534,s*.52,H+.023,d,.069,.012,run+.015)
 }
}
function gateway(g){
 for(let j of [-1,1]){
 for(const x of [3.28,6.91]){
 box(g,stonewall,j*x,-.89,0,.96,3.58,.94)
 column(g,x*j,.87,0,.61,3.85)
 }
 box(g,white,j*5.1,3.99,0,3.1,1.12,.62)
 box(g,wood,j*5.1,3.54,.32,3.21,.2,.15)
 }
 hip(g,0,4.81,0,15.04,3.74,1.22,.85,slate)
 label(g,['KAWASAN ZIARAH','MAKAM WALIYULLAH HASAN MUNADI DAN HASAN DIPURO','NYATNYONO   •   UNGARAN'],0,4.09,.12,6.04,1.03)
}
function shrine(){
 const g=group(root,-144,21,-74,1.76)
 box(g,rock,0,-2.32,-.6,23,5.19,24)
 box(g,0xc0b8aa,0,.31,-.6,23,.19,24)
 box(g,0x91c971,0,2.43,-2.1,17,4.2,12.3)
 box(g,0x254c38,0,2.2,4.113,13,3.61,.12)
 for(let i=-3;i<=3;i++){
 const x=i*2.96
 box(g,0xcce4bd,x,2.43,6.45,.4,4.22,.4)
 box(g,cream,x,.85,6.45,.55,.92,.55)
 box(g,cream,x,4.16,6.45,.62,.37,.63)
 }
 hip(g,0,4.68,-.32,20.4,16.48,4.4,.25)
 box(g,green,0,8.44,-.32,6,1.66,5)
 hip(g,0,9.27,-.32,7.61,6.4,2.5,.18)
 pole(g,metal,0,12.22,-.32,.22,1.6,true)
 label(g,['MAKAM','SYEKH HASAN MUNADI'],0,3.62,6.88,4.98,1.01)
 for(let j=-2;j<=2;j++){
 const x=j*2.95
 box(g,wood,x,1.91,4.28,2.4,3,.22)
 for(let side of [-1,1]){
 box(g,board,x+side*.56,1.91,4.42,1.02,2.83,.16)
 box(g,0x1e372a,x+side*.56,2.33,4.55,.82,1.57,.12)
 box(g,gold,x+side*.56,1.09,4.55,.83,.033,.14)
 for(let i=-2;i<=2;i++)box(g,board,x+side*.56+i*.14,1.78,4.635,.036,.44,.06)
 for(let i=0;i<=2;i++)box(g,board,x+side*.56,1.54+i*.21,4.635,.841,.03,.06)
 for(let i=-1;i<=1;i++)for(let s of [-1,1])rod(g,board,[x+side*.56+i*.18-.206*s,2.01,4.63],[x+side*.56+i*.18+.206*s,3.07,4.63],.022)
 }
 }
 for(let s of [-1,1])for(let i=0;i<7;i++)box(g,0x1d4840,i*.74-2.21,8.51,s*2.53-.32,.57,.64,.11)
 for(let j=-1;j<=1;j++)box(g,grey,0,.13+j*.13,11.92-j*.37,6.32,.16,.42)
 for(let i of [-1,1]){
 box(g,green,i*7.4,.85,10,7,.16,.21)
 for(let j=0;j<17;j++)pole(g,green,i*(4+j*.42),.62,10,.076,.62)
 }
}

export function scooter(g,x,y,z,a,c){
 const m=group(g,x,y,z,a)
 if(document.body.hasAttribute('data-world')){
  bay(m,c===0x27659b?'cafe':c===0x2d3131?'pcx':[0x526768,0x403432].includes(c)?'vespa':'beat')
  return
 }
 contact(m,0,0,0,1.6,2.33)
 if([0xa3372a,0xa73521,0x272322,0x183553,0xc62828].includes(c)){m.add(motorMerah());return}
 for(const s of [-1,1]){
 const wheel=pole(m,0x161718,0,.27,s*.595,.273,.136);wheel.rotation.z=PI/2
 pole(m,grey,0,.27,s*.595,.143,.15).rotation.z=PI/2
 rod(m,iron,[0,.27,s*.595],[0,.68,s*.49],.051)
 rod(m,metal,[s*.26,.92,.47],[s*.36,1.17,.55],.018)
 blob(m,coal,s*.36,1.17,.55,.074,.043,.082)
 }
 blob(m,c,0,.59,-.31,.245,.233,.48)
 blob(m,coal,0,.78,-.28,.234,.084,.486)
 box(m,coal,0,.33,.06,.35,.09,.6)
 blob(m,c,0,.71,.51,.224,.345,.151).rotation.x=-.23
 rod(m,coal,[-.34,.91,.46],[.34,.91,.46],.041)
 blob(m,cream,0,.931,.615,.15,.085,.064)
 rod(m,iron,[-.131,.31,-.15],[-.34,-.03,-.13],.026)
}
function kiosk(g,x,z,dir,j){
 const m=group(g,x,-(z-4.6)*.082,z,dir*PI/2)
 box(m,wood,0,1.51,-.92,4.33,2.93,1.65)
 const red=pick([0xb7361b,0xaf3626,0x94734f,0xad5531]),w=4.35
 box(m,rock,0,-.47,-1,w,1.25,5)
 box(m,0x414136,0,1.75,-2.34,w,3.4,2.16);box(m,slate,0,1.46,-1.22,w,2.7,.19)
 box(m,red,0,3.18,1.48,w,.91,.13)
 box(m,grey,0,3,-.96,w, .11,5.36).rotation.x=.09
 for(let j of [-1,1]){
 box(m,red,2.06*j,1.52,.83,.14,3,.143)
 rod(m,metal,[2.06*j,1.73,.84],[2.06*j,2.82,1.78],.042)
 }
 label(m,[[['OLEH-OLEH','NYATNYONO'],['WARUNG','MAKAN'],['KOPI','DAN TEH'],['SARUNG','DAN PECI']][j%4].join('   ')],0,3.17,1.6,3.96,.66,'#953419','#ffecbe')
 box(m,wood,0,.56,.78,3.75,.88,1.07)
 for(let i=-4;i<=4;i++){
 const a=i*.41,clr=pick([0xf6dfc8,0xa37d53,0xffc880,0x84a384,0xeca389,0xfff2d4])
 box(m,clr,a,1.18,.85,.35,.37,.49)
 box(m,cream,a,1.2,1.106,.26,.15,.014);box(m,0x57733d,a,1.21,1.118,.13,.059,.01)
 for(let p=0;p<3;p++)pole(m,p===1?0xf6d68e:0xb46134,a-.12+p*.12,1.51,.93,.05,.273)
 for(let j=0;j<3;j++)box(m,pick([cream,0xcd7862,0x55747f]),a,.29+j*.104,1.51,.41,.102,.47)
 if(i%2===0){
 const Y=2.21+rand(-.17,.19)
 rod(m,iron,[a,2.79,1.13],[a,Y,1.13],.01)
 const bottle=group(m,a,Y,1.17,rand(-.31,.31))
 box(bottle,cream,0,0,0,.33,.41,.21)
 box(bottle,cream,0,.24,0,.15,.039,.043)
 for(const s of [-1,1])box(bottle,cream,s*.081,.21,0,.031,.081,.054)
 pole(bottle,0x50789d,.127,.219,0,.035,.046)
 }
 }
}
function spring(){
 const g=group(root,-249,11,-144,1.94)
 box(g,0x488273,0,-.2,-.88,18,3.2,4)
 box(g,slate,0,1.45,-1.13,9,.1,5)
 for(const s of [-1,1]){
 box(g,board,2.82*s,3,-.45,2.59,3.3,1)
 box(g,wood,s*2.82,3.1,.072,2.06,1.56,.16)
 label(g,['PINTU','PEMANDIAN'],s*2.82,3.1,.18,1.97,1.43,'#292929')
 flag(g,s*1.57,4.16,.38)
 }
 box(g,board,0,4.91,-.53,8.32,1.01,1.18)
 label(g,['Selamat Datang','DI SENDANG KERAMAT','KALIMAH TOYYIBAH'],0,4.89,.126,2.92,.87,'#213034','#fff4d5')
 stairs(g,1.33,3.83,9,.164,.357)
 hip(g,0,5.57,-1,9.74,4.38,1.33,.45)
 box(g,0x8ec1d0,0,5.39,1.22,9.94,.19,.16)
 box(g,green,0,2.26,-9.5,15,4.87,10)
 for(let i=-2;i<=2;i++){
 box(g,0x135138,i*2.72,2.69,-4.45,2.1,2.88,.22)
 box(g,0xabe39c,i*2.72,4.1,-4.22,2.37,.24,.246)
 }
 hip(g,0,4.91,-9.53,16,11,2.24,.34)
 for(const dir of [-1,1])for(let i=0;i<7;i++)kiosk(g,dir*6.64,7+i*4.32,-dir,i)
 for(let j=0;j<4;j++)scooter(g,-1.8-j*.16,-.082*(3.4+j*1.44),8+j*1.44,-1.24+j*.146,[0x27659b,0x2d3131,0x526768,0xa73521][j])
}
function homes(g,x,z,angle,y){
 const m=group(g,x,y,z,angle)
 const col=pick([0x93bd97,0xc7caab,0x92b5b6,0xb8afa1,0xcfa37e])
 box(m,rock,0,-3.3,0,7,7.2,6.5)
 box(m,col,0,3.23,0,7,6.1,6.5)
 for(const side of [-1,1]){
 const facade=group(m,3.51*side,0,0,side*PI/2)
 for(const y of [1.74,4.83]){
 box(facade,teak,0,y,.02,2.47,1.61,.086)
 box(facade,0x334247,0,y,.072,2.34,1.48,.041)
 box(facade,sand,0,y-.84,.11,2.71,.137,.36)
 for(let i=-4;i<=4;i++)box(facade,metal,i*.26,y,.132,.031,1.48,.036)
 box(facade,metal,0,y+.312,.141,2.39,.045,.035)
 box(facade,0x6f7c76,0,y+.939,.289,2.82,.073,.79).rotation.x=.21
 }
 box(facade,grey,0,3.2,.086,6.57,.17,.18)
 }
 hip(m,0,6.42,0,8.3,7.58,2.02,.45)
 box(m,white,0,3.25,3.96,7.26,.27,1.86)
 for(const s of [-1,1]){
 box(m,0x4c4c45,s*1.77,1.49,3.26,2.28,2.61,.07)
 for(let k=-3;k<=3;k++)box(m,col,s*1.77+.31*k,1.49,3.31,.29,2.49,.073)
 box(m,teak,s*1.72,4.84,3.31,2.26,2.12,.17)
 for(const k of [-1,1])box(m,0x34444a,s*1.72+.514*k,4.84,3.41,.938,1.9,.11)
 box(m,white,s*3.22,3.33,4.62,.23,6.57,.24)
 }
 railing(m,-3.15,3.38,3.15,3.38,4.67)
 box(m,grey,0,6.06,4.56,7.77,.112,2.82).rotation.x=.18
 box(m,rock,0,-3.09,3.97,7.18,6.43,2.09)
}
function landscaping(H){
 const leaf=texture(256,256,c=>{
 for(let i=0;i<1260;i++){
 const a=rand(0,tau),r=Math.sqrt(rand())*111,u=127+cos(a)*r,v=128+sin(a)*r
 c.fillStyle='hsl('+rand(78,127)+',39%,'+rand(17,51)+'%)'
 c.beginPath();c.ellipse(u,v,rand(4,11),rand(2.2,5.7),a,0,tau);c.fill()
 }
 })
 const foliage=new T.MeshLambertMaterial({map:leaf,alphaTest:.58,side:T.DoubleSide,color:0xc4ce9e})
 // Keep close leaf cards out of the chase camera without removing the roadside trees.
 foliage.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
  diffuseColor.a*=smoothstep(2.6,5.3,length(vViewPosition));
  #include <alphatest_fragment>`)
 }
 function tree(x,z,h){
 const g=group(root,x,H(x,z)-.25,z);rod(g,wood,[0,-.4,0],[.17,h*.8,0],h*.026)
 for(let i=0;i<11;i++){
 const a=i*2.4,u=h*rand(.04,.31),v=rand(.52,.92)*h,pt=[sin(a)*u,v,cos(a)*u]
 rod(g,wood,[0,h*.42,0],pt,.087)
 for(let k=0;k<7;k++){
 const s=h*rand(.23,.47)
 const m=mesh(g,panel,foliage,pt[0]+rand(-.92,.92),v+rand(-1,1),pt[2]+rand(-.92,.92),s,s,1)
 m.rotation.set(rand(-1.31,1.31),rand(0,PI),rand(0,PI))
 }
 }
 }
 for(const [x,z] of [[-51,-73],[-57,-68],[-37,-118],[-66,-108],[-87,-105],[-91,-88],[-79,-90],[-113,-100],[-138,-92],[-159,-96],[-169,-88],[-125,-55],[-245,-122],[-221,-132],[-229,-135],[-256,-160],[-268,-139],[-272,-150],[-237,-171],[-202,-175]])tree(x,z,rand(8,16))
 const route=approachRoute(H),alley=eastStreet(H)
 for(const s of [37,48,56,72,83,112,139,168,197,248,297,336,390,429,496,551,628,707,789,855,920,957,994,1071,1133,1174,1269,1311,1364,1433,1497,1563,1607,1680,1735,1802,1866,1921,1972,2009,2077,2140,2205,2260,2314,2384,2455,2502,2566,2617]){
 const {x,z}=route.at(s,(s%2?1:-1)*rand(6.7,9.7))
 tree(x,z,rand(6.8,11))
 }
 for(const [s,side] of [[37.68,-1],[88.68,1],[115.68,-1],[143.68,-1],[153.68,-1]]){
 const {x,z}=alley.at(s,side*rand(6.7,9.7))
 tree(x,z,rand(6.8,11))
 }
 for(const [x,z,h] of [[205,-135,9],[202,-129,8],[193,-166,14],[183,-178,15],[168,-166,18],[151,-153,16],[153,-122,8],[153,-117,11],[158,-109,8],[163,-101,13],[196,-122,9],[179,-95,13],[185,-92,15],[177,-89,11],[161,-92,13],[148,-126,12],[145,-145,8],[153,-145,12],[137,-132,9],[132,-122,11],[137,-117,9],[143,-107,12],[122,-108,17],[177,-82,16],[167,-84,11],[153,-117,7]])tree(x,z,h)
 for(let j=0;j<18;j++)tree(-160+rand(-16,4),-71+rand(-18,15),rand(9,21))
 for(let j=0;j<13;j++)tree(-91+rand(-10,10),-97+rand(-14,8),rand(10,21))
 for(let j=0;j<8;j++)tree(-8+rand(-1.7,1.7),-95+j*4,rand(5,9))
 for(let j=0;j<7;j++)tree(-42-j*4,-111+j*1.08,rand(9,14))
 for(let j=0;j<10;j++)tree(-218+rand(-8,4),-120+rand(-10,6),rand(7,13))
 for(let j=0;j<12;j++)tree(-265+rand(-15,1),-147+rand(-13,18),rand(7,16))
 // Vegetated edge at the far end of the pilgrim parking area.
 for(let i=0;i<18;i++){
 const u=-94-4*Math.sin(i*4.2),v=-11+2.23*i
 tree(202.9+.8162*u-.5778*v,-249.6+.5778*u+.8162*v,rand(9,19))
 }
 for(let i=0;i<9;i++)tree(150+4.9*i,-304+3.45*i,rand(8,15))
}
export function ziarah(H,collect){
 mosque();spring();shrine()
 const gate=group(root,-69,H(-69,-76),-76,2.11)
 gateway(gate)
 // Street View KMLtW_tUaO8yjRP-B8mGzQ and KXmDChXSApOqVXPdGAdq7Q.
 const pipe=0x2070ab
 for(const [i,{start,run,y}] of treads.entries()){
  const h=y-gate.position.y
  box(gate,grey,5.1,h-.235,-start-run/2,2.1,.47,run+.003)
  box(gate,0xd5cbb5,5.1,h-.017,-start-.037,2.1,.036,.075)
  if(i%2===0||i===23){
   const d=start+.065
   pole(gate,pipe,4.13,(archHeight(d)-9.45)+.54,-d,.034,1)
  }
 }
 for(const [a,b] of [[-6,6],[6,18.8]]){
  for(const h of [.59,1.02])rod(gate,pipe,[4.13,archHeight(a)-9.45+h,-a],[4.13,archHeight(b)-9.45+h,-b],.041)
 }
 for(let i=0;i<12;i++){
  const d=1+2*i,y=archHeight(d)-9.45
  box(gate,rock,8.2,y-.12,-d,1,6.4,2.005)
  box(gate,grey,8.2,y+3.13,-d,1.23,.19,2.02)
  pole(gate,metal,8.2,y+3.66,-d,.045,.92)
  if(i)rod(gate,metal,[8.2,archHeight(d-2)-9.45+4.08,2-d],[8.2,y+4.08,-d],.046)
 }
 for(let j=0;j<2;j++)homes(gate,-10.9,-11-j*8,PI/2,1.49+j*1.31)
 const homesGroup=group(root,-35,4.55,-85,PI)
 for(let j=0;j<3;j++)homes(homesGroup,12.5+j*7.7,18-j*4.35,PI+.51,H(-47.5-j*7.7,-103+j*4.35)-4.55)
 scooter(homesGroup,10,.05,9,.21,0x183553)
 scooter(homesGroup,11.76,.05,9.6,-.5,0x292b2b)
 const pts=[[-19,-120],[-36,-103],[-57,-92],[-73,-82],[-103,-55]]
 let last
 for(const [x,z] of pts){
 const y=H(x,z);pole(root,0x79726c,x,y+3.6,z,.111,8.6)
 const point=[x,y+7.7,z]
 if(last)for(const d of [0,.33,.54]){
 const pt=i=>{const v=V(...last).lerp(V(...point),i/10);v.y-=d+.71*sin(i*PI/10);return v.toArray()}
 for(let i=0;i<10;i++)rod(root,coal,pt(i),pt(i+1),.016)
 }
 last=point
 }
 landscaping(H)
 visitors(H)
 surroundings(H)
 procession(H)
 terminal(root,H,label,hip,{pilgrim,contact,scooter,collect,batch})
 if(collect)collect(root)
 batch(root,scene,90)
}


const softShadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(96,96,c=>{
 const grad=c.createRadialGradient(48,48,2,48,48,48)
 grad.addColorStop(0,'#0f0d0999');grad.addColorStop(.56,'#1a171244');grad.addColorStop(1,'#20180c00')
 c.fillStyle=grad;c.fillRect(0,0,96,96)
})})
function contact(g,x,y,z,w,d,slope=0){
 const o=screen(g,softShadow,x,y+.022,z,w,d);o.rotation.x=-PI/2+slope;o.castShadow=false
}
export function pilgrim(g,x,z,dir,outfit,cloth,woman=false){
 const model=villager(g,x,z,dir,outfit,cloth,woman,woman?2*((outfit^cloth)&3):1+2*((outfit^cloth)&3))
 contact(model.actor,0,0,0,.83,.64)
 model.actor.scale.setScalar(rand(.92,1.02))
 return model
}
function strideWeight(distance,length){
 return T.MathUtils.smoothstep(min(distance,length-distance),0,.23)
}
function visitors(H){
 function stroll(x,z,a,length,color,cloth,scarf,phase){
 const {actor,step}=pilgrim(scene,x,z,a,color,cloth,scarf)
 const walkTime=pedestrian(actor,false,'stroll-'+x+'-'+z,x>0?'Sekitar Balai Desa':x<-200?'Sendang':'Sekitar masjid')
 animate.push((t,camera)=>{
 t=walkTime(t)
 const period=length+2,u=(t+phase)%(period*2),q=u%period,reverse=u>=period
 const distance=(reverse?1:-1)*(length/2-min(length,q))
 const X=x+distance*sin(a),Z=z+distance*cos(a)
 actor.position.set(X,H(X,Z)+.032,Z)
 actor.visible=camera.position.distanceToSquared(actor.position)<160**2
 if(!actor.visible)return
 actor.rotation.y=a+(reverse?PI:0)+PI*T.MathUtils.smoothstep(q,length,length+2)
 step(min(q,length),strideWeight(q,length),6.75*(t+phase))
 })
 }
 stroll(182.39,-142.657,1.56,6,0x437760,0xd3ae8a,true,3)
 stroll(190,-133.1,2.11,5.16,0x536393,0x43404a,false,1)
 stroll(182.78,-124.61,-.39,5,0xb36049,0xe1bd8d,true,2)
 const {actor:vendor,pose:idle}=pilgrim(scene,175.68,-127.32,.92,0x953e36,0xdbb291,true)
 vendor.position.y=-31.937
 const merchant=resident('umi','Pedagang','Toko Umi','Menata dagangan','Bu Umi')
 merchant.station=vendor;vendor.life=merchant
 animate.push(t=>idle(t*merchant.rate,0))
 stroll(-35,-90.3,1.57,13.2,0xf8f3e7,0x243d40,false,3)
 stroll(-35,-91.3,1.57,13.2,0x684452,0xdfb997,true,2)
 stroll(-69,-76,2.11,13,0x314a43,0xc6ac82,true,6)
 stroll(-68,-74.6,2.11,13,0xebede8,0x453743,false,7)
 stroll(-239.9,-148.3,1.94,7.5,0x446682,0xdcc9ab,true,4)
 stroll(-239.8,-149.28,1.94,7.5,0xf1eee9,0x3a4948,false,3)
 const terrace=group(scene,-144,21.417,-74,1.76)
 for(const [j,x,z] of [[0,-4.3,8],[1,-3.5,8.35],[2,3.44,7.9],[3,4.3,7.48]]){
 const {actor,pose}=pilgrim(terrace,x,z,PI+rand(-.7,.7),[cream,0x434b5a,0xfaf5ec,0x475056][j],[0x385258,0x987969,0x353541,0x192e2e][j],j===1)
 const visitor=resident('terrace-'+j,null,'Teras masjid')
 visitor.station=actor;actor.life=visitor
 animate.push((t,camera)=>{t*=visitor.rate;terrace.visible=camera.position.distanceToSquared(terrace.position)<150**2;pose(t+j,0)})
 }
}

export {wood,board,white,slate,rock,screen,contact,stars,label}

// These nearby four-sided buildings follow the dimensions and azimuths of the OSM outlines.
const customHomes=new Map([[1396579614,1],[1396579615,0],[1396579616,0],[1396579723,1],[1396579727,0]])
export function compound(id,p,H){
 if(!customHomes.has(id)||p.length!==4)return false
 const x=p.reduce((a,v)=>a+v[0],0)/4,z=p.reduce((a,v)=>a+v[1],0)/4
 const i=customHomes.get(id),[a,b]=p[i],[u,v]=p[(i+1)%4],[r,s]=p[(i+2)%4]
 const turn=Math.atan2(-(v-b),u-a)+PI
 annex(group(root,x,H(x,z),z,turn),Math.hypot(u-a,v-b),Math.hypot(u-r,v-s),id===1396579616?0xc8e2ba:0xf1e5ca,id%2===0)
 return true
}
function annex(g,w,d,col,balcony=false){
 const h=balcony?6.56:3.72,n=Math.max(2,Math.floor(w/3.35))
 box(g,rock,0,-2.22,0,w,5.18,d)
 box(g,white,0,.36,0,w+.08,.16,d+.12)
 box(g,col,0,h/2,-.77,w,h,d-1.54)
 hip(g,0,h+.24,0,w+.77,d+.82,Math.min(2.48,d*.28),.51)
 for(const j of [-1,1]){
 const a=group(g,0,0,0,j===1?0:PI)
 for(let k=0;k<n;k++){
 const x=w*((k+.5)/n-.5),Z=d/2-(j>0?1.54:0)
 for(let l=0;l<=(balcony?1:0);l++){
 const unit=group(a,x,l*3.04,Z)
 if(j>0&&k%3===0){
 box(unit,wood,0,1.62,.06,1.36,2.46,.128)
 for(let s of [-1,1]){
 box(unit,board,s*.315,1.62,.144,.58,2.22,.088)
 box(unit,0x303b3d,s*.315,1.95,.202,.411,1.23,.054)
 blob(unit,gold,s*.104,1.34,.262,.04,.04,.039)
 }
 }else{
 box(unit,wood,0,2.03,.063,1.94,1.66,.133)
 box(unit,0x344248,0,2.04,.141,1.79,1.51,.05)
 for(let i=-1;i<=1;i++)box(unit,cream,i*.43,2.04,.181,.05,1.51,.062)
 box(unit,cream,0,2.43,.189,1.83,.056,.062)
 box(unit,cream,0,1.18,.15,2.07,.12,.32)
 }
 for(let i=-2;i<=2;i++)box(unit,0x423f34,i*.27,3.04,.02,.176,.136,.07)
 }
 }
 }
 for(let i=0;i<=n;i++){
 const x=(w-.36)*(i/n-.5)
 box(g,white,x,h/2,d/2-.22,.208,h,.21)
 box(g,green,x,.76,d/2-.22,.31,.83,.33)
 box(g,cream,x,h-.24,d/2-.22,.321,.31,.342)
 }
 if(balcony){
 box(g,white,0,3.41,d/2-1,w,.176,2.13)
 railing(g,-w/2,3.5,w/2,3.5,d/2)
 }
 for(let k=0;k<3;k++)box(g,grey,0,k*.145+.054,d/2+.69-k*.28,2.83,.157,.31)
}
function surroundings(H){
 // Narrow residential edge to the east of the mosque and a low gallery along the lane.
 for(let j=0;j<3;j++){
 const z=-81.1+j*8.45,x=-14+j*.6
 homes(root,x,z,-1.65,H(x,z))
 }
 const gallery=group(root,-55,H(-55,-73),-73,-.045)
 annex(gallery,9.45,5.3,0xe3ebd9)
 const shrine=group(root,-144,21,-74,1.76)
 for(let side of [-1,1]){
 const m=group(shrine,side*14.89,0,side<0?-.97:2.58,-side*PI/2)
 annex(m,13.84,5.51,side<0?0xb2d183:0xaccdac)
 for(let i=0;i<5;i++){
 const x=side*(5.4+1.15*i)
 pole(shrine,0x9b6142,x,.67,9.46,.26,.47)
 pole(shrine,0x693c29,x,.9,9.46,.293,.072)
 for(let j=0;j<9;j++){
 const a=j*2.4
 blob(shrine,j%2?0x388241:0x649345,x+.17*sin(a),1.04+.124*sin(a*3),9.46+.17*cos(a),.142,.315,.122).rotation.z=cos(a)
 }
 }
 }
 const shelter=group(root,-131,21,-63,0)
 box(shelter,slate,0,-.91,0,4.83,1.85,10.25)
 
 const canopy=new T.MeshLambertMaterial({color:0x80b2ca,opacity:.67,transparent:true,side:T.DoubleSide})
 for(let s of [-1,1]){
 box(shelter,canopy,1.15*s,3.44,0,2.52,.057,10.71).rotation.z=-s*.29
 for(let i=-2;i<=2;i++){
 const z=i*2.59
 pole(shelter,green,s*2.14,1.61,z,.061,3.22)
 rod(shelter,green,[s*2.37,3.04,z],[0,3.81,z],.052)
 }
 }
 label(shelter,['JALAN MENUJU MAKAM','⌄'],0,2.58,5.39,4.64,.81,'#304d3f','#f9f7e9')
 const spring=group(root,-249,11,-144,1.94)
 for(let s of [-1,1]){
 const wing=group(spring,s*10.93,.06,-6.53,-s*PI/2)
 annex(wing,12.16,5.94,0x83b17d)
 const frontage=group(spring,s*10.94,0,-.38)
 for(let k=-1;k<=1;k++){
 box(frontage,wood,k*1.58,2.07,.01,1.21,1.64,.164)
 box(frontage,0x2a4f4b,k*1.58,2.07,.1,1.07,1.49,.054)
 for(let n=-2;n<=2;n++)box(frontage,cream,k*1.58+n*.207,2.07,.14,.036,1.49,.051)
 }
 const m=group(spring,s*6.09,1.45,-1.02)
 box(m,0x80ba86,0,.56,0,3.45,1.23,2.14)
 for(let k=-1;k<=1;k++)box(m,white,k*1.51,2,.96,.18,3.78,.18)
 hip(m,0,3.99,0,3.89,3.84,.86,.19)
 box(m,green,0,3.51,1.06,3.48,.48,.23)
 rod(spring,metal,[s*1.88,2.39,1.32],[s*2.55,.911,4.52],.046)
 for(let j=0;j<5;j++)pole(spring,metal,s*(1.88+.168*j),1.91-.37*j,1.32+.8*j,.037,.974)
 }
}

function villagePortal(H){
 const [x,z]=gatePoint,g=group(root,x,H(x,z),z,gateYaw)
 const red=0x923931,black=0x292727
 userGate(g)
 const ht=(x,z)=>H(g.position.x+x*cos(gateYaw)+z*sin(gateYaw),g.position.z-x*sin(gateYaw)+z*cos(gateYaw))-g.position.y
 // Keep the carriageway and tactile paving clear. Each rail follows the bridge grade.
 for(const side of [-1,1]){
 const x=4.73*side
 for(let i=-8;i<=8;i++){
 const z=i*1.9,y=ht(x,z)
 box(g,stonewall,x,y+.48,z,.29,1.17,.3)
 box(g,sand,x,y+1.11,z,.37,.12,.38)
 if(i<8)for(const h of [.47,.77,1.05])rod(g,h>1?0x257957:0x386c4c,[x,y+h,z],[x,ht(x,z+1.9)+h,z+1.9],.052)
 if(Math.abs(i)===4||Math.abs(i)===7){
 const a=group(g,x,y,z,side*.24)
 pole(a,coal,0,2.5,0,.039,3.3)
 blob(a,gold,0,4.19,0,.078,.1,.078)
 for(let k=0;k<2;k++)box(a,k?cream:0xd5282a,side*.51,3.9-k*.34,0,1.02,.345,.021)
 }
 }
 for(let i=-5;i<=5;i++){
 const z=i*1.65,X=side*5.32
 if(Math.abs(i)<3)continue
 const bed=group(g,X,ht(X,z),z)
 box(bed,stonewall,0,.06,0,.9,.57,1.65)
 box(bed,sand,0,.34,0,.97,.09,1.65)
 for(let j=0;j<7;j++){
 const a=j*2.4
 blob(bed,[0x497433,0x739639,0x284d34][j%3],.22*sin(a),.5,.61*cos(a),.27,.24+.07*(j%3),.34)
 if(j%2===0)blob(bed,j%3?0xeb762e:gold,.26*sin(a),.78,.62*cos(a),.086,.09,.094)
 }
 }
 }
 for(let j=-45;j<=45;j++){
 const z=.545*j
 const slope=Math.atan((ht(0,z-.3)-ht(0,z+.3))/.6)

 for(const side of [-1,1]){
 const y=ht(3.97*side,z)
 box(g,j%2?cream:coal,3.41*side,y-.017,z,.237,.341,.556).rotation.x=slope
 box(g,0xb8a69a,4.17*side,y-.146,z,1.39,.517,.558).rotation.x=slope
 box(g,0xe0b658,4.24*side,y+.134,z,.31,.034,.559).rotation.x=slope
 if(j%23===0||j===3){
 if(!j)continue
 const lamp=group(g,3.77*side,y,z)
 pole(lamp,black,0,.38,0,.202,.62);pole(lamp,red,0,2.05,0,.081,3.5)
 for(let h of [.64,.78,3.56,3.72])pole(lamp,black,0,h,0,.15,.081)
 pole(lamp,cream,0,4.05,0,.164,.59)
 for(let k=0;k<6;k++)rod(lamp,red,[.14*sin(k*PI/3),3.71,.14*cos(k*PI/3)],[.234*sin(k*PI/3),4.37,.234*cos(k*PI/3)],.027)
 pole(lamp,red,0,4.44,0,.305,.23,true)
 }
 }
 }
 for(let k=0;k<4;k++){
 const a=group(g,-8.5,ht(-8,-6-k*6),-6-k*6)
 pole(a,0x655241,0,4.23,0,.137,9.24)
 for(let j=0;j<11;j++){
 const r=group(a,0,8.64,0,j*2.4)
 for(let i=0;i<5;i++){
 const leaf=l=>[0,.39*l-.145*l*l,l*.612]
 rod(r,j%2?0x398740:0x486928,leaf(i),leaf(i+1),.125)
 for(let side of [-1,1])blob(r,0x3a693a,.167*side,leaf(i)[1]-.21,i*.612+.13,.326,.083,.64).rotation.z=-side*.62
 }
 }
 }
}
// Street-level accents. The service poles, spans and facades are approximate.
function mainStreet(H){
 const road=approachRoute(H),alley=eastStreet(H)
 const place=(s,offset,street=road)=>{
 const p=street.at(s,offset),a=street.at(s-1),b=street.at(s+1)
 return group(root,p.x,p.y,p.z,Math.atan2(b.x-a.x,b.z-a.z)+Math.sign(offset)*PI/2)
 }
 // Street View observations along the approach. Distances are along the OSM line.
 const marker=road.at(2587),from=road.at(2581)
 const beam=group(root,marker.x,marker.y,marker.z,Math.atan2(from.x-marker.x,from.z-marker.z))
 for(const k of [-1,1]){
  pole(beam,iron,4.2*k,2.52,0,.112,6.3)
  box(beam,slate,4.2*k,.28,0,.38,1.32,.42)
  for(const y of [4.78,5.61])rod(beam,iron,[-4.2,y,k*.16],[4.2,y,k*.16],.052)
 }
 for(let i=0;i<15;i++)rod(beam,iron,[-4.2+.56*i,i%2?4.78:5.61,-.16],[-3.64+.56*i,i%2?5.61:4.78,-.16],.04)
 const parkingSign=texture(1536,208,(c,w,h)=>{
  c.fillStyle='#fffbe6';c.fillRect(0,0,w,h)
  c.strokeStyle=c.fillStyle='#be201f';c.lineWidth=10;c.strokeRect(9,9,w-18,h-18)
  c.font='900 133px Arial';c.fillText('PARKIR BUS PEZIARAH',54,152,1210)
  c.lineWidth=28;c.lineJoin='round'
  for(const x of [1310,1400]){c.beginPath();c.moveTo(x,47);c.lineTo(x+62,104);c.lineTo(x,161);c.stroke()}
 })
 box(beam,grey,0,5.19,.163,7.85,1.06,.11)
 screen(beam,new T.MeshBasicMaterial({map:parkingSign}),0,5.19,.23,7.82,1.04)
 for(const [base,n,side,color] of [[994,7,-1,0xeac956],[1474,6,-1,0x4e89bf],[2199,8,1,0x8a6ca0]]){
  for(let j=0;j<n;j++){
   const p=place(base+j*1.64,side*4.46)
   box(p,slate,0,-.05,0,1.72,.78,.19)
   box(p,cream,-.78,.66,0,.18,1.55,.23)
   box(p,color,0,1.24,0,1.68,.135,.154)
   for(let k=0;k<6;k++)box(p,base===994?[0xe18b35,0x54a79a,0xe15354,0x4b80b6][(j+k)%4]:color,-.61+.237*k,.78,0,.088,.92,.083)
  }
 }
 for(const station of [778,785,792,1572]){
  const p=place(station,-4.47)
  if(station===1572){
   for(let k=0;k<7;k++)box(p,k%2?cream:0xb8342b,0,k*.34,0,.44,.351,.44)
   box(p,slate,0,2.29,0,.59,.16,.59)
  }else{
   pole(p,wood,0,1.7,0,.039,4.2)
   for(const k of [0,1])box(p,k?cream:0xbf3227,.231,3.23-k*.66,0,.46,.66,.025)
  }
 }
 // Keep the five very close mapped facades just outside the carriageway.
 for(const [s,side,w,d,color,street=road] of [[730,-1,7,7,sand],[739,-1,9,8,0xcce1ca],[781,-1,6,7,cream],[1404,-1,13,10,0xeac090],[1890,-1,8,8,0xc1d3dd],[2688,1,9,8,wood],[101.68,1,8,7,cream,alley],[112.68,1,7,8,0xb9d7cd,alley],[126.68,-1,8,7,0xe6cdac,alley],[155.68,1,7,6,0xdedac7,alley]]){
 const home=place(s,side*(d/2+(street===alley?3.75:5.1)),street)
 annex(home,w,d,color,s===1404||s===112.68)
 }
 // Masonry with a dark plinth by the start of Jl. Hasan Munadi.
 for(let i=0;i<18;i++){
 const p=place(909+i*2.35,-4.42)
 box(p,slate,0,-.32,0,2.5,1.86,.35)
 box(p,white,0,1.02,0,2.5,.97,.31)
 box(p,grey,0,1.54,0,2.49,.113,.39)
 box(p,white,1.15,1,0,.24,1.47,.43)
 }
 for(let i=0;i<7;i++){
 const p=place(2681+i*2.1,4.25)
 box(p,stonewall,0,.01,0,2.21,1.32,.41)
 box(p,slate,0,.68,0,2.24,.1,.52)
 for(let j=0;j<9;j++)box(p,coal,-.97+j*.23,1.31,0,.05,1.23,.056)
 box(p,iron,0,1.78,0,2.18,.061,.06)
 }
 let prev
 for(let s=46;s<2658;s+=34){
 // Allow the rear overhang of long coaches to clear this tight bend.
 const v=road.at(s,s===454?-4.86:-4.09)
 const p=group(root,v.x,v.y,v.z)
 pole(p,grey,0,3.55,0,.106,8.3)
 pole(p,coal,0,7.27,0,.13,.22)
 if(prev)for(let k=0;k<2;k++){
 const point=t=>[prev.x+(v.x-prev.x)*t,prev.y+(v.y-prev.y)*t+7.51-k*.44-3.45*t*(1-t),prev.z+(v.z-prev.z)*t]
 for(let j=0;j<4;j++)rod(root,coal,point(j/4),point((j+1)/4),.018)
 }
 prev=v
 }
}
function procession(H){
 mainStreet(H)
 villagePortal(H)
 // The open staircase faces Jl. Buntu. The three flights have level landings.
 const stairs=group(root,-131,stairBase,-36)
 const dh=stairRise
 for(const [flight,start] of flights.entries()){
 const m=group(stairs,0,15*flight*dh,36-start)
 for(let i=0;i<15;i++){
 const y=(i+1)*dh,z=-(i+.5)*.38
 box(m,slate,0,y-.246,z,3.91,.5,.385)
 box(m,0xb2aea4,0,y+.011,z,3.91,.035,.379)
 box(m,cream,0,y+.032,z+.144,3.88,.012,.042)
 }
 box(m,slate,0,15*dh-.32,-6.85,4,.696,2.31)
 for(const s of [-1,1]){
 const x=s*1.891
 for(let i=0;i<=15;i++)pole(m,cream,x,.56+i*dh,-i*.38,i%5?.055:.09,1.06)
 for(let h of [.17,1.06]){
 rod(m,green,[x,h,0],[x,15*dh+h,-5.7],.077)
 rod(m,green,[x,15*dh+h,-5.7],[x,15*dh+h,-8],.077)
 }
 for(let j=1;j<6;j++)pole(m,cream,x,15*dh+.55,-5.7-j*.38,.053,1)
 }
 }
 for(let s of [-1,1]){
 const post=group(stairs,2.12*s,0,-.4)
 box(post,rock,0,.66,0,.56,2.02,.56)
 box(post,cream,0,1.71,0,.67,.152,.67)
 blob(post,cream,0,2.01,0,.21,.23,.21)
 }
 const wc=group(root,-121,11.71,-40,.06)
 box(wc,rock,0,-2,-4.2,15.04,4.5,8.53)
 box(wc,0xc54d3f,0,1.7,-4.2,15,3.11,8.4)
 box(wc,0x72b751,0,6.47,-4.2,15,6.71,8.4)
 for(let y of [3.14,6.57])box(wc,cream,0,y,-3.44,15.55,.22,10.35)
 for(let i=-3;i<=3;i++){
 const x=i*2
 box(wc,0x353230,x,1.36,.061,1.08,2.35,.126)
 box(wc,0xa66e35,x,1.36,.14,.85,2.17,.084)
 for(let y of [4.96,8.23]){
 box(wc,white,x,y,.03,1.63,1.02,.13)
 for(const s of [-1,1])box(wc,0x3e5047,x+s*.375,y,.113,.69,.86,.066)
 box(wc,green,x,y,1.37,.185,3.26,.2)
 }
 }
 hip(wc,0,3.62,.52,15.7,3.57,.82,.82)
 hip(wc,0,10.06,-3.47,16.16,10.91,2.83,.52)
 label(wc,['TOILET'],0,2.71,.28,3.54,.59,'#a8372b','#fffbef')
 const retaining=group(root,-141,H(-141,-36),-39)
 box(retaining,rock,0,-.61,-.8,15.17,5.65,2.07)
 box(retaining,grey,0,2.24,-.8,15.41,.186,2.19)
 const trail=journey(H)
 const roadside=(s,side,dist,off=0)=>{
 const pt=trail.at(s,side*dist),a=trail.at(s-1),b=trail.at(s+1)
 return group(root,pt.x,pt.y+off,pt.z,Math.atan2(b.x-a.x,b.z-a.z)+side*PI/2)
 }
 for(const [d,s] of [[78,-1],[87,-1],[99,1],[355,-1],[411,1],[609,-1],[618,-1]]){
 const home=roadside(d,s,8.46)
 homes(home,0,0,0,0)
 for(let k of [-1,1]){
 pole(home,teak,2.72*k,.62,4.94,.226,.56)
 for(let j=0;j<8;j++)blob(home,0x467339,2.72*k+.23*sin(j),.97,4.94+.23*cos(j),.16,.325,.173).rotation.z=sin(j)
 }
 }
 for(let j=0;j<3;j++){
 const stall=roadside(62+j*4.57,1,5.72)
 kiosk(stall,0,0,0,j)
 }
 for(let j=0;j<3;j++){
 const stall=roadside(568+j*4.6,-1,5.54)
 kiosk(stall,0,0,0,j+1)
 }
 for(const [s,side,txt] of [[25,1,['MAKAM  ⌃','HASAN MUNADI']],[102,1,['MAKAM  ❯','JL. BUNTU']],[354,-1,['SENDANG  ⌃','KALIMAH TOYYIBAH']],[515,-1,['SENDANG  ❮','GG. MAWAR']]]){
 const m=roadside(s,side,2.29)
 const p=group(m,0,0,0,PI-side*PI/2)
 pole(p,green,0,1.51,0,.053,3.34)
 label(p,txt,0,2.69,.085,1.75,.792,'#246455','#faf7e5')
 }
 for(let i=0;i<4;i++){
 const m=roadside(379+i*5.21,-1,4.03)
 box(m,rock,0,.23,0,5.42,3.34,1.18)
 box(m,grey,0,1.94,0,5.57,.123,1.28)
 }
 // Groups travelling at different walking speeds, plus visitors waiting at stalls.
 function walker(start,end,side,phase,j,rest=false){
 const outfit=[0xf9f2d8,0x405467,0xbe8663,0x6b3952,0xd5e3df,0x263e37]
 const cloth=[0x323742,0xc09178,0xf0d2b4,0xb47f96,0x38564a,0x766451]
 const {actor,pose,step}=pilgrim(scene,0,0,0,outfit[j%6],cloth[j%6],j%6>0&&j%6<4)
 const walkTime=pedestrian(actor,false,'trail-'+start+'-'+side,'Jalur ziarah')
 const span=end-start
 animate.push((t,camera)=>{
 t=walkTime(t)
 const progress=(t*(.94+.064*(j%3))+phase)%(2*span+6),returning=progress>=span+3
 const local=progress%(span+3),d=rest?start:start+(returning?span-min(span,local):min(span,local))
 const pt=trail.at(d,side)
 actor.position.set(pt.x,pt.y+.061,pt.z)
 actor.visible=camera.position.distanceToSquared(actor.position)<100*100
 if(!actor.visible)return
 const a=trail.at(d-.45),b=trail.at(d+.45)
 actor.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)+(rest?-Math.sign(side)*PI/2:PI*((returning?1:0)+T.MathUtils.smoothstep(local,span,span+3)))
 if(rest)pose(t+phase,0)
 else step(min(local,span),strideWeight(local,span),5.63*t+phase)
 })
 }
 for(const [i,a,b] of [[0,12,42],[1,53,95],[2,123,144],[3,366,395],[4,549,585],[5,603,633],[6,640,662]]){
 walker(a,b,1.06,5,i);walker(a,b,-1.02,13,i+3)
 if(i!==2)walker(a,b,1.68,3.9,i+1)
 }
 for(const [i,d,s] of [[2,62,2.63],[5,66.4,2.76],[4,572,-2.56],[3,647,2.8],[1,654,-2.81]])walker(d,d+1,s,0,i,true)
}
