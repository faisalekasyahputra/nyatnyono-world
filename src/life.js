import {villager} from './villager.js'
import {T,scene,land,group,animate,mesh,box,blob,stone,pole,rod,Patch,sin,cos,PI,tau,rand,pick,abs,h,road,bark,dark,cream,trim,green} from './kit.js'
const red=0xe33427,white=0xfffaee
const shade=new T.MeshBasicMaterial({color:0x251a19,transparent:true,opacity:.25,depthWrite:false})
function shadow(g,w,d){
 const m=mesh(g,new T.CircleGeometry(1,16),shade,0,.006,0,w,d,1)
 m.rotation.x=-PI*.5;m.castShadow=false
}
let onMap
function follow(g,z0,speed,lane,step){
 if(onMap)return onMap(g,z0,speed,lane,step)
 animate.push(t=>{
 const z=((z0+speed*t+60)%120+120)%120-60
 const slope=.77*cos(z*.11-1.2)
 g.position.set(road(z)+lane,h(z)+.097,z)
 g.rotation.y=Math.atan(slope)+(speed<0?PI:0)
 if(step)step(t,slope)
 })
}
function walker(i,z){
 const c=pick([0xe95829,0x315483,0xffb535,0xfff7dc,0x1c9887,0xf3858e])
 const {actor:g,pose}=villager(scene,0,0,0,c,0x324258,i%3===1,i%8)
 shadow(g,.28,.33)
 const dir=i%2?1:-1
 follow(g,z,dir*1.24,dir*1.814,t=>pose(t*8.55+i,1,t))
}
function van(z,dir,col){
 const g=group(scene)
 shadow(g,1,1.99)
 box(g,col,0,.64,0,1.53,.78,3.23)
 box(g,col,0,1.312,-.21,1.5,.71,2.79)
 box(g,cream,0,1.74,-.21,1.55,.16,2.83)
 for(const s of [-1,1]){
 box(g,0x294859,0,1.347,-.21+s*1.4,1.32,.54,.04)
 box(g,cream,0,.436,s*1.637,1.55,.17,.1)
 for(let j=-1;j<=1;j++)box(g,0x305162,s*.755,1.337,j*.884-.21,.03,.53,.759)
 for(const k of [-1,1]){
 box(g,k>0?0xffe698:red,s*.529,.74,1.629*k,.334,.194,.07)
 const m=pole(g,0x302d29,s*.737,.33,k*1.06,.335,.22);m.rotation.z=PI/2
 pole(g,0xc5b79e,s*.859,.33,k*1.06,.177,.03).rotation.z=PI/2
 }
 }
 follow(g,z,dir*4.8,dir*.855)
}
function flag(x,z,H){
 const y=h(z)
 pole(land,cream,x,y+H*.5,z,.046,H)
 stone(land,trim,x,y+H,z,.093,.093,.093)
 const geo=new T.PlaneGeometry(1.82,1.16,12,2)
 geo.translate(.91,-.67,0)
 geo.clearGroups();geo.addGroup(0,72,0);geo.addGroup(72,72,1)
 const m=new T.Mesh(geo,[red,white].map(color=>new T.MeshLambertMaterial({color,side:T.DoubleSide})))
 m.position.set(x,y+H,z);scene.add(m)
 const p=geo.attributes.position
 animate.push(t=>{for(let i=0;i<p.count;i++){
 const u=p.getX(i);p.setZ(i,.13*u*sin(5*u-4*t+x))
 }p.needsUpdate=true;geo.computeVertexNormals()})
}
function flock(){
 for(let i=0;i<15;i++){
 const g=group(scene),left=group(g),right=group(g)
 for(const s of [-1,1]){
 const wing=new Patch()
 wing.tri([0,0,.15],[s*.33,.13,0],[0,0,-.21],0x233f48)
 wing.tri([s*.33,.13,0],[s*.83,.02,-.17],[0,0,-.21],0x233f48)
 wing.build(s<0?left:right,undefined,false)
 }
 const j=i%7
 animate.push(t=>{
 const a=t*.092+j*.056+Math.floor(i/7)*2.2
 g.position.set(38*sin(a),21+3.5*cos(2*a)+j*.34+sin(t*.82+i)*.43,-20+18*cos(a)+abs(j-3)*1.85)
 g.rotation.y=Math.atan2(38*cos(a),-18*sin(a))
 left.rotation.z=-.14-.61*sin(t*5.4+i)*(.5+.5*cos(a*8));right.rotation.z=-left.rotation.z
 })
 }
}
export function streetLife(followRoute){
 onMap=followRoute
 for(let j=0;j<16;j++)walker(j,j)
 for(let j=0;j<10;j++)van(j,j%2?1:-1,pick([0xffbb24,0x18a09a,0xec4723,0x539ec9]))
 onMap=null
}
export function life(){
 for(let i=0;i<12;i++)walker(i,i*9.53-49)
 van(23,-1,0xf2a134);van(-7,1,0x159f98)
 for(let z of [-24,-10,2,10,22,33])flag(road(z)-2.81,z,4.1)
 flag(14,3,6.1);flag(-3.22,4.8,5)
 flock()
}
