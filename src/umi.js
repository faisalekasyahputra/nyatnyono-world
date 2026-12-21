import {neighborhood} from './gang.js'
import {T,group,box,rod,pole,blob,texture,batch,PI,cos,sin,Patch,scene} from './kit.js'
import {wood,rock,contact,screen,label,scooter} from './ziarah.js'
import {elevation} from './geo.js'
import {patina,ceramic,roofPlane} from './umi-surface.js'
const peach=patina(0xffc99e,.56,.88,.19),salmon=patina(0xffd6ac,.65,.86,.03),
 cement=patina(0xaa9b82,1.33,1,.25),iron=0x292727,black=0x211e1c,gold=0xf5c459,metal=0x988f7b,teak=0x9c5034,mint=0xc7e0d8,cream=0xf6e7bf,red=0xbd3834
export const umi={x:179,z:-129,y:-31.94}
const plot=(g,x,z,w,d)=>box(g,0x96856d,x,-1.19,z,w,2.38,d)
function painted(w,h,draw,glow=.28){
 const map=texture(w,h,draw)
 return new T.MeshLambertMaterial({map,emissiveMap:map,emissive:new T.Color().setScalar(glow),side:T.DoubleSide,alphaTest:.19})
}
function lettering(c,t,x,y,w,h,col,outline){
 c.font='900 '+h+'px Arial';c.textAlign='center';c.textBaseline='middle'
 if(outline){c.strokeStyle=outline;c.lineWidth=h*.086;c.strokeText(t,x,y,w)}
 c.fillStyle=col;c.fillText(t,x,y,w)
}
function advert(wide){
 return painted(wide?1024:384,wide?300:896,(c,w,h)=>{
 const gr=c.createLinearGradient(0,0,w,h)
 gr.addColorStop(0,'#fff6ad');gr.addColorStop(1,'#ce9d48');c.fillStyle=gr;c.fillRect(0,0,w,h)
 for(let i=0;i<w;i+=6){c.fillStyle='#c88c362e';c.fillRect(i,0,2,h)}
 const fruit=(x,y,r)=>{
 const p=c.createLinearGradient(x,y-r,x+r,y+r)
 p.addColorStop(0,'#eaa838');p.addColorStop(.52,'#9ab432');p.addColorStop(1,'#206222')
 c.fillStyle=p;c.beginPath();c.ellipse(x,y,r*.62,r,.32,0,2*PI);c.fill()
 c.fillStyle='#184621';c.beginPath();c.ellipse(x+r*.69,y-r*.8,r*.66,r*.208,.29,0,2*PI);c.fill()
 }
 if(wide){fruit(81,178,141);fruit(788,218,98)}
 else{fruit(29,229,149);fruit(365,614,136);fruit(76,489,105)}
 c.fillStyle='#b63d23';c.fillRect(0,0,w*.43,h*.125)
 lettering(c,'DJARUM',w*.21,h*.067,w*.36,h*.084,'#ffebaf')
 const x=wide?283:193,y=wide?148:335,r=wide?110:141
 for(const [i,col] of ['#6c4c22','#ffdc71','#c63521'].entries()){
 c.fillStyle=col;c.beginPath();c.arc(x,y,r-i*9,0,PI*2);c.fill()
 }
 c.save();c.translate(x,y);c.transform(1,0,-.18,1,0,0)
 lettering(c,'76',0,8,r*1.55,r*1.25,'#fffbf4','#812f1e');c.restore()
 lettering(c,'MANGGA',wide?586:192,wide?150:595,wide?356:365,wide?104:79,'#fffdf1','#183f38')
 if(wide){c.fillStyle='#fff7ed';c.fillRect(800,0,224,h);lettering(c,'TOKO UMI',913,150,194,52,'#28273a')}
 else{
 c.fillStyle='#27201f';c.fillRect(0,773,w,123)
 lettering(c,'PERINGATAN  18+',w/2,806,w*.86,32,'#fff')
 lettering(c,'MEROKOK MEMBAHAYAKAN KESEHATAN',w/2,852,w*.94,21,'#fff')
 }
 })
}
function signage(g){
 const stand=group(g,1.233,-.27,-.124,2.32)
 pole(stand,iron,0,2.15,0,.076,6.74)
 for(const y of [3.39,5.49])rod(stand,iron,[0,y,0],[.83,y,0],.052)
 box(stand,black,.549,4.447,0,1.006,2.056,.085)
 screen(stand,advert(false),.549,4.447,.054,.948,1.977)
 box(stand,cream,.494,3.12,0,.922,.26,.046)
 screen(stand,painted(640,150,c=>{c.fillStyle='white';c.fillRect(0,0,640,150);lettering(c,'TOKO UMI',320,84,543,105,'#11182a')}),.494,3.12,.028,.91,.255)
 const sign=group(g,-2.268,0,-.08,PI)
 screen(sign,advert(true),0,2.017,0,4.526,.961)
 const banner=group(g,-.097,0,1.446,PI/2)
 screen(banner,painted(846,284,c=>{
 c.fillStyle='#992b2c';c.fillRect(0,0,846,284)
 c.fillStyle='#166752';c.beginPath();c.moveTo(0,142);c.lineTo(400,284);c.lineTo(0,284);c.fill()
 lettering(c,'MERDEKA',225,94,399,101,'#ecdbad','#7c2118')
 lettering(c,'HEPPII',295,176,201,64,'white')
 lettering(c,'1 JUNI – 17 AGUSTUS',650,77,321,28,'#fff4cf')
 lettering(c,'DESA NYATNYONO',650,151,319,32,'white')
 lettering(c,'KARYA NYATANYA',650,197,309,27,'white')
 }),0,2.136,0,2.57,1.024)
 label(stand,['POSKO','❮'],.37,.29,.099,.345,.232,'#f9f6e8','#192754')
 // Two brackets hold the board on the pole.
 for(const y of [.21,.37])rod(stand,iron,[0,y,.06],[.24,y,.06],.013)
}
function house(g){
 const bricks=painted(768,448,c=>{
 c.fillStyle='#a3927c';c.fillRect(0,0,768,448)
 for(let j=0;j<21;j++)for(let i=-1;i<16;i++){
 c.fillStyle=['#965436','#a76848','#8f5438','#744934'][(i*3+j*31+i*j+100)%4]
 c.fillRect(i*50+(j%2)*25,j*22,47,19)
 }
 },.06)
 const side=group(g,-1.07,0,5.326,PI/2)
 box(g,0x886a55,-12.031,1.04,5.47,21.704,4.35,4.74)
 box(g,0x91755d,-12.031,3.349,6.618,21.706,.523,2.449)
 const tri=new Patch()
 tri.tri([-2.696,3.551,0],[3.788,2.865,0],[0,5.244,0],0xffffff,[.144,.287],[1,0],[.5,1])
 tri.build(side,bricks)
 for(let s of [-1,1]){
 const span=s<0?2.694:3.804
 rod(side,wood,[0,5.23,.03],[s*span,5.23-.628*span,.03],.076)
 for(let j=0;j<Math.floor(span/.308);j++)box(side,wood,s*(j+.5)*.308,5.09-(j+.5)*.192,.083,.078,.123,.47)
 }
 roofPlane(g,[-11.855,3.677,7.971],22.44,2.695,0,-1,1.686)
 roofPlane(g,[-5.39,2.956,1.404],9.51,3.872,0,1,2.407)
 roofPlane(g,[-16.61,3.154,-.112],12.93,5.388,0,1,2.209)
 box(g,0x37312c,-16.45,2.978,.55,12.69,.42,.39)
 for(let i=0;i<31;i++)box(g,wood,-10.24-i*.41,3.081,.324,.069,.112,.914).rotation.x=-.38
 // West wall above the rising road, including its weather marks and ventilation slots.
 const mural=patina(0x929194,.96,.94,.78,3)
 mural.color.setScalar(.906)
 const c=mural.map.image.getContext('2d')
 c.save();c.fillStyle="#62656965";c.fillRect(0,0,1536,512);c.translate(68,67);c.scale(.707,.82)
 c.save();c.transform(1,-.038,-.31,1,117,45)
 c.globalAlpha=.81
 lettering(c,'NGURI URI',711,247,745,145,'#ededf3','#cecece')
 lettering(c,'NGATI',692,359,331,79,'#eeeef1')
 c.restore()
 // Fading paint, stencil outlines and overspray from the two supplied views.
 for(const [x,y,flip] of [[229,264,1],[1166,229,-1]]){
 c.save();c.translate(x,y);c.scale(flip,1);c.rotate(-.25)
 c.fillStyle='#dddde1c2';c.strokeStyle='#5a565880';c.lineWidth=2
 c.beginPath();c.moveTo(-58,-17)
 if(flip===1)c.bezierCurveTo(-99,-161,30,-145,41,-50)
 else for(let k=0;k<11;k++)c.lineTo(k*11-64,-97+14*(k%2))
 c.lineTo(48,-32);c.lineTo(70,-8);c.lineTo(53,33);c.lineTo(87,95);c.lineTo(-49,83);c.closePath();c.fill();c.stroke()
 for(let i of [0,1]){
 c.beginPath();c.arc(i*43-19,-29,23,0,PI*2);c.fill();c.stroke()
 c.fillStyle='#514d4b';c.fillRect(i*43-13,-29,5,5);c.fillStyle='#d2d3d497'
 }
 c.beginPath();c.moveTo(55,12);c.bezierCurveTo(-84,16,1,103,63,70);c.closePath()
 c.fillStyle='#6764669c';c.fill();c.stroke();c.restore()
 }
 for(let i=0;i<1700;i++){
 c.fillStyle=i%4?'#625f5c34':'#dadada30'
 c.fillRect((i*171.322)%1200,138+(i*i*.719)%250,1+i%3,4+i%18)
 }
 c.restore()
 box(g,0x757371,-16.42,.41,1.979,12.572,5.11,2.62)
 const wall=group(g,-16.42,0,.635,PI)
 screen(wall,mural,0,1.456,0,12.59,3.67)
 const glass=painted(128,128,c=>{
 c.fillStyle='#233333';c.fillRect(0,0,128,128)
 for(let i=-128;i<256;i+=11){
 c.strokeStyle='#778078';c.beginPath();c.moveTo(i,0);c.lineTo(i+128,128);c.moveTo(i,0);c.lineTo(i-128,128);c.stroke()
 }
 },.04)
 for(const [x,n] of [[ -3.52,3],[-1.64,4]]){
 box(wall,iron,x,1.891,.024,n*.26+.063,.262,.05)
 for(let k=0;k<n;k++)screen(wall,glass,x+(k-(n-1)/2)*.26,1.891,.055,.24,.203)
 }
 const aged=patina(0x888575,1.49,1,.63,2)
 for(let j=0;j<31;j++){
 const x=-10.334-j*.427,y=elevation(umi.x+x,umi.z+.28)-umi.y
 box(g,cement,x,y-.133,.315,.445,.442,.629).rotation.z=-.084
 if(j>=15){
 const base=elevation(umi.x+x,umi.z-.63)-umi.y
 box(g,aged,x,base+.18,-.63,.43,1.002,.165).rotation.z=-.084
 box(g,cement,x,base+.69,-.63,.437,.047,.189).rotation.z=-.084
 }
 }
 const porch=group(g,-7.651,.085,.531,PI)
 plot(porch,0,-1.624,4.99,3.547)
 box(porch,ceramic("#efe6d5","#e7dcc5",12,8),0,.012,-1.243,4.92,.068,3.413)
 const tread=patina(0xd9cdb1,.99,.32,.25,3)
 const travertine=ceramic('#f8deb3','#ead4af',2,13)
 for(let i=0;i<2;i++){
 box(porch,cement,0,-.367-i*.114,.469+i*.292,4.912,.591,.344)
 box(porch,tread,0,-.061-i*.114,.469+i*.292,4.93,.034,.354)
 }
 for(let i=0;i<2;i++){
 const s=i?1:-1
 box(porch,travertine,s*2.139,1.202,0,.318,2.57,.346)
 box(porch,cement,s*2.139,.116,0,.354,.153,.369)
 for(let j=0;j<3;j++)box(porch,mint,s*2.139,2.36+j*.081,0,.39+j*.084,.086,.4+j*.08)
 for(const z of [.794,.253])box(porch,z>.5?0x574338:mint,s*1.31,3.353,z,3.27,.138,.104).rotation.z=-s*.625
 for(let j=1;j<=7;j++)box(porch,wood,s*.32*j,4.2-.23*j,.467,.074,.101,.726)
  roofPlane(porch,[s*2.617,2.49,-1.184],4.11,2.617,-s,0,1.886)
 }
 const panel=new Patch()
 for(let i=-22;i<22;i++){
 const corner=x=>[x,2.363+.465*(1-(x/2.2)**2),.154]
 const crest=x=>[x,4.287-.716*Math.abs(x),.154]
 const a=corner(i/10),b=corner((i+1)/10)
 panel.quad(a,b,crest((i+1)/10),crest(i/10),mint)
 panel.quad(a,[a[0],a[1],-.23],[b[0],b[1],-.23],b,0x799187)
 }
 panel.build(porch,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 box(porch,patina(0x708e82,.6,.14,.69),0,1.455,-1.86,4.79,2.96,.19)
 const enamel=patina(0xe5e3dc,.48,.57,.15)
 for(let k=0;k<2;k++){
 const gate=group(porch,-1.174+k*1.67,0,.188)
 box(gate,enamel,0,.392,0,1.617,.48,.032)
 for(const y of [.139,.628,1.048,1.205])box(gate,iron,0,y,.008,1.695,.047,.062)
 for(let j=-6;j<=6;j++)box(gate,black,j*.119,.839,.008,.033,.401,.041)
 for(const s of [-1,1]){
 box(gate,iron,s*.823,.689,0,.05,1.167,.076)
 box(gate,black,s*.432,1.122,0,.109,.109,.041).rotation.z=PI/4
 pole(gate,black,s*.692,.092,.003,.057,.052).rotation.x=PI/2
 blob(gate,0x998771,s*.779,.419,.026,.012,.012,.01)
 }
 }
 box(porch,iron,-.34,.054,.19,3.58,.018,.048)
 box(porch,iron,-.376,1.058,.24,.223,.042,.037)
 for(const s of [-1,1]){
 box(porch,iron,s*1.935,.68,.25,.064,1.349,.069)
 box(porch,iron,s*1.935,1.287,.065,.065,.07,.414)
 contact(porch,s*2.117,.048,0,.93,.81)
 }
 for(let i=0;i<10;i++)box(porch,i%2?0x803d2a:0x984f31,-1.872+.149*i,1.164,-1.709,.144,2.251,.109)
 contact(porch,0,.052,-1.17,4.93,1.93)
  for(let s of [-1,1]){
 box(porch,wood,s*2.273,2.5,-1.166,.159,.179,3.49)
 for(let i=0;i<4;i++)box(porch,0x9f7861,s*2.087,2.624+i*.262,-1.23,.074,.101,3.29)
 }
 box(porch,0x342524,.045,.859,-1.744,.918,1.732,.537)
 for(let i=0;i<4;i++){
 box(porch,0x5c5241,.045,.28+i*.376,-1.457,.724,.294,.063)
 box(porch,0xe1e0ce,.045,.11+i*.38,-1.434,.798,.046,.04)
 }
 for(let x of [-.351,.441])box(porch,0xe1e0ce,x,.879,-1.433,.046,1.602,.046)
 for(let j=0;j<4;j++)for(let i=0;i<3;i++)pole(porch,[0x865a33,0x875044,0x8a8257][i],-.201+i*.249,.247+j*.374,-1.364,.082,.204)
 box(porch,wood,-.842,.737,-.721,1.745,.089,.711)
 box(porch,0xb7aea1,-.842,.792,-.721,1.672,.029,.693)
 box(porch,0x9a9b89,-.442,.88,-.694,.525,.146,.32)
 pole(porch,0x707f83,-1.48,.975,-.715,.104,.321)
 for(let x of [-1.47,-.216])box(porch,wood,x,.331,-.721,.076,.77,.546)
 scooter(porch,1.476,.05,-.962,.154,0x272322)
}
const run=.312,rise=.174
export function storefront(g){
 house(g)
 plot(g,-2.683,1.482,5.366,2.956)
 box(g,peach,-.935,1.162,4.872,1.334,3.75,4.464)
 box(g,wood,-2.938,1.463,2.832,4.067,2.985,.199)
 for(let j=0;j<11;j++)box(g,j%2?0xae5535:0x8c4229,-.53-j*.144,1.19,2.69,.14,2.441,.134)
 box(g,0x41302a,-3.382,1.108,2.679,2.669,2.393,.21)
 for(let j=0;j<3;j++){
 for(let i=0;i<12;i++)pole(g,[0xd8ab43,0x437c51,0xbb4537,0xf2e7c2][(i+j)%4],-2.223-i*.204,.97+j*.37,2.484,.073,.235)
 box(g,teak,-3.334,.829+j*.37,2.411,2.623,.052,.38)
 }
 // The four treads share their rise and run with shopFloor.
 const stepFace=patina(0xbe9e80,1.48,1.21,.33,3)
 const top=patina(0x9e927c,1.21,.34,.42,2)
 for(let i=0;i<4;i++){
 const x=(i+.5)*run,y=-i*rise
 box(g,stepFace,x,y-.145,1.49,run,.247,2.447)
 box(g,top,x+.011,y-.018,1.49,2.465,.036,run+.028).rotation.y=PI/2
 box(g,0x514438,x+.16,y-.042,1.49,.01,.012,2.413)
 for(let j=0;j<19;j++){
 const k=i*26+j
 blob(g,j%3?0x655944:0x586131,x+.15,y-.149+.012*cos(k*7.61),.386+j*.12+.072*cos(k*42),.009,.013+.011*cos(k),.044+.041*sin(k))
 }
 }
 box(g,peach,-2.351,-.082,.112,4.768,1.461,.259)
 box(g,salmon,.491,-.059,.129,1.293,1.5,.276)
 box(g,salmon,.975,-.056,.061,.5,1.488,.299)
 box(g,peach,1.117,-.177,4.892,.216,.953,4.335)
 const plinth=patina(0xf3c399,1.06,1.38,.17,2)
 box(g,plinth,1.117,-.428,4.892,.259,.457,4.335)
 box(g,salmon,1.117,.297,4.9,.232,.033,4.35)
 for(let i of [-1,1])box(g,peach,1.117,-.11,4.932+i*2.132,.236,1.226,.246)
 box(g,salmon,1.117,.086,6.968,.25,1.447,.264)
 for(let i=0;i<12;i++){
 const x=.969-i*.488
 box(g,plinth,x,-.591-.052*x,.112,.491,.365,.333).rotation.z=-.052
 }
 // Pitted plaster and dark runoff along the lower courses.
 for(let i=0;i<90;i++){
 const x=1.134-i*.064,y=-.654-.052*x
 blob(g,i%4===0?0x76654d:0x594d3a,x,y+.021*sin(i*5),-.05,.028,.04+.031*sin(i*45),.011)
 }
 box(g,peach,-2.315,.645,.114,4.838,.038,.277)
 const inner=patina(0xa89c84,1,.61,.26,2)
 box(g,inner,.53,-.225,5.015,1.206,.096,4.63)
 pole(g,teak,.241,.632,6.425,.021,1.615).rotation.z=-.108
 box(g,0x475761,.321,-.069,6.425,.24,.169,.079)
 const shutter=group(g,-.203,0,5.11,PI/2)
 box(shutter,wood,0,1.35,.035,1.889,1.27,.083)
 for(let i of [-1,1])box(shutter,teak,.926*i,1.464,.114,.074,1.53,.065)
 box(shutter,0x231e1b,0,1.537,.085,1.724,.678,.052)
 box(shutter,wood,0,1.809,.492,1.798,.077,.957).rotation.x=.246
 box(shutter,metal,0,2.223,.43,2.761,.055,1.221).rotation.x=.131
 box(shutter,teak,0,2.139,.719,2.51,.098,.077)
 for(let s of [-1,1])rod(shutter,wood,[s*.994,1.503,.047],[s*.994,2.137,.783],.048)
 for(const x of [-4.447,-2.742,-.045]){
 pole(g,teak,x,1.36,.175,.055,2.711)
 rod(g,wood,[x,2.539,-.25],[x,2.925,3.217],.067)
 }
 for(const [x,z,w,d,r] of [[-2.506,1.504,5.73,4.409,-.137],[-.83,4.777,2.196,5.108,.041]]){
 const m=group(g,x,2.819,z);m.rotation.x=r
 box(m,metal,0,0,0,w,.024,d)
 for(let j=0;j<w/.113;j++)box(m,0x827867,-w/2+j*.113,.018,0,.039,.028,d+.019)
 }
 for(let j=0;j<4;j++){
 const x=-4.927+j*1.586
 box(g,0x533422,x,2.73,1.5,.074,.093,4.273).rotation.x=-.137
 }
 // The entrance faces east, directly across the landing from the four steps.
 const entry=group(g,-1.088,0,1.485,PI/2)
 box(entry,wood,0,1.139,0,1.481,2.278,.122)
 box(entry,teak,0,1.072,.073,1.254,2.144,.042)
 for(const side of [-1,1]){
  box(entry,iron,side*.291,1.478,.098,.516,.99,.035)
  box(entry,wood,side*.291,.523,.098,.517,.748,.038)
 }
 box(entry,gold,-.477,1.005,.15,.061,.211,.061)
 const table=group(g,-3.054,0,1.131)
 box(table,wood,0,.814,0,1.22,.101,.751)
 for(const i of [-1,1])for(const j of [-1,1])box(table,iron,.516*i,.401,j*.295,.061,.785,.067)
 pole(table,0x59858f,0,.934,0,.218,.132)
 for(let i=0;i<6;i++)blob(table,gold,.121*sin(i),1.03,.127*cos(i),.06,.06,.072)
 for(let i=0;i<8;i++)box(g,teak,-.89,2.55+i*.066,3.16+i*.458,1.35,.118,.081)
 for(let x of [-2.96,-.81]){pole(g,wood,x,.491,1.781,.208,.073);pole(g,teak,x,.243,1.781,.083,.466)}
 pole(g,0xe0d7ba,.433,.005,3.324,.19,.36)
 for(const y of [.174,.085,-.108])pole(g,y===.085?red:metal,.433,y,3.324,.195,.035)
 signage(g)
}

export function crossroads(collect){
 const root=new T.Group(),g=group(root,umi.x,umi.y,umi.z)
 storefront(g)
 const pos=group(root,192.245,elevation(192.245,-128.73),-128.73,-2.743)
 box(pos,0xe4c18a,0,.888,-1.334,5.73,3.86,.17)
 box(pos,ceramic("#efe4d4","#d5c6ae",12,6),0,-.679,0,5.72,1.446,3.05)
 box(pos,0x6fb27d,0,2.74,0,6.159,.157,3.66).rotation.x=.07
 for(let i of [-1,1]){
 pole(pos,0xd88748,i*2.491,1.397,1.241,.119,2.693)
 box(pos,0x78bc8e,i*2.748,.619,0,.123,1.207,2.795)
 }
 label(pos,['POS OJEK 01'],0,2.542,1.861,3.017,.276,'#8cb881','#193529')
 box(pos,wood,0,.501,-.964,4.693,.157,.649)
 for(let i of [-1,1])scooter(pos,i*1.616,.047,.422,-.36,i>0?red:iron)
 pole(pos,0x68655e,2.948,3.613,1.671,.105,8.21)
 box(pos,0x534533,2.948,4.72,1.668,.72,.82,.62)
 rod(pos,iron,[2.948,6.612,1.671],[2.194,7.27,3.211],.041)
 box(pos,metal,2.194,7.272,3.211,.346,.104,.741)
 for(let i=-1;i<=1;i++)rod(pos,iron,[2.89,6.81+i*.203,1.71],[-8.69,7.42+i*.183,1.88],.019)
 pole(g,iron,-.878,5.328,5.337,.031,2.528)
 rod(g,iron,[-1.455,6.314,5.337],[-.123,6.314,5.337],.023)
 for(let j=0;j<3;j++){
 const a=[2.89,6.621+j*.203,1.71],b=[15.56,6.557+j*.193,-11.3]
 rod(pos,iron,a,b,.017)
 rod(pos,iron,b,[25.53,7.733+j*.197,-24.93],.015)
 }
 rod(g,iron,[-.878,6.31,5.337],[10.6,6.184,-1.28],.012)
 box(pos,rock,0,1.217,-3.603,5.693,3.161,4.433)
 box(pos,metal,0,2.825,-3.255,6.15,.122,5.922).rotation.x=-.063
 for(let j=0;j<2;j++)box(pos,0x615963,2.865,1.468,-2.37-j*1.852,.064,.744,.527)
 // Exact outline of the shelter: you can walk in under its roof.
 collect?.(pos)
 neighborhood(root,collect)
 batch(root,scene,80)
}
export const umiDoor={x:umi.x-.334,z:umi.z+1.485}
export function atUmiDoor({x,z}){
 return x>=umi.x-1.01&&x<=umi.x+.23&&Math.abs(z-umiDoor.z)<.639
}
export function tokoHit(x,z){
 const u=x-179,v=z+129
 if(u< -16.3&&u> -23.4&&v>-.95&&v<3.32)return true
 if(u>2||u< -22.8||v<(u< -1?-.04:-.22)||v>8.165)return false
 // The terrace wall ends at the last pillar, 7.1 m along the side street.
 if(v>2.411&&u<.057||v>2.45&&v<7.16&&Math.abs(u-1.117)<.34)return true
 if(v<.531&&u>=-9.91&&u<1.415||v>.338&&u<-9.91)return true
 return u< -1.014
}
export function shopFloor(x,z,base){
 const v=z+129,u=x-179
 if(u>=-5.4&&u<=1.386&&v>=.03&&v<=2.824)
 return u<=run*4?umi.y-rise*Math.max(0,Math.floor(u/run)):base
 return base
}
