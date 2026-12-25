import * as T from 'three'
// Cloth drawn by code. Red mixes towards the second colour, green is light (128 = unchanged),
// blue is the dark wax outline of batik. One texture array serves every person in the village.
const N=256,tau=2*Math.PI
let seed=77
const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const MOTIF='rgb(255,128,0)',GARIS='rgb(0,96,230)',DASAR='rgb(0,128,0)'
// Paint nine times so that a repeat never shows a cut motif.
function ulang(c,draw){for(const x of [-N,0,N])for(const y of [-N,0,N]){c.save();c.translate(x,y);draw(c);c.restore()}}
function lonjong(c,x,y,a,b,turn,fill){c.save();c.translate(x,y);c.rotate(turn);c.beginPath();c.ellipse(0,0,a,b,0,0,tau);c.fillStyle=fill;c.fill();c.restore()}
function anyaman(d,x,y,kuat){return 1+kuat*((((x>>1)+(y>>1))&1)-.5)+kuat*.9*(d-.5)}
// name:[metres per repeat, weave strength, painter]
const daftar={
 polos:[.17,.10,()=>{}],
 sarung:[.20,.12,c=>{
  // Plaid: broad bands crossed by hairlines.
  const pita=(at,w,a)=>{c.fillStyle=`rgba(255,128,0,${a})`;c.fillRect(at,0,w,N);c.fillRect(0,at,N,w)}
  pita(18,58,.42);pita(88,7,.85);pita(104,3,.7);pita(150,34,.30);pita(196,5,.9);pita(212,5,.9);pita(240,3,.6)
  c.fillStyle='rgba(0,150,0,.55)';for(const at of [46,167]){c.fillRect(at,0,3,N);c.fillRect(0,at,N,3)}
 }],
 kawung:[.15,.06,c=>ulang(c,()=>{
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){
   const a=tau/8+k*tau/4,x=(i+.5)*64+21*Math.cos(a),y=(j+.5)*64+21*Math.sin(a)
   lonjong(c,x,y,20,12,a,GARIS);lonjong(c,x,y,17,9.5,a,MOTIF);lonjong(c,x,y,8,1.8,a,GARIS)
  }
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)lonjong(c,i*64,j*64,5,5,0,MOTIF)
 })],
 parang:[.21,.06,c=>{
  // Slanting rows of interlocking blades, divided by strings of small diamonds.
  ulang(c,()=>{
   for(let k=-1;k<4;k++)for(let i=0;i<8;i++){
    const x=i*32+k*128,y=i*32
    c.save();c.translate(x,y);c.rotate(tau/8)
    c.beginPath();c.moveTo(-17,-24);c.bezierCurveTo(16,-31,24,-10,6,0);c.bezierCurveTo(-10,9,-2,26,17,25);c.bezierCurveTo(-20,34,-30,10,-9,-1);c.bezierCurveTo(8,-10,2,-22,-17,-24)
    c.fillStyle=MOTIF;c.fill();c.strokeStyle=GARIS;c.lineWidth=3.2;c.stroke();c.restore()
    lonjong(c,x+64,y,7.5,4.5,tau/8,MOTIF)
   }
   c.strokeStyle=GARIS;c.lineWidth=3
   for(let k=-3;k<4;k++)for(const s of [-13,13]){c.beginPath();c.moveTo(k*128+64+s,0);c.lineTo(k*128+64+s+N,N);c.stroke()}
  })
 }],
 bunga:[.24,.06,c=>ulang(c,()=>{
  seed=901
  for(let i=0;i<54;i++){const x=rand(0,N),y=rand(0,N),a=rand(0,tau);lonjong(c,x,y,9,3.4,a,'rgba(255,128,0,.5)')}
  for(const [x,y,r,t] of [[62,70,33,.2],[188,176,36,1.1],[196,44,22,.6],[66,196,24,2]]){
   for(let k=0;k<7;k++){const a=t+k*tau/7;lonjong(c,x+.62*r*Math.cos(a),y+.62*r*Math.sin(a),r*.46,r*.29,a,GARIS);lonjong(c,x+.62*r*Math.cos(a),y+.62*r*Math.sin(a),r*.38,r*.22,a,MOTIF)}
   lonjong(c,x,y,r*.26,r*.26,0,GARIS);lonjong(c,x,y,r*.16,r*.16,0,MOTIF)
  }
 })],
 lurik:[.085,.12,c=>{for(const [x,w,a] of [[4,14,.8],[24,4,.9],[34,4,.9],[58,30,.45],[104,5,1],[128,16,.8],[152,4,.9],[162,4,.9],[188,28,.45],[232,5,1]]){c.fillStyle=`rgba(255,128,0,${a})`;c.fillRect(x,0,w,N)}}],
 kepar:[.06,.05,c=>{c.strokeStyle='rgba(0,152,0,.8)';c.lineWidth=3;for(let i=-32;i<64;i++){c.beginPath();c.moveTo(i*8,0);c.lineTo(i*8+N,N);c.stroke()}}],
 beludru:[.30,0,()=>{}],
 kulit:[.30,0,()=>{}],
 anyam:[.10,.03,c=>{for(let i=0;i<8;i++)for(let j=0;j<8;j++){const f=(i+j)&1;c.fillStyle=f?'rgb(80,150,0)':'rgb(0,112,0)';c.fillRect(i*32+1,j*32+1,30,30);c.strokeStyle='rgba(0,84,0,.6)';c.lineWidth=2;for(let k=8;k<32;k+=8){c.beginPath();if(f){c.moveTo(i*32,j*32+k);c.lineTo(i*32+32,j*32+k)}else{c.moveTo(i*32+k,j*32);c.lineTo(i*32+k,j*32+32)}c.stroke()}}}],
 bordir:[.075,.10,c=>ulang(c,()=>{
  c.strokeStyle='rgb(255,140,0)';c.lineWidth=9;c.lineCap='round'
  for(let i=0;i<2;i++){const y=i*128+64;for(const s of [-1,1]){c.beginPath();c.arc(128+s*42,y,30,0,tau);c.stroke();c.beginPath();c.arc(128,y+s*64,18,0,tau);c.stroke()}lonjong(c,128,y,11,20,0,MOTIF)}
  for(const x of [18,238]){c.beginPath();c.moveTo(x,0);c.lineTo(x,N);c.stroke()}
 })],
 // Soft creases of worn cloth, laid over every garment at body scale.
 kerut:[.62,0,c=>{
  seed=4242;c.filter='blur(5px)';c.lineCap='round'
  for(let i=0;i<46;i++){
   const l=i&1?168:92,x=rand(0,N),y=rand(0,N),h=rand(30,95),b=rand(-20,20);c.strokeStyle=`rgba(0,${l},0,.5)`;c.lineWidth=rand(5,13)
   for(const ox of [-N,0,N])for(const oy of [-N,0,N]){c.beginPath();c.moveTo(x+ox,y+oy);c.quadraticCurveTo(x+ox+b,y+oy+h*.5,x+ox+b*.4,y+oy+h);c.stroke()}
  }
  c.filter='none'
 }],
 rambut:[.11,0,c=>{seed=31;for(let i=0;i<150;i++){const l=rand(92,172)|0;c.strokeStyle=`rgba(0,${l},0,.5)`;c.lineWidth=rand(1,4);const x=rand(0,N);for(const o of [-N,0,N]){c.beginPath();c.moveTo(x+o,0);c.bezierCurveTo(x+o+8,85,x+o-8,170,x+o,N);c.stroke()}}}]
}
export const corak=Object.fromEntries(Object.keys(daftar).map((k,i)=>[k,i]))
export const ulangan=Object.values(daftar).map(d=>1/d[0])
let kainku
function lembar(){
 if(kainku)return kainku
 const rows=Object.entries(daftar),data=new Uint8Array(N*N*4*rows.length)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=N
 const c=canvas.getContext('2d',{willReadFrequently:true})
 rows.forEach(([name,[,kuat,paint]],layer)=>{
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle=DASAR;c.fillRect(0,0,N,N);paint(c)
  const image=c.getImageData(0,0,N,N).data
  for(let i=0,y=0;y<N;y++)for(let x=0;x<N;x++,i+=4){
   const f=name==='beludru'?1+.10*(rand()-.5):name==='kulit'?1+.05*(rand()-.5):kuat?anyaman(rand(),x,y,kuat):1
   image[i+1]=Math.min(255,image[i+1]*f);image[i+3]=255
  }
  data.set(image,layer*N*N*4)
 })
 kainku=new T.DataArrayTexture(data,N,N,rows.length)
 kainku.wrapS=kainku.wrapT=T.RepeatWrapping;kainku.magFilter=T.LinearFilter;kainku.minFilter=T.LinearMipmapLinearFilter
 kainku.generateMipmaps=true;kainku.anisotropy=4;kainku.needsUpdate=true
 return kainku
}
// Colours travel per vertex (square root encoded), so any wardrobe is still one draw call.
// A reflective strip simply glows a little, so lamps need no test of their own.
// `baju` is the live colour of parts marked for tinting: the player's jacket and staff shirts.
export function bahanKain(baju=new T.Color(1,1,1)){
 const m=new T.MeshLambertMaterial()
 m.name='Busana'
 m.onBeforeCompile=s=>{
  s.uniforms.uCorak={value:lembar()};s.uniforms.uBaju={value:baju}
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 warna,motif,corak;varying vec4 vWarna;varying vec3 vMotif,vCorak;varying vec2 vKerut;varying float vTint;`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
vWarna=vec4(warna.rgb*warna.rgb,warna.a);vMotif=motif.rgb*motif.rgb;vTint=motif.a;vCorak=vec3(corak.xy*corak.w/32768.,corak.z);vKerut=vec2(position.x+position.z*.8,position.y);`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform mediump sampler2DArray uCorak;uniform vec3 uBaju;varying vec4 vWarna;varying vec3 vMotif,vCorak;varying vec2 vKerut;varying float vTint;`)
   .replace('#include <color_fragment>',`vec3 pola=texture(uCorak,vec3(vCorak.xy,floor(vCorak.z+.5))).rgb;
vec3 kain=mix(vTint>.5?uBaju:vWarna.rgb,vMotif,pola.r);
kain=mix(kain,kain*.30,pola.b);
float kerut=mix(1.,texture(uCorak,vec3(vKerut*1.6,${corak.kerut}.)).g*1.992,step(vCorak.z,${corak.beludru}.-.5));
diffuseColor.rgb*=kain*(pola.g*1.992)*vWarna.a*kerut;
if(vTint>.2&&vTint<.5)totalEmissiveRadiance+=kain*.34;`)
 }
 return m
}
