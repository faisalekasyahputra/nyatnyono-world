import {T,PI,group,box,mesh,pole,rod,texture,batch,scene,animate} from './kit.js'
import {villageAtlas} from './bahan.js'

// Share the 4x4 sheet across all kiosks. Cached UV layouts stay compatible
// with the village's instanced geometry batching.
const paint=new T.MeshLambertMaterial({map:villageAtlas(),side:T.DoubleSide})
const shapes=new Map()
function plank(g,tile,...args){
 if(!shapes.has(tile)){
  const geo=new T.BoxGeometry(),uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,((tile%4)+.018+uv.getX(i)*.964)/4,(3-(tile>>2)+.018+uv.getY(i)*.964)/4)
  shapes.set(tile,geo)
 }
 return mesh(g,shapes.get(tile),paint,...args)
}
const cream=0xffe9b9,teak=0x793d20,red=0xce3920,ink=0x30221e,green=0x186447
const bulb=new T.MeshBasicMaterial({color:0xffdf88})
const glass=new T.MeshPhongMaterial({color:0xd3f3f4,transparent:true,opacity:.16,depthWrite:false,shininess:60})
const porcelain=new T.MeshLambertMaterial({map:texture(128,128,c=>{
 c.fillStyle='#075442';c.fillRect(0,0,128,128)
 c.fillStyle='#ffebc9'
 for(let i=1;i<440;i++)c.fillRect((i*3721%1811)%128,(i*i*73%929)%128,2,2)
})})
const ring=new T.TorusGeometry(1,.145,5,14),bun=new T.SphereGeometry(1,8,5)
const fruit=new T.TorusGeometry(.126,.038,6,10,2.26)
const cake=new T.TorusGeometry(.055,.024,5,10)
const orb=(g,c,...args)=>mesh(g,bun,c,...args)
const top=1.105
function canopy(g){
 // Round-edged striped fabric cutouts, alternating sides of the same sheet.
 if(!shapes.has('cloth')){
  const pos=[],uv=[],idx=[]
  for(let i=0;i<16;i++)for(let j=0;j<=6;j++){
   const u=j/6,x=(i+u)*.315-2.52,k=pos.length/3
   pos.push(x,2.72,1.585,x,2.424-.103*Math.sin(PI*u),1.606)
   const s=(2+.02+((i%8)+u)*.96/8)/4
   uv.push(s,.737,s,.51)
   if(j)idx.push(k-2,k-1,k,k-1,k+1,k)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  shapes.set('cloth',geo)
 }
 mesh(g,shapes.get('cloth'),paint)
 plank(g,7,0,2.75,1.59,5.08,.11,.12)
 for(let i=-8;i<=8;i++)orb(g,ink,i*.314,2.703,1.615,.012,.012,.012)
 let last
 for(let i=-8;i<=8;i++){
  const x=i*.306,h=2.54-.26*Math.sin(Math.abs(i)*PI/8)
  const p=[x,h,1.685]
  if(last)rod(g,ink,last,p,.009)
  if(i%2){
   pole(g,ink,x,h-.049,1.685,.026,.095)
   orb(g,bulb,x,h-.134,1.685,.051,.077,.051)
  }
  last=p
 }
}
function display(g,x){
 const z=.61
 for(const y of [top+.03,top+.36,top+.7]){
  plank(g,7,x,y,z,1.13,.058,.57)
  if(y>top+.5)continue
  for(const i of [-1,1]){
   const X=x+i*.264
   pole(g,cream,X,y+.046,z,.223,.032)
   for(let a=0;a<6;a++){
    const u=X+.119*Math.cos(a*PI/3),v=z+.119*Math.sin(a*PI/3)
    if(y>top+.1){
     mesh(g,cake,a%2?0xf3a292:0x96502d,u,y+.1,v).rotation.x=PI/2
    }else orb(g,0xde8c29,u,y+.114,v,.084,.067,.079)
   }
   if(y<top+.1)for(const a of [-1,1])orb(g,0xffb842,X+a*.08,y+.205,z,.083,.071,.075)
  }
 }
 for(const a of [-1,1])for(const b of [-1,1])plank(g,7,x+a*.526,top+.36,z+b*.251,.055,.68,.054)
 box(g,glass,x,top+.375,z+.268,1.03,.62,.012).castShadow=false
}
function tea(g,x){
 const y=top+.13,z=.62
 orb(g,porcelain,x,y,z,.168,.135,.157)
 pole(g,porcelain,x,y+.12,z,.119,.034)
 pole(g,ink,x,y+.155,z,.034,.045)
 rod(g,porcelain,[x-.103,y,z],[x-.251,y+.129,z],.034)
 mesh(g,ring,ink,x,y+.147,z,.111,.145,.086)
 for(const n of [-1,1]){
  const u=x+n*.108
  pole(g,porcelain,u,top+.058,.87,.064,.116)
  pole(g,ink,u,top+.117,.87,.053,.005)
  mesh(g,ring,porcelain,u+.066,top+.058,.87,.034,.041,.032)
 }
}
function jar(g,x,c,h){
 const z=.659
 pole(g,c,x,top+.02,z,.127,.04)
 pole(g,glass,x,top+h/2,z,.12,h).castShadow=false
 pole(g,c,x,top+h,z,.129,.051)
 pole(g,c,x,top+h+.037,z,.056,.035)
 for(let j=0;j<5;j++)for(let i=0;i<4;i++){
  const a=i*PI/2+j*.8
  orb(g,c===red?0xffdfa1:[green,0xf39523,cream,red][(i+j)%4],x+.063*Math.cos(a),top+.067+j*(h-.12)/5,z+.063*Math.sin(a),.046,.036,.046)
 }
}
function rice(g,x){
 const z=.62
 pole(g,0xda9c52,x,top+.029,z,.298,.059)
 pole(g,green,x,top+.062,z,.277,.014)
 pole(g,0xffbf17,x,top+.285,z,.18,.45,true)
 pole(g,green,x,top+.466,z,.052,.122,true)
 for(let i=0;i<9;i++){
  const a=i*PI*2/9
  orb(g,[red,0x7cac34,0xb85720][i%3],x+.221*Math.cos(a),top+.109,z+.221*Math.sin(a),.049,.041,.05)
 }
}
function drinks(g,x){
 pole(g,red,x,top+.224,.53,.091,.448)
 for(const y of [.04,.37])pole(g,cream,x,top+y,.53,.094,.028)
 pole(g,0xadaea3,x,top+.468,.53,.073,.078)
 mesh(g,ring,ink,x+.1,top+.252,.53,.052,.114,.06)
 orb(g,0x7fa52c,x+.29,top+.134,.737,.148,.154,.138)
 pole(g,cream,x+.29,top+.266,.737,.091,.027)
 rod(g,red,[x+.29,top+.27,.737],[x+.25,top+.426,.737],.009)
}
function snacks(g,x){
 rod(g,teak,[x,2.53,.78],[x,2.09,.78],.012)
 pole(g,0x61762b,x,1.96,.78,.036,.35)
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const banana=mesh(g,fruit,j===1?0xffcc22:0xf6b820,x+(j-1)*.076,2.09-i*.098,.79+.05*(j%2))
  banana.rotation.z=3.58+.17*(j-1);banana.rotation.y=(j-1)*.38
 }
 for(let s=0;s<2;s++)for(let j=0;j<4;j++){
  const X=x+.48+s*.16,y=2.36-j*.176
  box(g,[green,red,0x1f7785,0xf1aa29][(j+s)%4],X,y,.79,.14,.164,.039)
  pole(g,cream,X,y,.814,.041,.012).rotation.x=PI/2
  box(g,cream,X,y+.069,.812,.135,.013,.006)
 }
}
function goods(g,style){
 display(g,style===2?1.565:-1.565)
 const sign=style===2?-1:1
 jar(g,-.86*sign,red,.425);jar(g,-.59*sign,0xe7ae28,.33);tea(g,-.294*sign)
 rice(g,.56*sign);drinks(g,1.53*sign)
 snacks(g,style===2?-.99:-.305)
 pole(g,cream,1.067*sign,top+.021,.71,.179,.042)
 for(let i=0;i<4;i++)orb(g,style===1?0xf6a52b:0xb5c657,1.067*sign+.078*Math.cos(i*PI/2),top+.102,.71+.078*Math.sin(i*PI/2),.077,.069,.074)
 for(const side of [-1,1]){
  const x=side*1.155
  plank(g,1,x,1.914,-.455,1.67,.068,.31)
  for(let i=-2;i<=2;i++){
   const X=x+i*.293
   if(i%2){
    for(let j=0;j<4;j++)pole(g,j===2?0x426287:cream,X,1.97+j*.032,-.46,.117,.03)
   }else{
    pole(g,[red,0x237459,0xf6af25][(i+2)/2],X,2.07,-.46,.073,.239)
    pole(g,cream,X,2.215,-.46,.04,.062)
   }
  }
 }
}

// Lot coordinates are shared by the map, World and the street-level preview.
export const lotAngle=-Math.atan2(48,67.8)
export function warungView(front=false){
 const u=-13.13,v=22.47-(front?1.91:4.76),c=Math.cos(lotAngle),s=Math.sin(lotAngle)
 return {x:202.9+u*c+v*s,z:-249.6-u*s+v*c,yaw:lotAngle+PI}
}

export function market(lot,label,hip){
 const details=group(scene,...lot.position,lotAngle)
 const near=group(scene)
 const sets=[0,1,2].map(i=>{const g=new T.Group();goods(g,i);return g})
 function stall(x,z,i,left){
  const a=left?PI:0,g=group(lot,x,0,z,a)
  box(g,0x978878,0,.062,0,5.09,.16,4.05)
  if(!left&&i===10){
   box(g,0x99bbaf,0,1.39,-.52,5.06,2.77,3.02)
   for(const side of [-1,1]){
    plank(g,2,side*1.09,1.27,1.005,1.23,2.32,.086)
    pole(g,cream,side*1.09+.43,1.13,1.089,.043,.1).rotation.x=PI/2
   }
   hip(g,0,2.85,0,5.1,4.35,.83,.65)
   label(g,['WC UMUM'],0,2.535,1.24,2.37,.43,'#21514c','#fff1ce')
   return
  }
  // Solid rear, serving counter and posts. Stock is a separate near-only batch.
  box(g,teak,0,1.43,-1.36,5.07,2.76,1.27)
  for(const side of [-1,1]){
   for(let j=0;j<2;j++)plank(g,0,side*1.235,1.04+j*1.19,-.707,2.45,1.19,.065)
   plank(g,4,side*1.235,.604,-.665,2.44,1.08,.066)
   plank(g,2,side*2.445,1.431,.06,.151,2.81,1.57)
   plank(g,2,side*2.389,1.42,1.485,.157,2.78,.171)
   plank(g,2,side*2.393,1.42,-.61,.163,2.78,.15)
   const tile=(side===1)===(i%2===0)?5:4
   plank(g,tile,side*1.12,.57,.591,2.21,.855,.817)
   plank(g,1,side*1.126,top-.056,.592,2.25,.112,.944)
   plank(g,7,side*1.114,.946,1.01,2.22,.095,.041)
   plank(g,2,side*1.114,.184,1.01,2.22,.092,.047)
   for(const u of [-.91,0,.91])orb(g,ink,side*1.114+u,.945,1.04,.015,.015,.015)
   for(const j of [-1,1])plank(g,3,side*1.273,3.01,j*.999-.32,2.546,.114,2.159).rotation.x=j*.342
  }
  plank(g,2,0,1.442,1.025,.136,2.89,.148)
  plank(g,2,0,2.702,.04,5.06,.082,2.93)
  plank(g,2,0,1.14,-.604,4.92,.108,.096)
  plank(g,2,0,2.593,-.603,4.94,.121,.13)
  plank(g,2,0,3.414,-.32,5.09,.125,.196)
  // A collider behind the planks also blocks the player's camera.
  box(g,teak,0,.43,.55,4.40,1.197,.672)
  canopy(g)
  if(!i||i===6)label(g,[left?'WARUNG MAKAN':i===6?'KOPI  ·  TEH':'OLEH-OLEH'],0,3.179,1.226,2.86,.465,left?'#86371f':'#155348','#fff1ce')
  const small=group(details,x,0,z,a)
  small.add(sets[(i+Number(left))%3].clone())
  for(const side of [-1,1]){
   const X=side*1.36
   plank(g,1,X,.481,1.984,1.47,.102,.418)
   for(const j of [-1,1])plank(g,2,X+j*.571,.264,1.984,.094,.438,.34)
  }
 }
 for(let i=0;i<12;i++)stall(-10.7-5.1*i,-3.35,i,false)
 for(let i=0;i<6;i++)stall(-13.13-5.1*i,22.47,i,true)
 batch(details,near,110)
 scene.remove(details)
 animate.push((t,camera)=>{near.visible=lot.position.distanceToSquared(camera.position)<115**2})
}
