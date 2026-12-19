import {T,ao,scene,land,group,animate,mesh,box,blob,stone,pole,rod,texture,Patch,sin,cos,PI,tau,rand,pick,abs,h,road,bark,dark,cream,trim,green} from './kit.js'
import {bush,palm,tree,waterMat} from './valley.js'
const roofMap=texture(256,256,c=>{
 for(let y=0;y<8;y++)for(let x=0;x<12;x++){
 const u=x*256/12,v=y*32,g=c.createLinearGradient(u,v,u+22,v),t=rand(.84,1)
 for(const [n,k] of [[0,155],[.19,250],[.46,212],[.78,221],[1,160]])g.addColorStop(n,'hsl(0,0%,'+k*t/2.55+'%)')
 c.fillStyle=g;c.fillRect(u,v,23,32)
 c.fillStyle='#442f253d';c.fillRect(u,v,22,3)
 }
})
const tiles=new T.MeshLambertMaterial({map:roofMap,vertexColors:true,side:T.DoubleSide})
const roofs=[0xd65931,0xe46734,0xc04826,0xad482e,0xd47542,0xc04a24]
export const windows=new T.MeshLambertMaterial({name:"window",color:0x284951,emissive:0x000000})
function roof(g,y,w,d,H,c,top=.45,depth=0,edge=0x923b24){
 const p=new Patch(),bottom=[],peak=[]
 for(const [x,z] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
 bottom.push([x*w*.5,y,z*d*.5]);peak.push([x*w*.5*top,y+H,z*d*.5*depth])
 }
 for(let j=0;j<4;j++){
 const i=(j+1)%4,l=(j%2?d:w),f=j%2?depth:top
 p.quad(bottom[j],bottom[i],peak[i],peak[j],c,l/2.6,H*.67,l*(1-f)/5.2)
 rod(g,edge,bottom[j],peak[j],.105);rod(g,edge,bottom[j],bottom[i],.09)
 if(f)rod(g,edge,peak[j],peak[i],.117)
 }
 p.build(g,tiles)
 box(g,dark,0,y-.105,0,w-.26,.16,d-.26)
}
function sign(g,text,x,y,z,w,bg='#176454',fg='#fff7d9'){
 const map=texture(1024,160,(c,W,H)=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.lineWidth=5;c.strokeStyle=fg;c.strokeRect(9,9,W-18,H-18)
 c.fillStyle=fg;c.textAlign='center';c.font='bold 95px Arial';c.fillText(text,W/2,114,W-66)
 })
 mesh(g,new T.PlaneGeometry(w,w*.15625),new T.MeshBasicMaterial({map}),x,y,z)
}
function house(x,z,angle=0,scale=1,shop=false){
 const g=group(land,x,h(z)+.19,z,angle),w=rand(5.5,7),d=rand(4.4,5.4),a=d*.5,H=rand(2.8,3.4),col=pick([0xffdeb2,0xfbeba6,0xffedd5,0x91cec0,0xffc77d,0xedd2a0,0xdfebc5]),tile=pick(roofs)
 g.scale.setScalar(scale);ao(x,z,scale*w*1.14,scale*d*1.28,.82)
 box(g,0x998c71,0,-.29,.25,w+.45,.78,d+1.3)
 box(g,col,0,H*.5,0,w,H,d)
 box(g,0xbd9b73,0,.32,0,w+.08,.42,d+.08)
 for(let side of [-1,1]){
 for(let i of [-1,1])box(g,bark,side*w*.5,1.55,i*a,.14,3.1,.14)
 for(let j of [0,1]){
 const wing=group(g,j?side*w*.5:side*w*.29,1.57,j?0:a,j?side*PI*.5:0)
 box(wing,bark,0,0,0,1.42,1.48,.14)
 box(wing,windows,0,0,.086,1.2,1.25,.05)
 box(wing,cream,0,0,.13,.085,1.25,.09)
 box(wing,cream,0,.32,.13,1.24,.07,.09)
 box(wing,bark,0,-.76,0,1.65,.11,.43)
 }
 box(g,bark,side*(w/2-.22),1.32,a+.82,.13,2.72,.13)
 }
 box(g,bark,0,1.2,a,1.44,2.4,.16)
 box(g,dark,0,1.15,a+.09,1.13,2.28,.06)
 box(g,0xad663c,0,1.13,a+.13,.97,2.16,.05)
 box(g,0xceb38a,0,0,a+1,2,.26,.85)
 roof(g,H,w+1.2,d+1.6,1.96,tile,rand(.25,.72))
 for(let i=0;i<12;i++){
 const color=shop?(i%2?cream:0xe84b2b):tile
 const u=(i-5.5)*w/12
 box(g,color,u,2.68,a+.64,w/12+.01,.12,1.5).rotation.x=.22
 if(shop)box(g,color,u,2.42,a+1.35,w/12,.2,.08)
 }
 if(shop){
 sign(g,'WARUNG  •  KOPI',0,2.97,a+1.41,3.9,'#913a21')
 box(g,0x985734,0,.51,a+1.61,3.63,.89,.76)
 box(g,0xedac54,0,.98,a+1.61,3.84,.13,.94)
 for(let i=0;i<36;i++)stone(g,[0xffb425,0x93b134,0xef4c24][i%3],(i%3-1)*1.13+rand(-.38,.38),1.14,rand(a+1.34,a+1.9),.14,.14,.14)
 }
}
function dome(g,x,y,z,r){
 const profile=[[0,0],[.76,0],[.92,.14],[1,.45],[.97,.69],[.86,.91],[.57,1.11],[.28,1.23],[0,1.48]]
 const geo=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*r)),32)
 mesh(g,geo,0x129274,x,y,z)
 for(let i=0;i<12;i++){
 const a=i*tau/12
 for(let j=2;j<profile.length;j++){
 const pt=k=>[x+cos(a)*r*profile[k][0],y+r*profile[k][1],z+sin(a)*r*profile[k][0]]
 rod(g,0xeab346,pt(j-1),pt(j),.013*r)
 }
 }
 pole(g,trim,x,y+1.57*r,z,.04*r,.62*r)
 blob(g,trim,x,y+1.63*r,z,r*.099,r*.099,r*.099)
 pole(g,trim,x,y+1.91*r,z,.062*r,.48*r,true)
}
function mosque(){
 ao(5,-4,14,14,.8);const g=group(land,5,h(-5)+.38,-5,-.12)
 box(g,0xb3a596,0,-.51,1.22,15.9,1.08,15.4)
 box(g,0xffe5be,0,.055,1.25,15.95,.18,15.4)
 for(let i=0;i<4;i++)box(g,0xe6c19c,0,-.005-i*.19,9+i*.41,7.2,.24,.89)
 box(g,cream,0,2.55,0,11,5.1,9)
 for(let j=0;j<4;j++){
 const face=group(g,0,0,0,j*PI*.5),z=j%2?5.52:4.52
 for(let i=-2;i<=2;i++){
 const a=group(face,i*(j%2?1.72:2.2),0,z)
 box(a,green,0,1.4,0,1.55,2.8,.1)
 blob(a,green,0,2.76,0,.79,.89,.085)
 box(a,windows,0,1.34,.067,1.27,2.68,.09)
 blob(a,windows,0,2.62,.055,.65,.82,.085)
 box(a,trim,0,1.45,.135,.057,2.86,.056)
 }
 for(let i=-3;i<=3;i++){
 const x=i*(j%2?1.93:2.27)
 pole(face,cream,x,2.27,z+1.28,.19,4.54)
 for(const y of [.4,3.86]){
 box(face,green,x,y,z+1.28,.54,.58,.54)
 box(face,trim,x,y+.26,z+1.28,.6,.1,.6)
 }
 }
 box(face,cream,0,4.22,z+1.28,j%2?11.95:14,.51,.43)
 }
 roof(g,4.54,15.2,13.25,2.74,0x269782,.49,.46,0xdba23d)
 box(g,cream,0,7.57,0,7.43,1.03,6.14)
 for(let i=-4;i<=4;i++)box(g,green,i*.77,7.66,3.1,.42,.56,.16)
 roof(g,8.06,8.65,7.7,1.77,0x1b8d77,.47,.5,0xe8b342)
 pole(g,cream,0,10.13,0,2.09,.87);pole(g,trim,0,10.47,0,2.21,.21)
 dome(g,0,10.52,0,2.38)
 sign(g,'MASJID SUBULUSSALAM',0,3.87,6.43,5.1)
 const tower=group(g,8.2,0,-3.45)
 pole(tower,cream,0,5.5,0,1.12,12.7)
 for(let y of [1,2,8.4,11.2,12,14.6]){
 pole(tower,green,0,y,0,y===12?1.77:1.28,.39);pole(tower,trim,0,y+.22,0,1.34,.12)
 }
 for(let i=0;i<9;i++){
 const w=group(tower,0,0,0,i*tau/9)
 box(w,green,0,5.32,1.076,.31,5.12,.057)
 pole(w,cream,0,13.36,1.13,.111,2.38)
 }
 dome(tower,0,14.72,0,1.38)
 for(let i=-6;i<=6;i++)if(abs(i)>3){
 bush(6+i,5.4,.66)
 }
}
function sendang(){
 ao(27,3,10,9,.8);const g=group(land,27,h(3)+.3,3,.1)
 box(g,0xa49b83,0,-.31,0,11,.79,10)
 box(g,waterMat,0,.146,.45,8.9,.1,7.85)
 for(let i=-5;i<=5;i++)for(const d of [-1,1]){
 box(g,0xc4bba2,i,.24,4.51*d,.97,.37,.77)
 box(g,0xc4bba2,d*4.86,.24,i*.81,.88,.37,.78)
 }
 box(g,0x70766c,0,1.03,-3.68,9,2.12,.78)
 for(let j=-3;j<=3;j++){
 pole(g,bark,j*1.58,1.65,-4.26,.12,3.54)
 for(let l=0;l<4;l++)stone(g,pick([0x929785,0x91917d,0x677467]),j*1.29,l*.46+.32,-3.32,.89,.48,.36)
 }
 roof(g,3.56,11,3.7,1.62,0xce572a,.7)
 sign(g,'SENDANG KALIMAH TOYYIBAH',0,2.39,-1.55,5.52)
 for(const x of [-2.6,0,2.6]){
 rod(g,0x72603a,[x,1.61,-3.35],[x,1.61,-2.5],.13)
 for(let i=0;i<9;i++){
 const a=i=>[x,1.61-i*i*.0174,-2.5+i*.069]
 rod(g,0xb6f1eb,a(i),a(i+1),.089)
 }
 for(let i=0;i<2;i++){
 const ring=mesh(scene,new T.TorusGeometry(.56,.018,4,32),0xcaffeb,...g.localToWorld(new T.Vector3(x,.22,-1.83)))
 ring.rotation.x=PI/2
 animate.push(t=>ring.scale.setScalar(.16+(t*.83+i*.52)%1))
 }
 }
 for(let i=0;i<11;i++)bush(21+i,-2.9,1.3)
 tree(21,2,6);palm(33,1,8)
}
function roads(){
 const p=new Patch()
 for(let i=-188;i<160;i++){
 const z=i*.5,pt=(z,d,y)=>[road(z)+d,h(z)+y,z]
 for(const [d,e,y,c] of [[-2.75,2.75,.048,0xdbc59b],[-2.23,2.23,.076,0x837e71],[-2.06,-1.98,.087,cream],[1.98,2.06,.087,cream]]){
 p.quad(pt(z,d,y),pt(z+.5,d,y),pt(z+.5,e,y),pt(z,e,y),c)
 }
 }
 p.build(land,undefined,false)
 for(let j=0;j<12;j++){
 const z=21.5+j*.87
 box(land,0x81796c,road(z+.435),-.23,z+.435,5.51,.53,.92)
 for(const d of [-2.47,2.47]){
 const x=road(z)+d
 box(land,j%3?cream:0xd76038,x,.61,z,.25,1.19,.28)
 for(const y of [.48,1.11])rod(land,0xbc4727,[x,y,z],[road(z+.87)+d,y,z+.87],.092)
 }
 }
 for(const [x,z,w,d] of [[-2.53,6.55,10.8,2.25],[13.95,6.55,22.25,2.25],[25.21,8.71,10,2.26],[-14,-6,14,2.56],[-3,-16,41,2.2]]){
 box(land,0xe3c08c,x,h(z)-.032,z,w,.18,d).rotation.x=.059
 }
}
export function village(){
 roads();mosque();sendang()
 for(const cfg of [[-16,-1,.49],[-21,-11,.22],[-15,-11,.08,.88],[-9,-19,-.16],[-19,-20,.14],[-29,-17,.21],[-34,-6,.33],[-4,-27,.2,.77],[10,-21,-.13],[21,-26,-.23],[20,-12,-.4,.84],[30,-14,-.35],[29,-23,.05],[36,-6,-.5,.8],[10,11,-.27,.92,true],[16,14,-.83,.84],[-8.4,14,.62,.94,true],[-4.7,20.5,1.14,.7],[-13.8,4,.83,.61],[7.1,17.35,-.86,.64]]){
 house(...cfg)
 }
 for(let i=-5;i<=5;i++)for(const z of [-32,-42,-51]){
 const x=i*9+rand(-1,1)
 if(abs(x-road(z))>6)house(x,z,rand(-.42,.42),rand(.86,1.12))
 }
 for(let i=-1;i<=1;i+=2){
 const hut=group(land,-23,1.5,13.9)
 for(const j of [-1,1])pole(hut,bark,i*1.49,1,.93*j,.083,2.56)
 if(i<0){box(hut,bark,0,.5,0,3.22,.18,2.14);roof(hut,2.32,4.5,3.1,1.29,0xd38b45,.53)}
 }
}
