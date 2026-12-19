import {T,land,box,blob,pole,rod,group,Patch} from './kit.js'
import {coversRoad,widths} from './roadside.js'
import data from './map.json'
import {checks} from './survey-data.json'

// The camera can be on a neighbouring road. Associate a short treatment
// with the closest segment only when both distance and bearing agree.
function locate(q){
 const x=(q.lon-data.lon)*data.sx,z=(data.lat-q.lat)*data.sz
 let range=6,site
 const yaw=q.heading*Math.PI/180
 for(const [id,type,path] of data.ways){
  const w=widths[type]
  if(!w)continue
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b,l=Math.hypot(u,v)
   if(!l)continue
   const t=T.MathUtils.clamp(((x-a)*u+(z-b)*v)/(l*l),0,1)
   const X=a+u*t,Z=b+v*t,r=Math.hypot(x-X,z-Z)
   if(r>=range)continue
   const along=(Math.sin(yaw)*u-Math.cos(yaw)*v)/l
   range=r
   site={x:X,z:Z,id,w,turn:Math.atan2(u,v)+(along<0?Math.PI:0),aligned:Math.abs(along)>.79}
  }
 }
 return site
}
const pavement=[]
const references=new Map()
for(const q of checks){
 const surface=/\b(jalan|gang|ruas|jalur) (?:lebar |sempit )?(?:ber)?paving\b/i.test(q.note)?'paving':
 /(?:jalan|gang|jalur|ruas|raya berpermukaan) (?:sempit |lebar )?beton\b/i.test(q.note)?'beton':
 /tanpa marka/i.test(q.note)?'aspal':null
 const p=locate(q)
 if(!p)continue
 references.set(q.pano,p)
 if(p.aligned&&surface&&p.w>=2.5)pavement.push({...p,surface})
}
export function observedPaving(c,x,z,paths){
 c.save()
 for(const p of pavement){
  if(Math.abs(p.x-x)>145||Math.abs(p.z-z)>145)continue
  const path=paths.get(p.id)
  if(!path)continue
  c.save()
  c.translate(p.x,p.z);c.rotate(-p.turn)
  c.beginPath();c.rect(-p.w/2,-8,p.w,20);c.clip()
  c.rotate(p.turn);c.translate(-p.x,-p.z)
  c.lineWidth=p.w-.04;c.setLineDash([])
  c.strokeStyle={aspal:'#777676',beton:'#b5afa2',paving:'#9d9790'}[p.surface]
  c.stroke(path)
  if(p.surface!=='aspal'){
   c.translate(p.x,p.z);c.rotate(-p.turn)
   c.strokeStyle=p.surface==='paving'?'#605d585e':'#776d6088'
   c.lineWidth=.07;c.beginPath()
   if(p.surface==='paving'){
    c.rotate(Math.PI/4)
    for(let i=-27;i<=27;i++)for(let j=-27;j<=27;j++){
     const a=i*.52,b=j*.52
     if((i+j)%2)c.rect(a,b,.52,1.04)
    }
   }else for(let j=-2;j<5;j++){c.moveTo(-4,j*3.2);c.lineTo(4,j*3.2)}
   c.stroke()
  }
  c.restore()
 }
 c.restore()
}

const cream=0xf7ecd2,red=0xb4322f,iron=0x393d3b,wood=0x795337
function bananas(g){
 for(let j=0;j<3;j++){
  const h=[2.86,2.2,1.57][j],x=[0,.75,-.57][j]
  const plant=group(g,x,0,-.22*j)
  pole(plant,0x778748,0,h*.5-.14,0,.126,h+.31)
  const leaves=new Patch()
  for(let k=0;k<8;k++){
   const a=k*2.4+j,r=h*.65
   const pt=(i,w)=>{
    const t=i/6,m=w*Math.sin(Math.PI*t)*.29
    return [Math.cos(a)*t*r+Math.sin(a)*m,h+(1.75*t-2.1*t*t)*r-.09*Math.abs(w),Math.sin(a)*t*r-Math.cos(a)*m]
   }
   for(let i=0;i<6;i++)for(const s of [-1,1]){
    leaves.quad(pt(i,0),pt(i+1,0),pt(i+1,s),pt(i,s),s<0?0x52803c:k%2?0x659938:0x89a23b)
   }
  }
  leaves.build(plant)
 }
}
function laundry(g){
 for(const x of [-1.36,1.36])pole(g,iron,x,.84,0,.035,2.04)
 rod(g,cream,[-1.36,1.73,0],[1.36,1.73,0],.013)
 for(const [i,col] of [0x9c4d48,cream,0x37518a,0xd69156,0x62786e].entries()){
  const shirt=group(g,(i-2)*.496,1.71,0,i*.04)
  box(shirt,col,0,-.31,0,.36,.62,.029)
  for(const k of [-1,1])box(shirt,col,.19*k,-.119,0,.12,.195,.03).rotation.z=k*.44
  box(shirt,wood,-.07,0,.01,.025,.089,.036)
 }
}
function planters(g){
 for(const x of [-1,1])box(g,iron,x,.36,0,.053,1.05,.36)
 for(let j=0;j<2;j++){
  box(g,wood,0,.33+j*.49,0,2.24,.058,.42)
  for(let i=-2;i<=2;i++){
   const x=.415*i,y=.48+j*.49
   pole(g,[0xb64332,0xeec54a,0x398693][(i+j+3)%3],x,y,0,.153,.258)
   for(let k=0;k<5;k++)blob(g,k%2?0x357244:0x74a04c,x+.125*Math.sin(k*2),y+.216,Math.cos(k*2)*.11,.089,.19,.083).rotation.z=-.55*Math.sin(k*2)
  }
 }
}

export function fieldDetails(H,label,collect){
 const details=group(land)
 const at=(x,z,a)=>group(details,x,H(x,z),z,a)
 function roadside(pano,side,along,draw,extra=1.2){
  const p=references.get(pano)
  if(!p)return
  const s=Math.sin(p.turn),c=Math.cos(p.turn),w=side*(p.w*.5+extra)
  const x=p.x+along*s+c*w,z=p.z+along*c-s*w
  if(!coversRoad(x,z,.48))draw(at(x,z,p.turn-side*Math.PI/2))
 }
 // Local +X points left in the direction of travel.
 for(const [pano,side] of [['w4NCdqKP0xTk3Bh9OgL2xg',1],['yVh89lejOhHDM3qXmC8wdQ',1],['Iw5xjSqAmm4Po_xPvFhsug',1],
  ['NATWQubrO0rh59510qsqCg',-1],['NATWQubrO0rh59510qsqCg',1],['_LLMBoR_PNtg_C4YWHL4aA',-1],
  ['frYCZ_kfUNoOr96VwJ2Iog',-1],['tEC1Gvw0c4R8mX68UY72kg',1],['Y0d-qlzidGyyPNoaCqZ_SQ',1],
  ['i24KSK43byfUyh7Fir1Maw',1],['d9Fv8G2MiJUwZEm4-1ksSg',-1],['xTBaxKmoAKz_TfhO7-qx-Q',-1],['orbzYwBR3Vit56m7lRVxNA',1],['8Qamdt4JmY69ULwSv2pFYA',-1]]){
  roadside(pano,side,5,bananas,2.1)
 }
 // Sogo, Jl. Kalasan and the narrow alleys to the east.
 for(const [pano,side] of [['IhIbxiH24SVmaPszWHbXCg',-1],['_LLMBoR_PNtg_C4YWHL4aA',1],
  ['LMf_07-N8PvRKtrBMypWTg',1],['ptCzW8NGT7wsCBpyhbfhGQ',-1],['UBnEaWmEcTsslkkFxjl43w',-1],
  ['R9vT0M2vtUMJILI0CiUGIg',-1],['zCQp09MGQ1hZTNZpCzM3pQ',1],['RgvOw4FZsq8p9H0U3i3C_w',1]])roadside(pano,side,4,laundry)
 roadside('UBnEaWmEcTsslkkFxjl43w',-1,7.1,planters,.94)
 roadside('8Qamdt4JmY69ULwSv2pFYA',1,3.5,planters)
 for(let i=0;i<5;i++){
  roadside('IhIbxiH24SVmaPszWHbXCg',1,1.5+i*1.32,g=>{
   box(g,0xe4b932,-.59,.47,0,.21,1.52,.22)
   for(const y of [.31,1.11])box(g,0xe4b932,0,y,0,1.34,.14,.15)
   for(const sign of [-1,1])rod(g,iron,[-.35,.71+sign*.31,0],[.35,.71-sign*.31,0],.034)
  },.72)
  for(const side of [-1,1])roadside('Y0d-qlzidGyyPNoaCqZ_SQ',side,5+i*2.2,g=>{
   box(g,iron,0,.17,0,.24,.83,.24)
   box(g,cream,0,.71,0,.24,.3,.24)
  },.6)
 }
 roadside('yVh89lejOhHDM3qXmC8wdQ',-1,5,planters)
 roadside('HZvsQ5K3sd2MfZpTFCSEQQ',1,4,planters)
 roadside('PrfOfMv_Dd0kUo_5k7uRDA',1,4,laundry)
 for(const side of [-1,1]){
  roadside('gyw8gFkNiSuoz4D9ImMVQQ',side,side===1?3:7,laundry)
  roadside('l230BOoSLzqUjwCv4EHTmA',side,side===1?4:8,laundry)
 }
 for(let i=0;i<14;i++){
  roadside('nXq1ERLLETqRkIkzPJO8wA',1,i-.5,g=>box(g,i%2?0xe9b72a:iron,0,-.025,0,1,.36,.24),.14)
  roadside('nXq1ERLLETqRkIkzPJO8wA',-1,i-.5,g=>{
   box(g,cream,0,.45,0,.104,1.64,.104)
   for(const h of [.38,1.09])box(g,cream,0,h,0,1.04,.08,.08)
  },.55)
 }
 // At the crossroads the camera sits on the opposite branch to the
 // arch. Centre it over the continuation, OSM 664953984, facing west.
 const rt=at(1624.4,-509.94,-Math.PI/2+.018)
 const orange=0xe37232,navy=0x253f65
 for(const side of [-1,1]){
  const x=side*2.85
  box(rt,orange,x,1.43,0,.55,4.44,.65)
  box(rt,navy,x,.19,0,.75,1.25,.84)
  for(const y of [.86,3.12,3.57])box(rt,navy,x,y,0,.73,.15,.79)
  box(rt,cream,x,3.75,0,.83,.12,.85)
  blob(rt,0xfff3c8,x,4,0,.17,.23,.17)
 }
 const rail=(i,h)=>[i*.475,3.47+h+1.04*(1-(i/6)**2),0]
 for(let i=-6;i<6;i++){
  for(const h of [0,.35])rod(rt,cream,rail(i,h),rail(i+1,h),.051)
  rod(rt,cream,rail(i,0),rail(i+1,.35),.026)
 }
 label(rt,['RT 02   RW 05'],0,4.6,.08,2.7,.48,'#fff9e6','#213f60')
 pole(rt,iron,0,4.24,0,.035,.55)
 pole(rt,navy,0,3.99,0,.22,.16,true)
 blob(rt,0xffedbe,0,3.86,0,.135,.15,.135)
 const yellow=at(1243.65,-1621,.053)
 for(const side of [-1,1]){
  const x=2.88*side
  box(yellow,0xe8b634,x,1.66,0,.69,4.98,.66)
  box(yellow,iron,x,.25,0,.87,1.17,.82)
  for(const y of [.91,3.64,4.16])box(yellow,red,x,y,0,.8,.16,.75)
  box(yellow,iron,x,4.33,0,.91,.17,.91)
 }
 box(yellow,0xe8b634,0,4.04,0,5.44,.54,.42)
 box(yellow,iron,0,4.34,0,5.48,.11,.5)
 label(yellow,['17     08     24'],0,4.04,.23,3.15,.46,'#e8b634','#752220')
 // Side entrance with the red and white Independence Day numerals.
 const arch=at(695.3,-115.56,-Math.PI/2-.0266)
 for(const s of [-1,1]){
  box(arch,red,2.74*s,1.99,0,.53,4.87,.48)
  for(const y of [.45,1.53,3.65,4.31])box(arch,cream,2.74*s,y,0,.69,.14,.63)
  box(arch,iron,2.74*s,.14,0,.8,.78,.71)
 }
 box(arch,red,0,4.6,0,6.23,.46,.44)
 label(arch,['17     08     45'],0,4.64,.25,3.78,.62,'#a32b25','#fff8e1')
 // The sign, canopy and shop counter face Jalan Borobudur.
 const kiosk=at(1315.3,474.4,-.018)
 for(const s of [-1,1])for(const d of [-1,1])pole(kiosk,wood,s*2.13,1.29,d*1.55,.067,3.03)
 box(kiosk,0x817e70,0,2.8,0,4.98,.13,3.81).rotation.x=.11
 box(kiosk,0xb2885b,0,1.16,-1.46,4.3,2.8,.14)
 box(kiosk,wood,0,.51,.73,3.59,1.07,.71)
 box(kiosk,cream,0,1.06,.73,3.72,.076,.83)
 label(kiosk,['SOTO AYAM   ·   NASI PECEL'],0,2.26,1.61,4.1,.65,'#ffe17d','#a62621')
 for(let i=0;i<5;i++)pole(kiosk,i%2?cream:red,1.13-i*.38,1.21,.73,.13,.22)
 collect?.(details)
}
