import {resident} from './npc-memory.js'
import {T,land,group,scene,box,pole,texture,mesh,animate} from './kit.js'
import {bay} from './parking.js'

// OSM 1411615081, local origin at the middle of the glazed frontage.
const yaw=Math.atan2(-11.1,6.6)
// Positive local Z must point out to the road (west and slightly south).
const c=Math.cos(yaw),s=Math.sin(yaw),X=1017.5,Z=-1091.55,Y=-177.12
function local(x,z){return [(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c]}
export const shopSite={title:'SM Mart',id:'mart',symbol:'Kampung',x:X+13.3*s,z:Z+13.3*c,yaw}
export function martGrade(x,z,y){
 if(Math.abs(x-X)>30||Math.abs(z-Z)>29)return y
 const [a,b]=local(x,z)
 const edge=Math.max(Math.abs(a)-6.4,-19.9-b,b-3.9)
 return y+(Y-.06-y)*(1-T.MathUtils.smoothstep(edge,0,4))
}
export function martHold(x,z){
 if(Math.abs(x-X)>30||Math.abs(z-Z)>29)return 0
 const [a,b]=local(x,z)
 return 1-T.MathUtils.smoothstep(Math.max(Math.abs(a)-6.4,-19.9-b,b-3.9),0,4)
}
export function martTile(x,z){
 if(Math.abs(x-X)>25||Math.abs(z-Z)>22)return false
 const [a,b]=local(x,z)
 return Math.abs(a)<6.17&&b>=-17.58&&b<=.42
}
export function atMart({x,z}){
 if(Math.abs(x-X)>25||Math.abs(z-Z)>22)return false
 const [a,b]=local(x,z)
 return Math.abs(a)<.89&&b>=-.16&&b<1.05||a>2.05&&a<4.34&&b>=-2.06&&b< -1.12
}
export function martHit(x,z){
 if(Math.abs(x-X)>26||Math.abs(z-Z)>23)return false
 const [a,b]=local(x,z)
 if(Math.abs(a)>6.7||b>4.8||b< -20.5)return false
 if(b>0.4)return (a>3.4&&a<5.76&&b<4.05)||Math.abs(b-4.15)<.36&&Math.abs(Math.abs(a)-5.86)<.36
 if(Math.abs(a)>5.93||b< -17.55||b>-.38&&Math.abs(a)>.98)return true
 if(Math.abs(a-3.2)<1.81&&Math.abs(b+2.8)<.73)return true
 if(Math.abs(a-3.7)<.68&&Math.abs(b+3.8)<.72)return true
 if(b< -5&&b> -14.6&&[-4.65,-1.6,1.6,4.65].some(n=>Math.abs(a-n)<.84))return true
 return b< -16.45
}
const red=0xc72022,gold=0xffb729,white=0xfff7e6,ink=0x23333d
function sign(g,x,y,z,w,h,paint){
 const map=texture(1024,256,paint)
 const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 const m=mesh(g,new T.PlaneGeometry(w,h),mat,x,y,z);m.castShadow=false
 return m
}
function brand(ctx,w,h){
 ctx.fillStyle='#fffef6';ctx.fillRect(0,0,w,h)
 ctx.fillStyle='#ffc22e';ctx.fillRect(0,226,w,30)
 ctx.fillStyle='#c81725';ctx.fillRect(0,209,w,17)
 ctx.font='italic 900 208px Arial';ctx.fillText('SM',88,184)
 ctx.fillStyle='#163e78';ctx.fillText('mart',420,184)
}
export function createMart(pilgrim,scooter,world){
 const g=group(land,X,Y,Z,yaw)
 box(g,0xe2dfcf,0,-.82,-9.34,12.9,1.65,20.72)
 box(g,white,0,2.09,-18.55,12.9,4.2,2.5)
 box(g,white,0,4.05,-9.7,12.94,.2,20.3)
 const glass=new T.MeshPhongMaterial({color:0x7fa4ac,transparent:true,opacity:.32,depthWrite:false})
 for(const k of [-1,1]){
  box(g,white,6.28*k,2,-9.85,.33,4.05,19.8)
  box(g,0x8e2223,k*5.98,2,0,.54,4,.6)
  box(g,glass,k*3.5,1.55,0,4.46,3.07,.045)
  for(const i of [1.29,2.75,4.25,5.72])box(g,ink,k*i,1.55,.04,.08,3.13,.085)
  for(const h of [.15,1.05,2.51,3.06])box(g,h===1.05?red:ink,k*3.5,h,.065,4.49,.089,.064)
  box(g,red,k*5.86,1.56,4.15,.17,3.15,.17)
  box(g,white,k*5.86,3.08,2,.125,.17,4.65)
  // Two small banners, both left of the door (notes 16 and 17).
  sign(g,k===1?-1.95:-4.55,2.68,4.27,2.4,.56,(ctx,w,h)=>{
   ctx.fillStyle=k===1?'#b31524':'#165b53';ctx.fillRect(0,0,w,h)
   ctx.fillStyle='#fff8d9';ctx.textAlign='center';ctx.font='bold 130px Arial'
   ctx.fillText(k===1?'HARGA HEMAT':'BEKAL JALAN',512,175,920)
  })
 }
 box(g,0xdadbd7,0,3.19,2,12.8,.095,4.65)
 for(let i=-5;i<=5;i++)box(g,white,i,3.09,2,.052,.114,4.62)
 for(const [color,y,h] of [[red,4.84,.48],[gold,4.42,.36],[red,3.77,.95],[red,3.28,.13]])box(g,color,0,y,.085,12.99,h,.47)
 sign(g,0,4.05,.52,4.4,1,brand)
 // Waste bin and folding vendor cart beside the forecourt.
 box(g,0xe6a61e,5.03,.42,1.03,.5,.83,.48)
 box(g,0xffca23,5.03,.86,1.03,.55,.09,.5)
 box(g,ink,5.03,.65,1.279,.33,.13,.025)
 const stall=group(g,4.53,-.047,3.14,-.48)
 box(stall,0x386766,0,.63,0,1.47,.81,.63)
 box(stall,white,0,1.04,0,1.62,.07,.72)
 for(const k of [-1,1]){
  pole(stall,ink,k*.57,.223,.29,.233,.086).rotation.x=Math.PI/2
  pole(stall,0xaaa39a,k*.57,.223,.344,.143,.025).rotation.x=Math.PI/2
  pole(stall,ink,k*.68,1.51,0,.032,.96)
 }
 for(let i=0;i<7;i++)pole(stall,[red,gold,white][i%3],-.52+i*.17,1.2,.08,.061,.26)
 box(stall,red,0,2,0,1.84,.12,1.11)
 pole(g,ink,-5.86,3.13,6.22,.098,7.1)
 const blade=group(g,-5.86,5.56,6.22,Math.PI/2)
 box(blade,red,0,0,0,2.47,1.65,.23)
 box(blade,gold,0,-.53,0,2.47,.24,.25)
 for(const k of [-1,1])sign(blade,0,.16,k*.135,2.32,.73,brand).rotation.y=k<0?Math.PI:0
 if(world)for(let i=0;i<3;i++)bay(group(g,-5.06+i*1.24,0,2.38,.37),['cub','lx','vario'][i],i===0)
 else for(let i=0;i<3;i++)scooter(g,-5.06+i*1.24,0,2.38,.37,0xa73521)
 const tiles=texture(128,128,(ctx,w,h)=>{
  ctx.fillStyle='#eae7da';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#aaa596';ctx.lineWidth=3;ctx.strokeRect(0,0,w,h)
 })
 tiles.repeat.set(24,36)
 box(g,new T.MeshLambertMaterial({map:tiles}),0,.012,-8.58,12.34,.03,18)
 for(let i=0;i<5;i++)box(g,new T.MeshBasicMaterial({color:0xfffee0}),0,3.9,-1.6-i*3.4,10,.06,.26)
 const colors=[0x147663,0xd83629,0x315f9f,0xef9030,0xf3d66e,0x85bfc0,0xc72d52]
 for(const a of [-4.65,-1.6,1.6,4.65]){
  box(g,ink,a,.87,-9.8,.07,1.7,8.8)
  for(let i=0;i<5;i++){
   box(g,white,a,.17+i*.34,-9.8,.96,.06,8.9)
   box(g,red,a,.13+i*.34,-9.8,.972,.056,8.89)
   for(let j=0;j<23;j++){
    const color=colors[(j+i*3+Math.round(a+5))%7]
    box(g,color,a,.34+i*.34,-5.63-j*.38,.79,.24,.33)
    box(g,0xfff2cf,a,.34+i*.34,-5.63-j*.38,.805,.055,.21)
   }
  }
 }
 for(let i=-3;i<=3;i++){
  box(g,ink,i*1.54,1.23,-17,1.5,2.47,.79)
  for(let j=0;j<5;j++)box(g,colors[(j+i+5)%7],i*1.54,.34+j*.39,-16.56,1.25,.28,.12)
  box(g,glass,i*1.54,1.13,-16.45,1.37,2,.05)
 }
 box(g,red,3.2,.51,-2.8,3.05,1,.81)
 box(g,white,3.2,1.04,-2.8,3.21,.085,.93)
 box(g,ink,2.45,1.27,-2.68,.52,.36,.128)
 sign(g,3.2,.55,-2.38,1.99,.51,brand)
 sign(g,3.28,2.64,-3.65,1.71,.52,(ctx,w,h)=>{
  ctx.fillStyle='#be1e2d';ctx.fillRect(0,0,w,h);ctx.fillStyle='white';ctx.font='bold 160px Arial'
  ctx.textAlign='center';ctx.fillText('KASIR',512,186)
 })
 const cashier=world?resident('mart','Kasir','SM Mart','Melayani transaksi','Laras Wati'):null
 const staff=group(scene,X,Y,Z,yaw)
 if(cashier)cashier.station=staff
 const {actor,pose}=pilgrim(staff,3.65,-3.76,-.3,red,0x24354c,true)
 actor.life=cashier
 animate.push((t,camera)=>{staff.visible=camera.position.distanceToSquared(staff.position)<90**2;if(staff.visible)pose(t*(cashier?.rate||1),0)})
}
