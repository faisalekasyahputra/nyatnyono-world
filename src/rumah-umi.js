import {T,group,box,blob,pole,mesh,rod,texture,batch,PI,sin,cos} from './kit.js'
import {rideBike} from './ride-bike.js'
import {morning} from './bangun.js'
import atlas from './materials/rumah-umi.jpg'

// The interior uses a separate scene, so walking here never changes the
// recorded Toko Umi footprint, traffic or building collision grid.
export function rumahUmi(){
 const scene=new T.Scene(),g=new T.Group(),walls=[]
 const map=new T.TextureLoader().load(atlas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const paint=new T.MeshLambertMaterial({map})
 const glow=new T.MeshBasicMaterial({map})
 const shapes=[]
 function tile(i,x,y,z,w,h,d,a=0){
  if(!shapes[i]){
   const geo=new T.BoxGeometry(),uv=geo.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setXY(k,(i%4+.025+uv.getX(k)*.95)*.25,(3-(i>>2)+.025+uv.getY(k)*.95)*.25)
   shapes[i]=geo
  }
  const part=mesh(g,shapes[i],i===9?glow:paint,x,y,z,w,h,d)
  part.rotation.y=a;return part
 }
 const wood=0x623521,honey=0xa16130,gold=0xe1a348,white=0xffefd5,green=0x296c54
 const block=(x,z,w,d)=>walls.push([x,z,w/2+.22,d/2+.22])
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(64,64,c=>{
  const grad=c.createRadialGradient(32,32,1,32,32,32)
  grad.addColorStop(0,'#2e130bca');grad.addColorStop(.65,'#34180470');grad.addColorStop(1,'#34180400')
  c.fillStyle=grad;c.fillRect(0,0,64,64)
 })})
 const plane=new T.PlaneGeometry()
 function shadow(x,z,w,d){
  mesh(g,plane,shade,x,.018,z,w, d,1).rotation.x=-PI/2
 }
 function plant(x,z,y=0){
  shadow(x,z,1.15,.87)
  pole(g,green,x,y+.217,z,.184,.436);pole(g,gold,x,y+.398,z,.2,.05)
  for(let j=0;j<12;j++){
   const a=2.4*j,l=.28+j%4*.095
   const leaf=blob(g,[0x236849,0x537836,0x83a749][j%3],x+.15*sin(a),y+.44+.66*l,z+.15*cos(a),.085,l,.048)
   leaf.rotation.set(.38+j%4*.16,a,0,'YXZ')
  }
 }
 function frame(i,x,y,z,w,h){
  tile(2,x,y,z,w+.14,h+.14,.062)
  box(g,gold,x,y,z+.036,w+.048,h+.048,.014)
  tile(i,x,y,z+.054,w,h,.025)
 }
 function windowAt(x){
  frame(9,x,1.81,-3.525,1.84,1.7)
  box(g,wood,x,.924,-3.405,2.11,.084,.22)
  rod(g,wood,[x-1.29,2.84,-3.32],[x+1.29,2.84,-3.32],.027)
  for(const s of [-1,1]){
   blob(g,gold,x+1.3*s,2.84,-3.32,.062,.062,.062)
   tile(6,x+1.01*s,1.76,-3.3,.54,2.14,.073)
   for(let j=-1;j<=1;j++)tile(6,x+1.01*s+j*.15,1.76,-3.243,.082,2.14,.06)
   box(g,green,x+1.01*s,1.325,-3.206,.54,.1,.033)
  }
 }
 for(let i=0;i<10;i++)for(let j=0;j<4;j++)tile(0,-8.1+1.8*i,-.052,-2.7+1.8*j,1.801,.1,1.801)
 for(const s of [-1,1]){
  tile(1,9.09*s,1.75,0,.18,3.5,7.3)
  tile(2,8.98*s,.12,0,.06,.24,7.2)
  for(const x of [-6,0,6]){
   tile(1,x,1.75,3.69*s,6,3.5,.18)
   tile(2,x,.119,3.56*s,6,.24,.08)
   tile(2,x,3.34,3.56*s,6,.17,.12)
  }
  const x=3*s
  for(const [z,d] of [[-1.35,4.5],[3.125,.95]]){
   tile(1,x,1.75,z,.16,3.5,d);tile(2,x,.12,z,.23,.24,d);block(x,z,.17,d)
  }
  for(const z of [.92,2.63])tile(2,x,1.28,z,.28,2.56,.16)
  tile(12,x,2.98,1.78,.23,1.03,1.75)
  tile(2,x,2.49,1.78,.27,.16,1.91)
 }
 const lit=new T.MeshBasicMaterial({color:0xffe7ac})
 for(const x of [-6,0,6]){
  tile(15,x,3.56,0,6,.12,7.2)
  for(let j=-2;j<=2;j++)tile(2,x+j*1.5,3.44,0,.105,.15,7.2)
  for(const z of [-2.8,0,2.8])tile(2,x,3.38,z,6,.16,.13)
  pole(g,wood,x,3.07,0,.019,.55)
  pole(g,honey,x,2.831,0,.32,.24,true);pole(g,gold,x,2.724,0,.325,.042)
  blob(g,lit,x,2.69,0,.135,.12,.135)
 }
 // Kamar. Carved headboard, parang quilt, bolster, bedside lamp and family wardrobe.
 windowAt(-4.66)
 frame(10,-7.14,2.16,-3.53,1.84,.97)
 const b=-7.14
 shadow(b,-1.96,3.85,4.4);block(b,-2.02,2.15,2.66)
 tile(2,b,.308,-2.04,2.16,.395,2.72)
 tile(12,b,1,-3.388,2.18,.805,.13)
 tile(12,b,.4,-.655,2.2,.55,.088)
 for(const x of [b-1.04,b+1.04])for(const z of [-3.38,-.665]){
  const h=z<-1?1.48:.71
  tile(2,x,h/2,z,.119,h,.119)
  blob(g,honey,x,h+.073,z,.09,.125,.09)
 }
 box(g,white,b,.608,-2.01,2.066,.256,2.59)
 tile(4,b,.724,-1.59,2.115,.11,1.8)
 tile(4,b,.792,-2.33,2.14,.09,.31)
 for(const s of [-1,1]){
  tile(4,b+1.049*s,.564,-1.59,.05,.378,1.8)
  blob(g,white,b+.492*s,.851,-2.929,.496,.158,.33).rotation.x=.28
  if(s<0)tile(14,b+.49*s,.893,-2.737,.66,.383,.183).rotation.x=-.36
 }
 rod(g,white,[b-.83,.886,-1.2],[b-.83,.886,-2.34],.138)
 tile(5,-5.96,.005,.41,3.65,.012,2.99)
 tile(2,-5.62,.345,-2.977,.657,.688,.68)
 tile(7,-5.62,.38,-2.63,.55,.49,.035)
 pole(g,gold,-5.62,.85,-2.98,.047,.36)
 pole(g,lit,-5.62,1.121,-2.98,.202,.265)
 pole(g,honey,-5.62,.708,-2.98,.165,.04)
 block(-5.62,-2.977,.69,.68);plant(-3.63,-2.69)
 tile(2,-8.59,1.23,.97,.815,2.46,2.27)
 tile(8,-8.16,1.2,.97,2.19,2.28,.069,PI/2)
 block(-8.59,.97,.91,2.36);shadow(-8.57,.97,2.16,3.72)
 tile(12,-8.59,2.46,.97,2.38,.22,.98,PI/2)
 tile(8,-6,1.23,3.557,1.73,2.46,.067,PI)
 // Ruang tamu and tiled pantry.
 windowAt(.95)
 tile(5,0,.005,-.78,4.36,.014,3.65)
 tile(13,-1.66,1.05,-3.516,2.5,2.08,.08)
 tile(3,-1.66,.478,-3.09,2.44,.928,.74)
 tile(13,-1.66,.99,-3.09,2.5,.108,.82)
 for(let k=0;k<3;k++){
  const x=-2.44+.77*k
  tile(7,x,.52,-2.699,.68,.741,.052)
  blob(g,gold,x+.23,.72,-2.651,.044,.044,.044)
  pole(g,[white,green,honey][k],x,1.228,-3.1,.157,.36)
  pole(g,wood,x,1.44,-3.1,.178,.079)
 }
 block(-1.66,-3.09,2.53,.88)
 function sofa(x,z,a){
  const seat=group(g,x,0,z,a)
  shadow(x,z,2.25,3.6);block(x,z,1,2.56)
  box(seat,wood,0,.28,0,2.65,.24,.95)
  box(seat,honey,0,.66,-.39,2.61,1,.17)
  for(let i=-1;i<=1;i++){
   tile(14,x,.49,z+i*.74,.78,.218,.71)
   tile(14,x-.246*sin(a),.875,z+i*.74,.702,.557,.18,a).rotation.order='YXZ'
  }
  for(const s of [-1,1]){
   box(seat,honey,s*1.232,.415,0,.145,.83,.92)
   box(seat,wood,s*1.232,.827,0,.194,.073,1.006)
  }
 }
 sofa(-2.27,-.63,PI/2);sofa(2.27,-.63,-PI/2)
 tile(2,0,.458,-.67,1.37,.105,1.831)
 for(const x of [-.56,.56])for(const z of [-1.435,.11])pole(g,wood,x,.23,z,.059,.46)
 block(0,-.67,1.37,1.83);shadow(0,-.67,2.49,3.16)
 tile(6,0,.519,-.67,.583,.014,1.839)
 blob(g,green,.07,.705,-.94,.188,.204,.188)
 pole(g,gold,.07,.909,-.94,.12,.03)
 rod(g,green,[-.056,.679,-.94],[-.24,.853,-.94],.052)
 for(let i=0;i<3;i++){
  pole(g,white,-.39+i*.39,.536,-.14,.119,.02)
  pole(g,green,-.39+i*.39,.609,-.14,.078,.128)
 }
 plant(2.44,-2.8)
 tile(2,-1.915,1.85,3.52,1.64,1.22,.058)
 box(g,gold,-1.915,1.85,3.48,1.56,1.14,.034)
 tile(10,-1.915,1.85,3.45,1.51,1.09,.039,PI)
 tile(8,0,1.211,3.396,1.62,2.43,.065,PI)
 // Garage shares its back room with the shop.
 for(const x of [4.2,6,7.8]){
  tile(2,x,1.42,-3.26,1.8,2.84,.62)
  tile(11,x,1.42,-2.935,1.714,2.695,.04)
  block(x,-3.26,1.8,.76)
 }
 for(const s of [-1,1]){
  tile(3,6+s*1.36,1.36,3.523,2.69,2.72,.12)
  tile(2,6+s*1.36,2.77,3.502,2.73,.143,.178)
 }
 tile(3,7.99,.516,-1.39,1.58,1.032,2.23)
 tile(2,7.99,1.078,-1.39,1.72,.106,2.31)
 block(7.99,-1.39,1.72,2.31)
 for(let i=0;i<5;i++){
  pole(g,white,7.5,1.304,-2.16+.394*i,.136,.349)
  pole(g,i%2?green:0xb64226,7.5,1.492,-2.16+.394*i,.139,.061)
 }
 shadow(5.45,-.678,2.39,3.29);block(5.45,-.678,1.29,1.96)
 rideBike('beat').then(({model})=>{
  model.position.set(5.45,.012,-.678);model.rotation.y=-.68;scene.add(model)
 })
 batch(g,scene)
 const wake=morning(scene,b,paint,shade)
 const sky=new T.HemisphereLight(0xffe4c4,0xffe5ce,1.53)
 const beam=new T.DirectionalLight(0xffdead,1.08)
 beam.position.set(4,5,-3);scene.add(sky,beam)
 for(const x of [-5.58,0,6])scene.add(groupLight(x,x<0?1.34:2.5,x<0?-2.68:0))
 function groupLight(x,y,z){
  const light=new T.PointLight(0xffbd68,4,5,1.65)
  light.position.set(x,y,z);return light
 }
 const pos={x:-4.14,z:2.18,yaw:.52,pitch:.178}
 function clear(x,z){
  return Math.abs(x)<8.73&&Math.abs(z)<3.31&&!walls.some(([u,v,w,d])=>Math.abs(x-u)<w&&Math.abs(z-v)<d)
 }
 function step(dt,camera,u,v,light,shot,color){
  const f=shot==null?dt*2.68/Math.max(1,Math.hypot(u,v)):0
  const x=pos.x+f*(cos(pos.yaw)*u+sin(pos.yaw)*v),z=pos.z+f*(cos(pos.yaw)*v-sin(pos.yaw)*u)
  if(clear(x,pos.z))pos.x=x
  if(clear(pos.x,z))pos.z=z
  sky.intensity=1.07+light*.68;beam.intensity=.28+light*1.08
  glow.color.setScalar(.07+.93*light)
  if(wake(shot,camera,color))return
  const fov=camera.aspect<1?86:66
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  camera.position.set(pos.x,1.60,pos.z)
  camera.rotation.set(-pos.pitch,pos.yaw,0,'YXZ')
 }
 return {scene,pos,step,clear}
}
