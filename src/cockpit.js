import {T,V,group,box,mesh,rod,texture,PI} from './kit.js'

// +Z faces the road. A panel faces back toward the driver.
function panel(root,x,y,z,w,h,draw,res=512){
 const map=texture(res,Math.round(res*h/w),draw)
 const m=mesh(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
 m.rotation.y=PI;m.castShadow=m.receiveShadow=false
 return m
}
function meters(c,w,h){
 c.fillStyle='#161f26';c.fillRect(0,0,w,h)
 for(let k=0;k<2;k++){
  c.save();c.translate(w*(k?.745:.255),h*.51)
  const radius=h*.45
  c.fillStyle='#080e17';c.strokeStyle='#708186';c.lineWidth=4
  c.beginPath();c.arc(0,0,radius,0,2*PI);c.fill();c.stroke()
  c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<=32;i++){
   const a=(i/32-.5)*4.4
   const x=Math.sin(a),y=-Math.cos(a)
   c.strokeStyle=i>25?'#ff7046':'#e6ffeb';c.lineWidth=i%4===0?4:1.7
   c.beginPath();c.moveTo(x*radius*.95,y*radius*.95)
   c.lineTo(x*radius*(i%4===0?.8:.88),y*radius*(i%4===0?.8:.88));c.stroke()
   if(i%4===0){
    c.fillStyle=c.strokeStyle;c.font='bold 17px Arial'
    c.fillText(k?i*5:i/4,x*radius*.64,y*radius*.64)
   }
  }
  c.fillStyle='#acebde';c.font='bold 14px Arial'
  c.fillText(k?'km/h':'x 1000',0,radius*.48)
  c.restore()
 }
}
export function cockpit(b){
 const bus=b.bus,[x,y,z]=b.seat,trim=bus?0x384652:0x504b43,dark=0x182128
 const root=group(b.model),console=group(root,0,y+(b.mpv?.103:0),z)
 const back=bus?.69:.602,top=bus?.27:.225
 const width=b.mpv?1.385:bus?1.95:b.truck?b.cabWidth-.13:b.width-.11
 box(console,trim,0,top-.19,back+.155,width,.36,.31)
 box(console,dark,0,top,back+.15,width+.015,.048,.35)
 box(console,0x908e81,0,top-.082,back-.01,width,.017,.019)
 // Seat base, padded backrest, headrest and steering column.
 if(!b.mpv){
  box(console,0x27363d,x,-.162,0,.48,.125,.47)
  box(console,0x25343c,x,.162,-.221,.47,.635,.095).rotation.x=-.115
  box(console,0x33414a,x,.557,-.259,.275,.177,.105)
 }
 box(console,0x171f23,x,top+.005,back-.028,.51,.209,.093)
 box(console,0x273237,x,top+.117,back-.017,.535,.029,.12)
 const cluster=panel(console,x,top+.005,back-.076,.449,.18,meters)
 const needles=[-.1127,.1127].map(dx=>{
  const pivot=group(console,x+dx,cluster.position.y-.002,back-.08)
  box(pivot,new T.MeshBasicMaterial({color:0xff6843}),0,.028,0,.006,.073,.003)
  return pivot
 })
 const center=x+.502
 panel(console,center,top-.112,back-.022,.249,.184,(c,w,h)=>{
  c.fillStyle='#111c23';c.fillRect(0,0,w,h)
  for(const dx of [0,1]){
   c.fillStyle='#080e14';c.fillRect(dx*w*.5+12,8,w*.46,h*.37)
   c.fillStyle='#455258'
   for(let j=0;j<5;j++)c.fillRect(dx*w*.5+14,21+j*25,w*.45,6)
  }
  c.fillStyle='#25463f';c.fillRect(80,h*.51,w-160,66)
  c.textAlign='center';c.fillStyle='#abffcb';c.font='bold 32px monospace'
  c.fillText(bus?'PARIWISATA':'FM  99.5',w/2,h*.63)
  for(let i=0;i<3;i++){
   c.fillStyle='#546066';c.beginPath();c.arc(92+i*164,h*.84,45,0,2*PI);c.fill()
   c.fillStyle='#eee5c3';c.fillRect(89+i*164,h*.84-40,6,28)
  }
 })
 for(const dx of [width*.5-.116,-width*.5+.116]){
  box(console,dark,dx,top-.052,back-.019,.133,.085,.014)
  for(let i=-2;i<=2;i++)box(console,0x657074,dx,top-.052+i*.014,back-.031,.12,.004,.009)
 }
 const r=bus?.218:.185
 const hub=group(console,x,bus?.274:.251,bus?.394:.36)
 hub.rotation.x=bus?.655:.48
 const wheel=group(hub)
 const rim=mesh(wheel,new T.TorusGeometry(r,.019,8,44),0x171c1e)
 const accent=mesh(wheel,new T.TorusGeometry(r-.006,.014,7,44),0x484949,0,0,-.009)
 rim.castShadow=accent.castShadow=false
 rod(console,dark,[x,0,back],[...hub.position],.047)
 for(const a of [-1,1]){
  const spoke=box(wheel,0x272c30,a*r*.56,-.022,0,r*.84,.049,.032)
  spoke.rotation.z=a*.14
  box(wheel,0x8b9296,a*r*.61,-.009,-.017,.06,.006,.004).rotation.z=a*.14
 }
 box(wheel,0x23292b,0,-.085,0,.047,r-.026,.03)
 box(wheel,0x303638,0,-.019,-.024,.151,.107,.056)
 panel(wheel,0,-.01,-.053,.108,.031,(c,w,h)=>{
  c.fillStyle='#303638';c.fillRect(0,0,w,h)
  c.textAlign='center';c.fillStyle='#e9e5d4';c.font='bold 61px Arial'
  c.fillText(bus||b.truck?'BUSSID':b.mpv?b.kind.toUpperCase():'MITSUBISHI',w/2,h*.67)
 },384)
 const hands=[V(),V()],palm=new T.Quaternion()
 function update(steer,speed){
  wheel.rotation.z=-steer*1.87
  palm.copy(hub.quaternion).multiply(wheel.quaternion)
  for(let i=0;i<2;i++){
   const sign=i?1:-1
   hands[i].set(sign*r*.975,r*.22,-.01).applyQuaternion(palm).add(hub.position).add(console.position)
  }
  needles[0].rotation.z=-(2.2-4.4*Math.min(1,Math.abs(speed)*3.6/160))
  needles[1].rotation.z=-(2.2-4.4*Math.min(.92,.11+Math.abs(speed)*.036))
 }
 return {hands,palm,update,root}
}
