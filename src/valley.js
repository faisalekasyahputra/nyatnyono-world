import {T,ao,groundMap,V,C,scene,group,land,animate,mesh,blob,stone,rod,Patch,sin,cos,tau,rand,pick,min,max,abs,h,road,river,earth,bark} from './kit.js'
export const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{low:{value:C(0xfff1cb)},high:{value:C(0x53bbef)}},
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;uniform vec3 low,high;
 void main(){vec3 v=normalize(dir);float t=smoothstep(-.055,.265,v.y);
 gl_FragColor=vec4(mix(low,high,pow(t,.48)),1.);
 #include <colorspace_fragment>
 }`})
const clouds=[],mountains=[]
export function atmosphere(){
 const dome=mesh(scene,new T.SphereGeometry(550,40,20),sky);dome.castShadow=dome.receiveShadow=false;dome.renderOrder=-5
 animate.push((t,cam)=>dome.position.copy(cam.position))
 // Panoramic ridges with a broad, asymmetric summit to the west of the village.
 for(let k=0;k<3;k++){
 const s=new Patch(),radius=285-k*78
 const lines=[]
 for(let i=0;i<=400;i++){
 const a=i*tau/400
 const peak=Math.exp(-11*(1-cos(a+.23)))
 const outline=[.02+.027*cos(a*4)+.132*peak,-.008+.034*sin(7*a)+.024*cos(a*3),-.041+.034*cos(5*a+2)][k]
 const top=outline+.012*sin(19*a)+.006*sin(50*a)+.003*sin(112*a)
 lines.push(Array.from({length:10},(_,j)=>{
 const u=j/9,r=radius*(1-u*.33+.021*sin(35*a+2*u)+.012*sin(83*a-7*u)+.016*cos(16*a))
 return [r*sin(a),20+radius*top*(1-u)-u*36,-r*cos(a)]
 }))
 if(i)for(let j=0;j<9;j++){
 const a=lines[i-1],b=lines[i],tint=C([0x72b0c4,0x569797,0x468466][k]).lerp(C(0xc9e6d5),.073*j)
 tint.multiplyScalar(1+.06*cos(i*.52)+.065*sin(i*.19)+rand(-.025,.04))
 s.quad(a[j],a[j+1],b[j+1],b[j],tint)
 }
 }
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
 mountains.push(mat);s.build(scene,mat,false)
 }
 const puffGeo=new T.SphereGeometry(1,12,8)
 const shades=[]
 for(let i=0;i<puffGeo.attributes.position.count;i++)shades.push(...C(0xd4e8eb).lerp(C(0xfffdf1),min(1,.72+puffGeo.attributes.position.getY(i)*.72)))
 puffGeo.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 const cloudMat=new T.MeshBasicMaterial({vertexColors:true,fog:false})
 for(let i=0;i<29;i++){
 const a=i*2.4,g=group(scene,155*sin(a),rand(33,70),-155*cos(a),-a),w=rand(7,21)
 for(let j=-4;j<=4;j++){
 const b=w*rand( .18,.4)*(1-abs(j)*.12)
 const m=mesh(g,puffGeo,cloudMat,j*w*.19,b*.4,rand(-3,3),b*1.55,b,b);m.castShadow=false
 }
 clouds.push(g);const start=g.position.x
 animate.push(t=>g.position.x=start+sin(t*.016+i)*11)
 }
 mountains.push(cloudMat)
}
export function skyColor(low,high,tone){
 sky.uniforms.low.value.copy(low);sky.uniforms.high.value.copy(high)
 mountains.forEach(m=>m.color.copy(tone))
}
const flow=new Patch(), ground=new Patch(),grass=new Patch(),palms=new Patch()
export const waterMat=new T.MeshLambertMaterial({color:0x43caca,side:T.DoubleSide})
export function terrain(){
 for(let x=-130;x<130;x++){
 function strip(u){
 const z=river(u),r=3+.35*sin(u*.52)
 const line=[-142,-45,Math.min(21,z-r-1),z-r,z-r+.65,z+r-.65,z+r,z+r+1,145].sort((a,b)=>a-b)
 return line.map((v,i)=>[u,(i===4||i===5)?-1.55:h(v),v])
 }
 const a=strip(x),b=strip(x+1)
 for(let i=0;i<8;i++){
 const color=i===3||i===5?0x917349:i===2||i===6?0x8cb344:earth
 ground.quad(a[i],a[i+1],b[i+1],b[i],color)
 }
 flow.quad([x,-.55,river(x)-3.6],[x,-.55,river(x)+3.6],[x+1,-.55,river(x+1)+3.6],[x+1,-.55,river(x+1)-3.6],0xffffff)
 if(abs(x)<65&&abs(x-3)>2.9)for(const side of [-1,1]){
 const z=river(x)+side*rand(2,3)
 const b=rand(.26,.84)
 stone(land,pick([0x777961,0x99937c,0x526258]),x,-.35,z,b,.8*b,b*.74).rotation.y=x
 if(rand()<.53)bush(x,z+side,rand(.55,1.05))
 }
 }
 ground.uv=[];for(let j=0;j<ground.p.length;j+=3)ground.uv.push(.5+ground.p[j]/192,.5-ground.p[j+2]/192);ground.build(land,new T.MeshLambertMaterial({vertexColors:true,map:groundMap,side:T.DoubleSide}),false);flow.build(land,waterMat,false)
 const glints=new Patch()
 for(let i=0;i<400;i++){
 const x=rand(-55,55),z=river(x)+rand(-2.45,2.45)
 glints.tri([x,-.525,z],[x+rand(.15,1.4),-.525,z],[x+.17,-.525,z+.08],pick([0x91e7d7,0x73d6cf,0xfff7cd]))
 }
 const g=glints.build(scene,undefined,false)
 animate.push(t=>{g.position.x=sin(t*.7)*.78;g.position.y=.008*cos(t*2)})
}
const leaves=[0x41813c,0x347847,0x619635,0x82ac37,0x437934,0x6b9e43,0x3d8448]
export function bush(x,z,r=1,y=h(z)){
 ao(x,z,r*2.1,r*1.38);const color=pick(leaves)
 for(let j=-1;j<=1;j++)stone(land,j===0?color:pick(leaves),x+r*j*.64,y+r*.33,z+rand(-.25,.25),r*.81,r*rand(.55,1.05),r*.73)
}
export function tree(x,z,size=6,y=h(z),far=false){
 const g=group(land,x,y,z,rand(0,tau)),s=size/7
 g.scale.setScalar(s)
 const col=pick(leaves)
 if(far){
 const tint=C(col).lerp(C(0x185945),.61)
 stone(g,tint,0,1.4,0,4.6,4.7,4.2)
 stone(g,tint,1.4,3.9,.1,2.66,2.9,2.43)
 return
 }
 ao(x,z,size*.66,size*.56,.79);ao(x,z,1,1,.85)
 rod(g,bark,[0,-.35,0],[.3,5,0],.25)
 for(let i=0;i<5;i++){
 const a=i*2.4,r=i===0?0:rand(1,1.85),u=r*sin(a),v=r*cos(a),k=i?rand(3.6,5.5):5.9
 rod(g,bark,[0,2.35,0],[u,k,v],.14)
 const tone=C(col).multiplyScalar(i?rand(.79,1.25):1.28)
 blob(g,tone,u,k,v,rand(1.4,2.1),rand(1.6,2.28),1.72)
 for(let j=0;j<2;j++)stone(g,tone,u*1.45+rand(-.5,.5),k+rand(-.9,1),v*1.38,1.11,1.22,1.3)
 }
}
export function palm(x,z,H=8,y=h(z)){
 ao(x,z,1.8,1.62,.82);const dx=rand(-1.2,1.2),s=H/8
 for(let j=0;j<8;j++)rod(land,j%2?0x886745:0x735239,[x+dx*(j/8)**2,y+j*s-.07,z],[x+dx*((j+1)/8)**2,y+(j+1)*s,z],(.22-j*.011)*s)
 const top=[x+dx,y+H,z]
 for(let i=0;i<13;i++){
 const a=2.4*i+x,l=rand(2.2,3.75)*s,droop=i/12
 const col=pick(droop>.7?[0x21713c,0x357431]:[0x549732,0x7eac29,0x428832])
 function pt(t,w=0){return [top[0]+l*t*sin(a)+w*cos(a),top[1]+l*(t*(1.68-droop*1.65)-t*t*1.04)-abs(w)*.54,top[2]+l*t*cos(a)-w*sin(a)]}
 for(let j=0;j<8;j++){
 const t=j/8,n=(j+1)/8,wide=t=>l*.145*(.16+sin(t*3.05))*(1-t*.3)
 for(const side of [-1,1])palms.quad(pt(t),pt(t+.055,wide(t)*side),pt(n+.043,wide(n)*side),pt(n),side>0?col:C(col).multiplyScalar(.81))
 }
 }
 for(let j=-1;j<2;j++)stone(land,0x8e7330,top[0]+j*.17,top[1]-.25,z+.14,.17,.25,.17)
}
export function terraces(){
 const patches=new Patch()
 // Each field follows a contour. Bunds and risers join adjacent plots.
 function plot(x,z,length,breadth,rows,step,side){
 const line=(i,j,dy=0,offset=0)=>{
 const f=j/40,u=x+side*(i*breadth+offset+1.15*sin(f*5+i*.42)+.68*sin(f*9))
 const v=z+length*f
 return [u,h(v)+.125+i*step+dy,v]
 }
 for(let i=0;i<rows;i++){
 const col=pick([0xb7cc3f,0x9ac934,0xcfd540,0x79b937,0x8dc332])
 for(let j=0;j<40;j++){
 const a=line(i,j),b=line(i,j+1),c=line(i+1,j+1,-step),d=line(i+1,j,-step)
 patches.quad(a,b,c,d,col)
 patches.quad(a,b,line(i,j+1,-step-.18),line(i,j,-step-.18),0x688337)
 patches.quad(a,b,line(i,j+1,.08,.36),line(i,j,.08,.36),0xd4b556)
 if(j===0||j===39){
 const k=j===0?0:40
 patches.quad(line(i,k),line(i+1,k,-step),line(i+1,k,-step-i*step-.2),line(i,k,-i*step-.2),0x719039)
 }
 for(let row=1;row<8;row++){
 const f=row/8
 const mid=(p,q,dy=0)=>p.map((v,k)=>v*(1-f)+q[k]*f+(k===1?dy:0))
 patches.quad(mid(a,d),mid(b,c),mid(b,c,.16),mid(a,d,.16),C(col).multiplyScalar(.76))
 for(let n=0;n<3;n++){
 const [u,v,w]=mid(mid(a,d),mid(b,c),0).map((v,k)=>k===2?v+rand(-.4,.4):v)
 grass.tri([u-.12,v,w],[u+.12,v,w],[u+rand(-.18,.18),v+rand(.22,.48),w],pick([0xddeb5b,0x8bae25,0xb9d333]))
 }
 }
 }
 }
 }
 plot(-15,4,14,4.2,8,.52,-1)
 plot(-6,32,28,5,9,.54,-1)
 plot(7,32,32,4,11,.48,1)
 plot(37,-18,26,5,8,.57,1)
 plot(-26,-32,23,5,8,.67,-1)
 patches.build()
}
export function greenery(){
 for(let i=0;i<1650;i++){
 const a=rand(0,tau),r=rand(53,119),x=r*sin(a),z=r*cos(a)
 if(abs(road(z)-x)<5||r<66&&abs(x)>40)continue
 tree(x,z,rand(3.5,6.5),h(z)+max(0,r-58)*(.066+.04*sin(a*13)),true)
 }
 for(let i=0;i<108;i++){
 const x=rand(-56,55),z=rand(-63,-36)
 if(abs(road(z)-x)>4)tree(x,z,rand(4,8))
 }
 for(const [x,z,H] of [[-18,18,7],[-13,9,9],[-19,-8,11],[-27,-5,9],[19,15,9],[20,13,7],[27,-4,11],[13,-15,10],[-10,-16,10],[8,-24,12],[-21,-25,9],[-35,22,8],[17,31,8],[-12,30,9],[36,12,9],[-37,1,10],[-14,31,7]])palm(x,z,H)
 for(const [x,z,H] of [[-18,20,6],[-24,0,7],[-14,-4,6],[-13,-14,7],[17,-8,7],[17,9,5],[20,19,6],[23,19,5],[35,8,6],[34,-4,9],[24,-9,7],[21,-20,9],[-12,-8,4],[-9,18,5],[-15,23,6],[-22,23,7],[15,32,5],[-10,32,6],[-30,-6,8],[-7,30,4]])tree(x,z,H)
 for(let i=0;i<170;i++){
 const x=rand(-48,48),z=rand(-35,35)
 if(abs(road(z)-x)<4||abs(z-river(x))<3)continue
 if(abs(x)>35&&z<0||z<-23||abs(x)>28&&z>21)bush(x,z,rand(1,3))
 }
 for(let i=0;i<3000;i++){
 const z=rand(-32,40),x=road(z)+pick([-1,1])*rand(2.8,4.07)
 if(abs(z-river(x))<3.3||abs(z-6)<1.8)continue
 const y=h(z)
 grass.tri([x-.047,y,z],[x+.047,y,z],[x+rand(-.1,.1),y+rand(.09,.25),z],pick([0x67a332,0xc0d953,0x709436]))
 }
 grass.build(land,undefined,false);palms.build()
}
