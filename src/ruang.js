import {T,mesh,box,group,rod,blob,pole,batch,texture,rand,pick,sin,cos,PI,tau} from './kit.js'
import {wood,board,white,slate,rock,screen,contact,stars,label} from './ziarah.js'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'

const brass=0xd49b4b, teak=0x713718, ebony=0x261512, bone=0xfff9ef
const bulb=new T.MeshBasicMaterial({color:0xfffbe7})
function surface(draw,u=1,v=1,w=512,h=w){
 const map=texture(w,h,draw)
 map.repeat.set(u,v)
 return new T.MeshLambertMaterial({map,side:T.DoubleSide})
}
function grain(c,w,h,n=43000){
 for(let i=0;i<n;i++){
 c.fillStyle=i%2?'#37180017':'#ffffff18'
 c.fillRect(rand(0,w),rand(0,h),1,2)
 }
}
function disk(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function flower(c,x,y,r,ink='#f3c676',shadow='#593015',count=12){
 c.save();c.translate(x,y);c.scale(r/50,r/50)
 for(let i=0;i<count;i++){
 c.rotate(tau/count);c.lineWidth=2.4
 c.strokeStyle=shadow;c.fillStyle=ink;c.beginPath()
 c.moveTo(0,49);c.bezierCurveTo(-13,35,-7,22,0,6);c.bezierCurveTo(7,22,13,35,0,49)
 c.fill();c.stroke();disk(c,0,34,2.4,shadow)
 c.beginPath();c.moveTo(0,36);c.lineTo(0,9);c.stroke()
 disk(c,5,45,1.6,ink)
 }
 disk(c,0,0,12,shadow);disk(c,0,0,8,ink);disk(c,0,0,4,shadow);c.restore()
}
function arabesque(base,ink,shade,x=1,y=1){
 return surface((c,w,h)=>{
 c.fillStyle=base;c.fillRect(0,0,w,h)
 for(const j of [6,17,28]){
 c.strokeStyle=j===17?ink:shade;c.lineWidth=j===17?4:9;c.strokeRect(j,j,w-j*2,h-j*2)
 }
 for(let i=0;i<8;i++){
 c.save();c.translate(256,256);c.rotate(i*PI/4)
 c.strokeStyle=ink;c.lineWidth=5;c.beginPath();c.moveTo(0,202);c.bezierCurveTo(94,172,64,119,33,129);c.bezierCurveTo(6,138,26,166,43,148);c.stroke()
 flower(c,0,201,23,ink,shade,8);c.restore()
 }
 for(const a of [81,431])for(const b of [81,431])flower(c,a,b,52,ink,shade,9)
 flower(c,256,256,157,ink,shade,16);flower(c,256,256,59,ink,shade,10);grain(c,w,h)
 },x,y)
}
function tiles(color,u,v){
 return surface((c,w,h)=>{
 c.fillStyle=color;c.fillRect(0,0,w,h)
 for(let j=0;j<180;j++){
 const x=rand(0,w),y=rand(0,h),r=rand(8,92)
 const a=c.createRadialGradient(x,y,0,x,y,r)
 a.addColorStop(0,j%2?'#8f694115':'#fffde92a');a.addColorStop(1,'#fff0')
 c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
 c.strokeStyle='#6254467a';c.lineWidth=2;c.strokeRect(i*128,j*128,128,128)
 c.strokeStyle='#ffffffa1';c.lineWidth=1;c.strokeRect(i*128+2,j*128+2,125,125)
 }
 grain(c,w,h,16000)
 },u,v)
}
function flat(g,mat,x,z,w,d,y=.008){
 const m=screen(g,mat,x,y,z,w,d);m.rotation.x=-PI/2;m.castShadow=false;return m
}
function perimeter(g,w,d,fn){
 for(let i=0;i<4;i++){
 const angle=i*PI/2,L=i%2?d:w,R=(i%2?w:d)/2
 fn(group(g,-R*sin(angle),0,-R*cos(angle),angle),L,i)
 }
}
function lighting(scene,x,y,z,power,color=0xffecd2){
 const bulbLight=new T.PointLight(color,power,0,2)
 bulbLight.position.set(x,y,z);scene.add(bulbLight)
}
function lamp(g,x,y,z){
 pole(g,0x93816a,x,y,z,.155,.035);pole(g,bulb,x,y-.022,z,.133,.025)
}
function books(g,x,y,z,n,stack=false){
 const shelf=group(g,x,y,z)
 if(!stack)box(shelf,wood,0,0,0,n*.05+.13,.054,.286)
 for(let j=0;j<n;j++){
 const a=group(shelf,stack?rand(-.018,.018):(j-(n-1)/2)*.05,stack?.024+j*.047:rand(.14,.18),0,stack?rand(-.21,.21):0)
 if(stack)a.rotation.z=PI/2
 const color=pick([0x1e6d50,0x584333,0x824037,0x304353,0x457e70,0x44893d])
 box(a,color,0,0,0,.046,.25,.179);box(a,0xffefc1,0,0,-.013,.037,.243,.173)
 for(let k of [-1,1])box(a,brass,0,k*.092,.09,.045,.012,.003)
 box(a,brass,0,0,.091,.028,.067,.004)
 }
}
function prayerRug(red=false){
 return surface((c,w,h)=>{
 const cream='#eee0b0',shade=red?'#671712':'#063b2b'
 c.fillStyle=red?'#a42718':'#08734f';c.fillRect(0,0,w,h)
 for(let i=0;i<6000;i++){
 c.fillStyle=i%2?'#09281c09':'#fffeee08';c.fillRect(rand(0,w),rand(0,h),rand(2,15),rand(2,13))
 }
 c.save()
 for(let k=0;k<(red?4:1);k++){
 c.fillStyle=shade;c.fillRect(0,0,w,66)
 c.strokeStyle=cream;c.lineWidth=2
 for(let i of [2,7,58,63]){c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
 for(let j=0;j<6;j++){
 const x=j*w/6;c.beginPath();c.moveTo(x,58);c.quadraticCurveTo(x+1,24,x+43,10);c.quadraticCurveTo(x+84,24,x+85,58);c.stroke()
 flower(c,x+43,38,19,cream,shade,8);flower(c,x,25,15,cream,shade,8)
 }
 c.translate(w,0);c.rotate(PI/2)
 }
 c.restore()
 if(red){
 for(let j=0;j<24;j++)flower(c,256+sin(j*PI/12)*171,256+cos(j*PI/12)*171,22,cream,shade,8)
 flower(c,256,256,133,cream,shade,16);flower(c,256,256,57,cream,shade)
 }
 grain(c,w,h,95000)
 },red?1:13,red?1:11)
}
function wallFan(g,x,z,dir){
 const fan=group(g,x,3.12,z,dir)
 rod(fan,0x28292a,[0,-.42,-.49],[0,0,0],.037)
 box(fan,0x2b2c2c,0,-.39,-.49,.156,.245,.107)
 blob(fan,0x363935,0,0,-.075,.125,.125,.146)
 for(let i=0;i<5;i++){
 const rotor=group(fan);rotor.rotation.z=i*tau/5
 blob(rotor,0x527579,0,.167,0,.089,.148,.027).rotation.z=.24
 }
 for(let i=0;i<28;i++){
 const a=i*tau/28
 rod(fan,0x343333,[0,0,.114],[.335*cos(a),.335*sin(a),.045],.004)
 }
 for(const r of [.335,.297,.22,.123])mesh(fan,new T.TorusGeometry(r,.008,5,48),0x242525,0,0,.14-r*.29)
 blob(fan,0x272827,0,0,.125,.085,.085,.026)
}
function hall({g,ceiling,scene,blocks}){
 const carved=arabesque('#301d1a','#805538','#170f10',1,11)
 const pattern=arabesque('#693618','#f1b951','#48230d')
 const frieze=arabesque('#753c24','#e7ab53','#54270e',10,1)
 const marble=tiles('#e5dfd3',7,1.5)
 flat(g,prayerRug(),0,0,16,14)
 box(ceiling,bone,0,6.74,0,16.4,.24,14.5)
 perimeter(g,16,14,(wall,L,i)=>{
 box(wall,bone,0,3.35,-.13,L+.2,6.7,.25)
 box(wall,marble,0,1.54,0,L,3.08,.065)
 for(const [y,t,h,color] of [[.085,.09,.15,ebony],[3.09,.056,.046,teak],[4.16,.56,.47,wood],[4.46,.58,.08,brass],[6.41,.4,.18,wood],[6.53,.48,.06,brass]])box(wall,color,0,y,0,L,h,t)
 for(let j=-2;j<=2;j++){
 const x=j*(L-1)/5
 if(i===0&&Math.abs(j)<=1)continue
 const a=group(wall,x,0,.095)
 box(a,wood,0,1.62,0,1.57,2,.15)
 box(a,bulb,0,1.62,.085,1.39,1.82,.03)
 for(let j=-1;j<=1;j++)box(a,teak,j*.695,1.62,.171,.065,1.89,.14)
 for(let j=-10;j<=10;j++)box(a,board,0,1.62+j*.083,.16,1.34,.067,.12).rotation.x=-.45
 for(let s of [-1,1])rod(a,teak,[0,3.38,.05],[s*.78,2.58,.05],.065)
 box(a,pattern,0,2.86,.052,.47,.47,.04).rotation.z=PI/4
 box(a,wood,0,.56,.082,1.72,.104,.31)
 }
 for(let j=-2;j<=2;j++){
 const x=j*L/5
 box(wall,wood,x,4.82,.15,L/5-.05,.79,.24)
 box(wall,board,x,4.82,.28,L/5-.24,.56,.07)
 box(wall,pattern,x,4.82,.32,.51,.51,.04)
 box(wall,wood,x,5.24,.16,L/5,.093,.39)
 box(wall,0x274235,x,5.87,.012,.62,.62,.03).rotation.z=PI/4
 stars(wall,x,5.87,.055,.47)
 }
 })
 function saka(x,z,dark){
 const m=group(g,x,0,z),h=dark?4.8:4.05
 blocks.push([x,z,.53,.53])
 contact(g,x,.008,z,2.48,2.48)
 box(m,dark?carved:board,0,h/2,0,.46,h,.46)
 box(m,dark?ebony:wood,0,.5,0,.66,.89,.66)
 for(let k=0;k<4;k++){
 const f=group(m,0,0,0,k*PI/2)
 box(f,pattern,0,.51,.342,.36,.36,.035).rotation.z=PI/4
 for(const s of [-1,1])blob(f,brass,0,.51+s*.266,.36,.039,.084,.021)
 }
 for(const [y,w,c] of [[.054,.81,slate],[.123,.74,0x82786a],[.94,.71,wood],[1.01,.62,teak],[h-.4,.58,teak],[h-.33,.62,brass],[h-.19,.76,wood],[h-.08,.88,teak]])box(m,c,0,y,0,w,.068,w)
 if(!dark)books(m,0,1.48,.337,8)
 }
 for(let x of [-5.55,5.55]){
 wallFan(g,x,-4.16,-Math.sign(x)*.35)
 wallFan(g,x,.72,-Math.sign(x)*.35)
 for(let z of [-4.86,0,4.86])saka(x,z,false)
 box(g,wood,x,4.19,0,.5,.51,14)
 for(let s of [-1,1])box(g,frieze,x+s*.253,4.19,0,.02,.37,14)
 }
 for(let z of [-4.86,4.86]){
 box(g,wood,0,4.19,z,16,.52,.49)
 for(let s of [-1,1])box(g,frieze,0,4.19,z+s*.254,15.98,.37,.02)
 }
 for(let x of [-1.46,1.46])for(let z of [-1.65,1.28])saka(x,z,true)
 for(let j=0;j<6;j++)box(g,j%2?ebony:carved,0,4.7+j*.13,-.18,3.65+j*.19,.15,3.65+j*.19)
 box(g,arabesque('#2e1d18','#96603a','#170e0a',5,5),0,4.59,-.18,3.59,.08,3.59)
 for(let x of [-6.4,-3.8,3.8,6.4])for(let z of [-5.8,0,5.8])lamp(ceiling,x,6.6,z)
 for(let x of [-1.93,1.93])for(let z of [-2.15,1.79]){
 pole(g,brass,x,4.53,z,.018,.6);blob(g,bulb,x,4.2,z,.095,.146,.095)
 }
 // Recessed prayer niche with carved jambs, timber pulpit and stepped canopy.
 const m=group(g,0,0,-6.86)
 for(let s of [-1,1]){
 box(m,wood,s*2.2,2.47,.42,1.02,4.94,1.02)
 box(m,arabesque('#764026','#eab254','#442410',3,14),s*2.2,2.39,.944,.94,4.72,.04)
 for(let k of [-1,1])box(m,brass,s*2.2+k*.495,2.43,.96,.031,4.85,.055)
 box(m,wood,s*2.2,.21,.6,1.19,.42,1.02)
 for(let j=0;j<9;j++)box(m,pattern,s*(1.66-j*.074),3.12+Math.sqrt(j)*.216,.895,.18,.46,.136)
 box(m,wood,s*3.62,.34,.27,1.26,.62,.42)
 books(m,s*3.62,.667,.24,21)
 }
 box(m,wood,0,4.35,.45,5.51,1.33,1.06)
 for(let y of [4.03,4.61])box(m,frieze,0,y,1.004,4.94,.51,.037)
 box(m,wood,0,5.05,.51,5.74,.14,1.22)
 const stand=group(m,.89,0,.62)
 for(let j=0;j<3;j++)box(stand,wood,0,.12+j*.212,.69-j*.23,.91,.23,.33)
 for(let s of [-1,1]){
 box(stand,wood,s*.48,.48,.37,.112,.94,1.09)
 for(let z of [-.37,.55])pole(stand,board,s*.48,1.14,z,.055,2.21)
 pole(stand,board,s*.48,.922,1.09,.044,.33)
 rod(stand,teak,[s*.48,1.08,1.1],[s*.48,1.48,.33],.048)
 }
 for(let j=0;j<7;j++)box(stand,j%2?wood:ebony,0,2.17+j*.086,.08,1.42-j*.18,.11,1.36-j*.167)
 pole(stand,brass,0,2.88,.08,.085,.39,true)
 box(stand,pattern,0,1.07,.39,.81,.59,.11)
 flat(m,prayerRug(true),-.51,1.23,1.48,2.24,.022)
 box(m,wood,-.57,.37,1.15,.67,.062,.44)
 for(const x of [-.83,-.31])box(m,wood,x,.19,1.15,.05,.34,.39)
 books(m,-.56,.405,1.14,2,true)
 lighting(scene,0,3.14,-4.06,19)
 lighting(scene,3.5,3.7,2,37,0xfff7e8)
 lighting(scene,-4,3.2,.72,36,0xe3f5ff)
 return {bounds:[-7.22,7.22,-4.36,6.34],shots:[
 ['Ruang utama',.15,1.57,5.85,0,2,-5,66],
 ['Mihrab',-.48,1.49,-1.9,.04,2.18,-6.34,77],
 ['Saka guru',-4.66,1.37,2.99,0,2.26,-.38,73]]}
}

function tomb({g,scene,ceiling,blocks}){
 const parquet=surface((c,w,h)=>{
 for(let j=0;j<24;j++){
 const y=j*32
 for(let i=-1;i<4;i++){
 const x=i*192+(j%3)*64
 c.fillStyle='hsl('+rand(23,32)+',42%,'+rand(42,57)+'%)';c.fillRect(x,y,192,32)
 for(let l=0;l<90;l++){
 c.fillStyle=l%2?'#5526061a':'#ffdb9c1c';c.fillRect(x+rand(0,99),y+rand(1,31),rand(16,99),rand(.4,2))
 }
 c.strokeStyle='#422e1b77';c.strokeRect(x,y,192,32)
 }
 }
 grain(c,w,h)
 },4.4,4,768)
 flat(g,parquet,0,0,15,13)
 // Polished parquet, subtle reflection from pillars.
 const floorMirror=mirror(scene,15,13,.009,false)
 box(ceiling,0xfff4df,0,4.65,0,15.4,.22,13.4)
 for(let x of [-5.45,-2.3,2.3,5.45])for(let z of [-4.3,0,4.3])lamp(ceiling,x,4.53,z)
 perimeter(g,15,13,(wall,L,i)=>{
 box(wall,i===2?0x95ca72:bone,0,2.32,-.13,L+.24,4.64,.26)
 box(wall,wood,0,.08,.051,L,.16,.11)
 box(wall,wood,0,4.43,.052,L,.16,.17)
 for(let j=-2;j<=2;j++){
 const a=group(wall,j*L/5,1.95,.065)
 box(a,wood,0,0,0,2.1,2.36,.155)
 for(let s of [-1,1]){
 box(a,0x4a5346,s*.49,0,.09,.87,2.12,.063)
 for(let n=-2;n<=2;n++)for(let k of [-1,1]){
 const start=Math.max(-.401,-.61-n*.32),end=Math.min(.401,.61-n*.32)
 rod(a,board,[s*.49+start,.29+k*(start+n*.32)*1.3,.152],[s*.49+end,.29+k*(end+n*.32)*1.3,.152],.026)
 }
 for(let n=-2;n<=2;n++)box(a,board,s*.49+n*.169,-.754,.157,.044,.57,.063)
 for(let n=-1;n<=1;n++)box(a,board,s*.49,-.74+n*.22,.157,.88,.036,.065)
 for(let n=-3;n<=3;n++)rod(a,teak,[s*.49,1.14,.06],[s*.49+n*.146,1.21+.277*cos(n*.5),.06],.043)
 }
 }
 })
 flat(g,surface((c,w,h)=>{c.fillStyle='#244151';c.fillRect(0,0,w,h);grain(c,w,h)},6,1),0,5.34,14.6,1.39,.02)
 for(let x of [-6.8,-3.6,0,3.6,6.8]){
 box(g,bone,x,2.29,4.05,.26,4.58,.26);contact(g,x,0,4.05,1.3,1.31);blocks.push([x,4.05,.31,.32])
 }
 const frame=group(g,0,0,-.88)
 blocks.push([0,-.88,3.9,3.08])
 box(frame,0x006548,0,.166,0,7.23,.33,5.57)
 contact(frame,0,.01,0,11.93,8.25)
 const velvet=surface((c,w,h)=>{
 c.fillStyle='#00553f';c.fillRect(0,0,w,h)
 for(let i=0;i<w;i++){
 const a=sin(i*tau/64+.5*sin(i*tau/32))*.26+.113*sin(i*tau/32)+.05*sin(i*tau/16)
 c.fillStyle=a>0?'rgba(0,3,12,'+a*1.68+')':'rgba(109,174,157,'+(-a*.54)+')'
 c.fillRect(i,0,1,h)
 }
 const fade=c.createLinearGradient(0,0,0,h)
 fade.addColorStop(0,'#030d0f77');fade.addColorStop(.16,'#0000');fade.addColorStop(.86,'#0000');fade.addColorStop(1,'#000a')
 c.fillStyle=fade;c.fillRect(0,0,w,h)
 for(let y of [154,244]){
 c.fillStyle='#d9a044';c.fillRect(0,y,w,13)
 for(let i=0;i<w;i+=4)c.fillRect(i,y+12,1.75,rand(7,19))
 }
 for(let j=0;j<8;j++){
 flower(c,32+j*64,207,31,'#eabc5b','#443410',9)
 flower(c,j*64,207,15,'#f6d07b','#53451a',6)
 }
 grain(c,w,h)
 },4,1)
 const cloth=new T.MeshPhongMaterial({map:velvet.map,shininess:16,specular:0x18352d,side:T.DoubleSide})
 perimeter(frame,6.24,4.56,(wall,L,i)=>{
 const geo=new T.PlaneGeometry(L,2.7,320,28),p=geo.attributes.position
 for(let j=0;j<p.count;j++){
 const x=p.getX(j),y=p.getY(j),k=(x/L+.5)*tau*32,phase=k+.4*sin(3*y+k*.25)+.5*sin(6*x)
 p.setXYZ(j,x,y-.037*cos(k*.5)*Math.pow((1.35+y)/2.7,9),.053*sin(phase)+.026*sin(2*phase)+.046*(1-y))
 }
 geo.computeVertexNormals();mesh(wall,geo,cloth,0,1.68,0)
 box(wall,wood,0,3.07,0,L+.21,.091,.117)
 box(wall,wood,0,3.52,.161,L+.56,.22,.21)
 for(let j=-6;j<=6;j++)box(wall,0x0b493b,j*L/13,3.05,.045,.083,.17,.08)
 for(let j=-3;j<=3;j++)if(j!==0)books(wall,j*L*.116,.33,-.292,Math.abs(j)%3+2,true)
 if(i%2===0){
 box(wall,0x423326,0,.55,-.265,.55,.44,.397)
 box(wall,wood,0,.792,-.268,.591,.083,.446).rotation.x=-.3
 box(wall,brass,0,.833,-.27,.206,.013,.058).rotation.x=-.3
 box(wall,ebony,0,.841,-.27,.179,.014,.019).rotation.x=-.3
 }
 })
 for(let x of [-1,1])for(let z of [-1,1]){
 box(frame,wood,x*3.22,1.83,z*2.38,.236,3.66,.237)
 box(frame,board,x*1.71,3.72,z*1.39,.21,1.67,.21)
 box(frame,wood,x*3.22,3.4,z*2.38,.31,.28,.29)
 }
 const greenGlow=new T.MeshBasicMaterial({color:0x9bff8d})
 box(ceiling,greenGlow,0,4.524,-.88,3.57,.04,2.94)
 for(let s of [-1,1]){
 box(frame,wood,s*1.7,4.36,0,.24,.26,3.08)
 box(frame,wood,0,4.36,s*1.38,3.56,.26,.23)
 }
 lighting(scene,-4.75,2.85,2.79,26);lighting(scene,4.7,3.07,-2.6,23,0xfff5db)
 lighting(scene,.5,3.14,2.59,9,0xfffaed)
 return {bounds:[-6.88,6.88,-5.93,5.98],shots:[
 ['Ruang ziarah',-6.56,1.61,3.59,-1.7,1.83,-.59,79],
 ['Cungkup',-1.65,1.24,3.67,-.41,1.32,1.11,78],
 ['Serambi',6.79,1.56,3.43,0,1.68,5.36,68]],mirror:floorMirror}
}

function mirror(scene,w,d,y,water){
 const shader=Reflector.ReflectorShader
 const custom={...shader,uniforms:{...shader.uniforms,clock:{value:0}},
 vertexShader:'varying vec2 localPos;\n'+shader.vertexShader.replace('vUv =','localPos = position.xy; vUv ='),
 fragmentShader:'varying vec2 localPos;uniform float clock;\n'+shader.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 uv=vUv.xy/vUv.w;
 vec2 p=localPos;
 float t=clock;
 float f=sin(p.y*63.+t*4.+sin(p.x*22.+t*2.))+sin(36.*p.y-4.*t+sin(14.*p.x+3.*t))+0.6*sin(71.*p.x+59.*p.y+t*4.);
 vec2 delta=vec2(f*.004,f*.012);
 vec4 base=texture2D(tDiffuse,uv+delta);
 `).replace('vec4( blendOverlay( base.rgb, color ), 1.0 )',water?
 'vec4(mix(vec3(.052,.075,.071),base.rgb,.39)+.011*f+pow(max(f/2.6,0.),9.)*.4,1.)':
 'vec4(base.rgb,.105)')}
 const m=new Reflector(new T.PlaneGeometry(w,d),{textureWidth:512,textureHeight:384,shader:custom,multisample:0})
 m.rotation.x=-PI/2;m.position.y=y;scene.add(m)
 if(!water){m.material.transparent=true;m.material.depthWrite=false}
 return m
}

function fieldstone(){
 return surface((c,w,h)=>{
 c.fillStyle='#d5d1ba';c.fillRect(0,0,w,h)
 const pts=Array.from({length:6},(_,j)=>Array.from({length:16},(_,i)=>[(i-.5+rand(-.39,.39))*37,(j-.5+rand(-.25,.25))*134]))
 c.lineJoin='round';c.lineWidth=2.3;c.strokeStyle='#c1beac'
 for(let i=0;i<5;i++)for(let j=0;j<15;j++){
 c.beginPath()
 for(const [x,y] of [pts[i][j],pts[i+1][j],pts[i+1][j+1],pts[i][j+1]])c.lineTo(x,y)
 c.closePath();c.fillStyle='hsl(203,10%,'+rand(15,26)+'%)';c.fill();c.stroke()
 }
 const stain=c.createLinearGradient(0,310,0,512)
 stain.addColorStop(0,'#51633000');stain.addColorStop(1,'#4f6519bb')
 c.fillStyle=stain;c.fillRect(0,310,512,202);grain(c,w,h,125000)
 },1,1)
}
function spring({scene,g,ceiling,blocks}){
 const rim=rock.clone();rim.map=rock.map.clone();rim.map.repeat.set(3,.23);rim.map.needsUpdate=true
 const pool=mirror(scene,4.5,5.94,.016,true)
 const stone=fieldstone(),tile=tiles('#dac595',5,1),paint=white.clone()
 paint.color.setHex(0x83b681)
 const dark=0x302e29
 box(g,slate,0,-.103,0,5.6,.2,6.6)
 perimeter(g,5,6.4,(m,L,i)=>{
 if(i===2)return
 box(m,paint,0,1.82,-.26,L+.42,3.64,.35)
 box(m,stone,0,2.04,.019,L+.15,1.59,.27)
 box(m,tile,0,.581,.087,L,1.16,.306)
 box(m,rim,0,1.31,.12,L,.273,.42)
 box(m,tile,0,1.075,.19,L,.248,.306)
 for(const x of [-L*.32,L*.32])box(m,0xc8b792,x,.446,.292,.21,.91,.13)
 for(let j=0;j<450;j++){
 const h=rand(.008,.055),x=rand(-L*.48,L*.48)
 box(m,pick([0x776337,0x736d47,0x988a52,0x735c35]),x,h*.38,.243,rand(.005,.035),h,.007)
 }
 })
 box(g,paint,0,1.76,-.1,.236,3.52,.22)
 box(g,tiles('#d5cdaa',.25,1),0,.73,-.1,.25,1.46,.25);blocks.push([0,-.1,.37,.41])
 for(let s of [-1,1]){
 const truss=group(ceiling,s*1.43,3.59,0)
 truss.rotation.z=-s*.32
 for(let j=-9;j<=10;j++){
 const z=j*.348
 box(truss,j%3?0x664537:0x56372c,0,0,z,3.12,.092,.343)
 box(truss,dark,0,-.068,z,3.12,.085,.062)
 }
 for(let k=-2;k<=2;k++)box(truss,wood,k*.613,-.15,0,.09,.141,7.23)
 for(let k of [-3,-.1,2.87])box(g,dark,s*1.31,3.26,k,2.81,.153,.12).rotation.z=-s*.32
 }
 for(let z of [-.1,2.89,-3.04])box(g,dark,0,2.95,z,5.58,.15,.155)
 for(let s of [-1,1]){
 box(g,paint,s*1.82,1.66,3.21,1.62,3.32,.26)
 box(g,paint,s*1.62,1.66,4.12,.28,3.32,1.91)
 box(g,paint,s*2.46,1.86,4.23,1.65,3.72,.24)
 box(g,wood,s*2.39,1.37,4.38,1.29,2.58,.11)
 box(g,0x235338,s*2.4,1.38,4.46,1.14,2.43,.07)
 box(g,stone,s*1.49,.59,4.12,.061,1.18,1.91)
 }
 box(g,paint,0,2.96,3.2,3,.84,.29)
 box(ceiling,paint,0,3.56,3.67,6.52,.48,1.88)
 box(g,tiles('#c59967',3,3),0,.01,5.15,7,.21,4.43)
 box(g,0x28577a,0,.134,3.92,1.46,.028,.58)
 const sign=group(g,0,.12,6.34)
 box(sign,slate,0,.64,0,3.03,1.28,.25)
 for(const s of [-1,1]){
 box(sign,slate,s*1.58,1.58,0,.26,3.16,.29)
 for(let i=0;i<40;i++)box(sign,0x393a39,s*1.58,.05+i*.053,0,.3,.024,.337)
 }
 box(sign,0x71ce6e,0,.68,.136,2.92,1.18,.096)
 label(sign,['SENDANG KALIMAH TOYYIBAH','AIR KAROMAH','Waliyyulloh Hasan Munadi','Waliyyulloh Hasan Dipuro','Nyatnyono  •  Ungaran Barat'],0,.68,.212,2.81,1.08,'#1d2422','#efc37a')
 box(sign,paint,0,2.92,0,3.23,.51,.27)
 box(sign,0x7cc944,0,2.64,0,3.49,.081,.31)
 box(sign,slate,0,3.23,0,3.61,.117,.43)
 for(let s of [-1,1]){
 box(g,0x5fa86a,s*3.38,1.84,7.85,.48,3.68,6.38)
 box(g,rock,s*3.25,.71,7.85,.33,1.44,6.38)
 for(let i=-1;i<=1;i++){
 const a=group(g,s*3.066,0,7.81+i*1.86,-s*PI/2)
 box(a,0x205036,0,1.96,0,1.09,1.06,.07)
 box(a,0x205036,0,2.41,0,.77,.77,.07).rotation.z=PI/4
 box(a,bone,0,1.94,.036,.83,.95,.043)
 box(a,bone,0,2.37,.036,.586,.586,.043).rotation.z=PI/4
 }
 }
 box(g,tiles('#a29681',4,2),0,.015,9.24,6.83,.2,4.43)
 box(g,paint,0,1.9,11.41,6.84,3.82,.37)
 box(g,wood,0,1.47,11.18,2.13,2.73,.19)
 box(ceiling,0xcdded6,0,3.84,7.89,7,.15,7.57)
 lamp(ceiling,0,3.734,7.12)
 for(let k=0;k<=6;k++)box(ceiling,0x353e42,0,3.74,4.22+k*1.16,6.88,.126,.089)
 blocks.push([0,6.34,1.92,.49])
 // Water follows ballistic paths to animated impact rings and mist.
 const stream=new T.MeshPhongMaterial({name:'water',color:0xb9e8f4,specular:0xf1ffff,shininess:80,transparent:true,opacity:.55})
 const sparkle=new T.MeshBasicMaterial({color:0xe4fbff,transparent:true,opacity:.57,depthWrite:false})
 const rings=[],drops=[],wave=sparkle.clone();wave.opacity=.2
 const ring=new T.RingGeometry(.967,1,48)
 const foam=surface((c,w,h)=>{
 for(let i=0;i<2900;i++){
 const r=rand(0,123),a=rand(0,tau)
 disk(c,128+r*cos(a),128+r*sin(a),rand(1,7),'rgba(222,245,255,'+(.18-r*.00136)+')')
 }
 },1,1,256)
 foam.transparent=true;foam.depthWrite=false
 function jet(x,z,dx,dz,h=1.08){
 const p=new T.Vector3(x,h,z),end=new T.Vector3(x+dx,.034,z+dz)
 rod(g,0x77807a,[x-dx*.13,h,z-dz*.13],[x,h,z],.038)
 const points=Array.from({length:19},(_,j)=>{
 const t=j/18,a=p.clone().lerp(end,t)
 a.y+=(h-.034)*t*(1-t);return a
 })
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points),30,h>1.5?.034:.019,8,false)
 mesh(scene,geo,stream).castShadow=false
 const spray=group(scene,end.x,end.y,end.z)
 const m=flat(spray,foam,0,0,.94,.94,.006)
 for(let k=0;k<3;k++){
 const o=mesh(spray,ring,wave);o.rotation.x=-PI/2;o.castShadow=false
 rings.push([o,k/3+rand(0,.075),m])
 }
 for(let j=0;j<16;j++){
 const drop=blob(spray,sparkle,0,0,0,.011,rand(.008,.026),.011);drop.castShadow=false
 drops.push([drop,rand(0,tau),rand(),rand(.08,.27)])
 }
 }
 for(let i=0;i<4;i++)for(let s of [-1,1])jet(s*2.09,-2.33+1.27*i,-s*(1.32+i*.118),.04)
 jet(-.41,-2.87,.032,1.03,2.02);jet(.65,-2.87,-.12,1.24,1.96)
 lighting(scene,-1.33,2.76,-1.72,16,0xe3f4ff);lighting(scene,1.41,2.41,1.7,14,0xf4ffff)
 lighting(scene,0,2.17,8.62,19)
 return {bounds:[-2.71,2.71,-2.56,10.74],shots:[
 ['Pancuran',1.21,1.61,2.63,-.29,1.04,-1.41,75],
 ['Aliran air',-1.45,.98,.72,.32,.74,-1.51,73],
 ['Prasasti',-.35,1.48,10.33,0,1.64,6.37,66]],
 canWalk:(x,z)=>z<2.78?Math.abs(x)<1.85:z>5.35||Math.abs(x)<.78,
 tick(t){
 pool.material.uniforms.clock.value=t
 for(const [o,k,m] of rings){const f=(t*.96+k)%1;o.scale.setScalar(.06+f*.63);m.scale.setScalar(.92+.171*sin(16*t+k*15))}
 for(const [o,a,k,h] of drops){const f=(t*2.7+k)%1;o.position.set(f*.31*sin(a),h*4*f*(1-f),f*.31*cos(a))}
 }}
}

export function buildRoom(id){
 const scene=new T.Scene(),g=new T.Group(),ceiling=new T.Group(),blocks=[]
 scene.background=new T.Color(0xe8f8ff)
 const plan=({0:hall,3:tomb,4:spring})[id]({scene,g,ceiling,blocks})
 const sun=new T.DirectionalLight(0xfff3dc,id===4?.96:1.39)
 sun.position.set(5,12,3);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-11,right:11,top:12,bottom:-12,near:.2,far:36})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536)
 sun.shadow.normalBias=.012;sun.shadow.bias=-.00012
 scene.add(sun,sun.target,new T.HemisphereLight(0xfff8f1,0xedd4c3,1.87))
 batch(g,scene,100)
 const roof=group(scene);batch(ceiling,roof,100)
 roof.traverse(m=>m.castShadow=false)
 // Each material clone belongs to one room, so the outdoor scene keeps its own lighting.
 const materials=new Map()
 const bounds=id===0?'vec3(8.,6.62,7.)':id===3?'vec3(7.5,4.54,6.5)':'vec3(2.38,3.52,3.1)'
 scene.traverse(obj=>{
 if(!obj.material?.isMeshLambertMaterial)return
 const original=obj.material
 if(!materials.has(original)){
 const mat=original.clone()
 mat.customProgramCacheKey=()=>'room'+id
 mat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 worldPt;\n'+s.vertexShader.replace('#include <project_vertex>',`
 #include <project_vertex>
 vec4 wp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wp=instanceMatrix*wp;
 #endif
 worldPt=(modelMatrix*wp).xyz;
 `)
 s.fragmentShader='varying vec3 worldPt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 edges=abs(${bounds}-abs(worldPt));
 float floorDist=abs(worldPt.y);
 float heightDiff=min(edges.y,floorDist);
 float across=min(edges.x,edges.z);
 float corner=min(max(edges.x,edges.z),max(heightDiff,across));
 float ao=1.-.52*exp(-corner*3.5);
 float nearFloor=1.-.25*exp(-floorDist*6.);
 float lightBand=.93+.07*sin(worldPt.x*1.78+worldPt.z*.86);
 outgoingLight*=ao*lightBand;
 if(floorDist>.06)outgoingLight*=nearFloor;
 #include <opaque_fragment>
 `)
 }
 materials.set(original,mat)
 }
 obj.material=materials.get(original)
 })
 return {...plan,blocks,scene}
}
