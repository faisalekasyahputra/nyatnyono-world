import {T,mesh,texture,PI,cos,sin,rod,box} from './kit.js'

// Small, deterministic surface maps. Keep this seed independent of village placement.
let seed=7803
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function grain(c,w,h,scale,streak=1){
 const b=document.createElement('canvas')
 b.width=Math.ceil(w/scale);b.height=Math.ceil(h/(scale*streak))
 const ctx=b.getContext('2d'),d=ctx.createImageData(b.width,b.height)
 for(let i=0;i<d.data.length;i+=4){
 const v=255*rnd()
 d.data.set([v,v,v,255],i)
 }
 ctx.putImageData(d,0,0)
 c.drawImage(b,0,0,w,h)
}
// Damp walls and worn step edges share a layered limewash with different exposure.
export function patina(tint,wear=.7,damp=.8,shade=.12,wide=1){
 const map=texture(512*wide,512,(c,w,h)=>{
 c.fillStyle='#fff';c.fillRect(0,0,w,h)
 for(const [size,a] of [[65,.15],[19,.12],[5,.13],[1,.23]]){
 c.globalAlpha=a*wear;grain(c,w,h,size)
 }
 c.globalAlpha=1
 const shadow=c.createLinearGradient(0,0,0,h)
 shadow.addColorStop(0,'rgba(32,24,18,'+shade+')');shadow.addColorStop(.24,'#2e251b00')
 shadow.addColorStop(.64,'#422b1b00');shadow.addColorStop(.92,'rgba(91,64,40,'+.23*damp+')')
 shadow.addColorStop(1,'rgba(46,44,24,'+.68*damp+')')
 c.fillStyle=shadow;c.fillRect(0,0,w,h)
 for(let i=0;i<390*wide;i++){
 const x=rnd()*w,y=rnd()*h
 c.fillStyle=i%3?'#55392112':'#fff6cd24'
 c.fillRect(x,y,rnd()*3,rnd()*h*.21)
 }
 for(let i=0;i<5700*damp*wide;i++){
 const x=rnd()*w,y=h*(1-rnd()**3*.174*(1+.35*sin(x/28)+.24*sin(x/11)))
 c.fillStyle=['#29301b38','#231e1630','#87845540','#ede0c638'][i%4]
 c.fillRect(x,y,rnd()*5,rnd()*13)
 }
 for(let i=0;i<27*wide*wear;i++){
 let x=rnd()*w,y=rnd()*h
 c.strokeStyle='#39251832';c.lineWidth=.7;c.beginPath();c.moveTo(x,y)
 for(let k=0;k<11;k++)c.lineTo(x+=rnd()*12-5,y+=rnd()*5)
 c.stroke()
 }
 })
 return new T.MeshLambertMaterial({map,color:new T.Color(tint).multiplyScalar(1+wear*.72)})
}

export function ceramic(a,b,n,m){
 return new T.MeshLambertMaterial({map:texture(512,512,(c,w,h)=>{
 c.fillStyle='#756d5f';c.fillRect(0,0,w,h)
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
 const x=i*w/n,y=j*h/m
 c.fillStyle=rnd()>.45?a:b;c.fillRect(x+1,y+1,w/n-1.7,h/m-1.7)
 c.fillStyle='#ffffff60';c.fillRect(x+1,y+1,w/n-2,1)
 }
 c.globalAlpha=.12;grain(c,w,h,2)
 })})
}

const tile=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:texture(512,512,(c,w,h)=>{
 c.fillStyle='#fff';c.fillRect(0,0,w,h)
 for(const size of [20,6,1]){
 c.globalAlpha=size===1?.37:.2;grain(c,w,h,size)
 }
 c.globalAlpha=1
 for(let i=0;i<4800;i++){
 c.fillStyle=i%2?'#fff7bc79':'#37411d55'
 c.fillRect(rnd()*w,rnd()*h,rnd()*3,rnd()*3)
 }
})})
// S-shaped pantiles. Each course laps the next, including a shaded cut edge.
// Use shared vertices along the curved profile but hard normals at the lip.
export function roofPlane(g,center,width,length,dx,dz,rise){
 const n=Math.round(width/.222),rows=Math.round(Math.hypot(length,rise)/.316)
 const pos=[],uv=[],rgb=[],index=[]
 const profile=[0,.003,.024,.043,.047,.035,.007,0,0]
 const palette=[0x8f7763,0x896e5b,0x95765c,0x736456,0x876e5c,0xa08770,0x806d60,0x998372]
 const point=(u,v,lift)=>[center[0]+u*dz+length*dx*v,center[1]+rise*v+lift,center[2]-u*dx+length*dz*v]
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
 const repair=width>10&&j===4&&[10,11,29,30,51,52,76].includes(i)
 const hue=repair?0xc3d4d1:rnd()<.022?0xc27c53:palette[Math.floor(rnd()*8)]
 const tint=new T.Color(hue).multiplyScalar(1.68+.24*sin(1.3+i*.27+j*.3)+rnd()*.34)
 const tip=rnd()*.009,v0=j/rows-tip/length,v1=(j+1)/rows
 const start=pos.length/3
 for(let k=0;k<profile.length;k++){
 const u=((i+k/8)/n-.5)*width,h=profile[k]
 const add=(v,dh,b)=>{
 pos.push(...point(u,v,h+dh));rgb.push(tint.r*b,tint.g*b,tint.b*b)
 uv.push((i+k/8)/3,v*rows/3)
 }
 add(v0,.03,1.16);add(v1,0,.69);add(v0,.03,.37);add(v0,-.016,.19)
 if(k){
 const a=start+(k-1)*4
 index.push(a,a+1,a+4,a+4,a+1,a+5,a+2,a+6,a+3,a+3,a+6,a+7)
 }
 }
 }
 const geo=new T.BufferGeometry()
 for(const [name,buf,dim] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(buf,dim))
 geo.setIndex(index);geo.computeVertexNormals()
 mesh(g,geo,tile)
 const backing=box(g,0x42312a,...point(0,.5,-.057),width-.04,.071,Math.hypot(length,rise))
 backing.rotation.set(-Math.atan2(rise,length),Math.atan2(dx,dz),0,'YXZ')
 if(dx+dz>0){
 const count=Math.ceil(width/.332)
 for(let i=0;i<count;i++){
 const u=(i/count-.5)*width
 rod(g,i%4===0?0x6f5540:0x5d493b,point(u,1,.049),point(u+width/count+.014,1,.049),.097)
 }
 }
}
