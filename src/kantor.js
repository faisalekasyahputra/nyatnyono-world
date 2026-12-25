import {T,PI,rod,box,pole,group,mesh,blob,Patch,texture,lantern} from './kit.js'
import {label,scooter,clay,wood} from './ziarah.js'
import {collect} from './halang.js'
const wall=0xefd28e,light=0xffedc5,rose=0xbb6860,trim=0x974c3c,metal=0x645752,frame=0x6e3621
const glass=0x352f29
const roof=new T.MeshLambertMaterial({map:clay,side:T.DoubleSide,color:0xffcfaa})
const slope=Math.atan2(2.14,5.82)
function facade(g){
 // Low tiled roof and projecting front gable, facing Jl. Hasan Munadi.
 for(const s of [-1,1]){
 box(g,roof,0,4.93,s*2.91,17.56,.116,6.21).rotation.x=s*slope
 box(g,light,0,3.61,s*5.54,17.63,.43,.19)
 for(const y of [3.79,3.86])box(g,trim,0,y,s*5.67,17.65,.052,.081)
 const x=8.27*s
 box(g,wall,x,1.91,-.952,.21,3.82,8.44)
 const side=new Patch()
 side.tri([x,3.79,-5.64],[x,3.79,5.64],[x,6.01,0],wall)
 side.build(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 for(let k=0;k<4;k++)box(g,frame,s*5.48,1+k*.455,-4.62,3.3,.08,.55)
 for(let k=0;k<30;k++)box(g,[0xb78856,0x306d59,0x903d34][k%3],s*5.48+(k%10)*.295-1.36,1.226+Math.floor(k/10)*.454,-4.62,.235,.354,.37)
 }
 box(g,trim,0,6.03,0,17.78,.14,.192)
 const pediment=new Patch()
 pediment.tri([-2.34,3.88,5.87],[2.34,3.88,5.87],[0,5.59,5.87],wall)
 pediment.build(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 for(const s of [-1,1]){
 box(g,roof,1.172*s,4.744,4,2.91,.104,4.29).rotation.z=-s*.631
 box(g,trim,1.172*s,4.744,6.17,2.98,.149,.131).rotation.z=-s*.631
 box(g,light,1.148*s,4.634,6.14,2.91,.089,.093).rotation.z=-s*.631
 }
 pole(g,0x251f19,0,4.426,5.892,.112,.071).rotation.x=PI/2
 // The overhang curves out above the central pair of doors.
 for(const [x,w] of [[-6,5.95],[0,5.95],[6,5.95]]){
 for(let i=0;i<12;i++){
 const u=(i+.5)/12-.5,v=5.76+.47*Math.cos(Math.PI*u),q=group(g,x+u*w,0,v,Math.atan(.247*Math.sin(PI*u)))
 box(q,wall,0,3.61,-.48,.545,.432,1.11)
 box(q,trim,0,3.81,.081,.553,.06,.068)
 box(q,0xbd7863,0,3.743,.079,.553,.034,.07)
 }
 }
 box(g,light,0,3.345,4.21,17.34,.115,2.92)
 for(const x of [-8.04,-2.18,2.18]){
 box(g,wall,x,1.671,5.253,.282,3.35,.302)
 for(let i=0;i<5;i++)box(g,rose,x,.133+i*.242,5.253,.328,.229,.353)
 }
 for(const s of [-1,1]){
 box(g,wall,s*4.564,1.86,3.12,7.28,3.72,.22)
 box(g,frame,s*.911,1.298,3.281,.134,2.61,.165)
 const door=group(g,s*.895,0,3.15,s*1.42)
 box(door,wood,-s*.41,1.247,0,.818,2.494,.113)
 box(door,glass,-s*.41,1.65,.065,.591,1.19,.055)
 }
 box(g,wall,0,3.06,3.12,2.18,1.09,.21)
 box(g,frame,0,2.492,3.267,1.866,.107,.146)
 label(g,['KANTOR DESA','NYATNYONO'],0,2.91,3.32,1.84,.548,'#242020','#ff7262')
 for(const [x,w,door] of [[-7.26,1,1],[-5.876,1.56],[-2.65,1.21],[-1.52,.91],[1.52,.9],[3.83,1.22,1],[6.49,1.81]]){
 const p=group(g,x,0,3.275)
 box(p,frame,0,door?1.27:1.528,0,w,door?2.54:2.028,.162)
 if(door)box(p,wood,0,1.152,.083,w-.15,2.265,.065)
 else{
 box(p,glass,0,1.413,.09,w-.163,1.569,.051)
 for(let j=-1;j<=1;j++)box(p,frame,j*(w-.135)/4,1.404,.142,.053,1.59,.078)
 box(p,frame,0,1.373,.142,w,.057,.071)
 }
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(p,glass,(i-1.5)*w*.222,2.31+j*.112,.09,w*.173,.074,.04)
 }
 box(g,wall,6.45,1.7,4.432,3.49,3.4,2.59)
 box(g,frame,6.44,1.562,5.76,1.94,1.91,.09)
 box(g,glass,6.44,1.562,5.818,1.784,1.768,.044)
 for(let i=-2;i<=2;i++)box(g,frame,6.44+i*.298,1.56,5.846,.055,1.79,.064)
 for(const x of [-4.25,2.615,4.803]){
 const p=group(g,x,1.555,x>4?5.853:3.327)
 box(p,light,0,0,0,1.239,1.588,.044)
 box(p,0x32644d,0,.677,.037,1.181,.17,.034)
 for(let j=0;j<7;j++)for(let k=0;k<3;k++)box(p,(j+k)%3?0xc8ceb9:0x85b19b,(k-1)*.372,.452-j*.173,.032,.319,.123,.031)
 }
 box(g,0x32528c,4.72,.45,6.29,.804,.912,.72)
 label(g,['SEKRETARIAT','PEMERINTAH DESA'],-6.46,2.913,3.365,2.31,.562,'#562d24','#ffe7ad')
}
function boards(g){
 // Along the plinth of the neighbour on the left.
 const stand=group(g,-12.2,0,7.5,1.125)
 for(const x of [-2.77,2.77])pole(stand,metal,x,1.48,0,.056,3.28)
 for(const y of [1.297,2.089,2.93])box(stand,metal,0,y,0,6.71,.062,.101)
 const sign=(lines,x,y,w,h)=>label(stand,lines,x,y,.095,w,h,'#fff9ea','#2f3032')
 sign(['KANTOR KEPALA DESA','NYATNYONO'],0,2.61,2.31,1.037)
 for(const [i,name] of ['LINMAS','LKMD','BPD','PKK'].entries())sign([name],[-2.87,-1.74,1.74,2.87][i],2.523,1.061,.716)
 for(const [i,name] of ['KARANG TARUNA','GAPOKTAN','BUM DESA','TUNAS MUDA'].entries())sign([name],(i-1.5)*1.558,1.673,1.501,.662)
 const wallSide=group(g,7.41,0,9.05,.372)
 box(wallSide,wall,0,-.824,0,7.91,3.02,.203)
 box(wallSide,light,0,.71,0,7.945,.088,.256)
 // Low enough to stay below the parking canopy.
 const rack=group(wallSide,.549,0,-.215)
 for(let s of [-1,1])pole(rack,0x227256,s*2.193,1.17,0,.052,2.76)
 for(const y of [.8,1.66,2.52])box(rack,0x237861,0,y,0,4.52,.067,.083)
 for(let j=0;j<6;j++)label(rack,[['FATAYAT NU','IPNU • IPPNU','BANSER','NAHDLATUL ULAMA','MUSLIMAT','GP ANSOR'][j],'NYATNYONO'],(j%3-1)*1.412,1.23+Math.floor(j/3)*.86,.022,1.298,.74,'#92c2ab','#193e34')
}
// OSM 1396579655 is 28.2 m deep: the public hall, a wing of 12.3 x 10 m behind
// it and the parking canopy in front. Roof line and openings are estimated.
function wing(g){
 const solid=group(g),L=-4.63,R=7.7,back=-15.7,start=-5.5,mid=(L+R)/2,W=R-L,D=start-back
 box(solid,wall,mid,1.93,back+D/2,W,3.86,D)
 box(solid,0x9e8771,mid,-1.6,back+D/2,W+.1,3.2,D)
 for(const [a,b,w,turn] of [[mid,back,W,PI],[L,back+D/2,D,-PI/2],[R,back+D/2,D,PI/2]]){
  const f=group(g,a,0,b,turn)
  box(f,rose,0,.4,.01,w+.03,.8,.04)
  box(f,light,0,3.7,.08,w+.2,.32,.16)
  const n=turn===PI?4:3
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*w/n,door=turn===PI&&i===2
   box(f,frame,x,door?1.2:1.68,.06,door?1.1:1.56,door?2.4:1.5,.12)
   if(door)box(f,wood,x,1.17,.13,.94,2.3,.04)
   else{
    box(f,glass,x,1.68,.125,1.4,1.34,.03)
    for(const k of [-1,0,1])box(f,frame,x+k*.35,1.68,.15,.055,1.4,.04)
   }
  }
 }
 // The ridge runs into the hall roof. The eaves stop where both slopes meet.
 const p=new Patch(),y=3.86,rise=.3677,e=W/2+.5,top=y+W/2*rise,low=top-e*rise,far=back-.45
 const meet=h=>-(6.01-h)/rise-.04
 for(const s of [-1,1]){
  const a=[mid,top,meet(top)],b=[mid,top,far],c=[mid+s*e,low,far],d=[mid+s*e,low,meet(low)]
  p.quad(c,d,a,b,0xffffff,D/3.2,e/2.4)
 }
 p.build(g,roof)
 const end=new Patch()
 end.tri([L,y,back],[R,y,back],[mid,top,back],wall)
 end.build(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 box(g,trim,mid,top+.02,(far+meet(top))/2,.19,.14,meet(top)-far)
 for(const s of [-1,1])box(g,trim,mid+s*e/2,(top+low)/2,far,Math.hypot(e,top-low),.14,.1).rotation.z=-s*Math.atan(rise)
 collect(solid)
}
function parking(g){
 const c=group(g,8.15,0,8.45),w=5.6,d=7.9
 for(const x of [-w/2+.12,w/2-.12])for(const z of [-d/2+.12,0,d/2-.12])pole(c,metal,x,.45,z,.055,5.3)
 for(const z of [-d/2+.12,0,d/2-.12])box(c,metal,0,3.06-z*.03,z,w,.1,.08)
 for(let i=0;i<3;i++)box(c,metal,(i-1)*w*.46,3.14,0,.06,.08,d).rotation.x=.03
 const deck=box(c,0x8d8780,0,3.2,0,w+.3,.03,d+.3);deck.rotation.x=.03
 for(let i=0;i<30;i++)box(c,0x77716a,-w/2+i*w/29,3.225,0,.045,.045,d+.32).rotation.x=.03
 collect(c)
}
export function office(g){
 facade(g);boards(g)
 box(g,0x9e8771,0,-.866,0,16.67,1.678,11.52)
 box(g,0xe0bb8d,0,-.042,0,16.72,.084,11.5)
 for(let i=-16;i<=16;i++)box(g,0xb89877,i*.5,.002,0,.009,.004,11.5)
 for(let k=-11;k<=11;k++)box(g,0xb89877,0,.002,k*.5,16.68,.004,.009)
 wing(g);parking(g)
 // Level ground ends at x 8.6. roomHit() in world.js blocks x 6.3 to 10.55 here.
 for(let i=0;i<3;i++)scooter(g,6.45+i*1.05,-.134,6.844,.51,[0x293541,0xa3372a,0x403432][i])
 pole(g,0x77756c,4.16,2.82,9.619,.043,6.38)
 rod(g,metal,[4.16,5.995,9.619],[4.16,6.23,9.023],.043)
 box(g,darkGrey,4.16,6.24,8.91,.31,.073,.55)
 lantern(g,4.16,6.17,8.86,{post:[4.16,0,9.619]})
 const mast=group(g,3.7,0,-4.56)
 for(let s of [-1,1])pole(mast,metal,.23*s,8.2,0,.022,16.4)
 for(let i=0;i<26;i++)rod(mast,metal,[(i%2-.5)*.46,i*.62,0],[(.5-i%2)*.46,(i+1)*.62,0],.012)
 for(let i=0;i<3;i++)rod(g,0x343237,[-22,7.4+i*.38,18],[18,6.7+i*.38,4.2],.017)
}
const darkGrey=0x434445
