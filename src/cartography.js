import {data} from './geo.js'
import {roofs} from './tapak.js'
import {coastContour,villageOutline} from './coast.js'
import {local} from './registry-ui.js'

function pathOf(p,closed=false){
 const path=new Path2D()
 for(const [x,z] of p)path.lineTo(x,z)
 if(closed)path.closePath()
 return path
}
const land=pathOf(villageOutline,true),shore=pathOf(coastContour,true)
const palette={wood:'#44795d',scrub:'#508365',orchard:'#608b57',farmland:'#83a15e',meadow:'#90a960',residential:'#628877',water:'#277d94',aquaculture:'#277d94',parking:'#89958c',cemetery:'#64865a',industrial:'#6a8176'}
function features(list){
 return list.map(([,type,p])=>{
  const x=p.map(q=>q[0]),z=p.map(q=>q[1])
  return {type,path:pathOf(p),l:Math.min(...x),r:Math.max(...x),t:Math.min(...z),b:Math.max(...z)}
 })
}
const areas=features(data.areas),houses=features(roofs.map(([i,p])=>[i,'roof',[...p,p[0]]])),roads=features(data.ways)
const widths={tertiary:6.5,residential:4.3,unclassified:4.4,service:3,living_street:3.2,stream:3,river:6}
const pi=Math.PI
export function paint({canvas,center,scale,position,yaw,points,trail,goal,records,mini=false}){
 const c=canvas.getContext('2d')
 const pixel=mini?2:Math.min(devicePixelRatio,2),w=mini?180:canvas.clientWidth,h=mini?180:canvas.clientHeight
 if(w<1||h<1)return []
 if(canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel)){
  canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel)
 }
 const turn=mini?yaw:0,co=Math.cos(turn),si=Math.sin(turn)
 const project=p=>{
  const a=(p.x-center.x)*scale,b=(p.z-center.z)*scale
  return [w/2+a*co-b*si,h/2+a*si+b*co]
 }
 c.setTransform(pixel,0,0,pixel,0,0)
 c.fillStyle='#155567';c.fillRect(0,0,w,h)
 c.save();c.translate(w/2,h/2);c.rotate(turn);c.scale(scale,scale);c.translate(-center.x,-center.z)
 c.lineJoin=c.lineCap='round'
 const stroke=(p,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke(p)}
 const fill=(p,color)=>{c.fillStyle=color;c.fill(p)}
 stroke(shore,'#1d6875',64);stroke(shore,'#39958f',26);stroke(shore,'#ead8a1',7)
 fill(shore,'#20533f');fill(land,'#567e54')
 stroke(pathOf([[1804,-1780],[1902,-1780]]),'#c4b28b',Math.max(2.7,1.2/scale))
 c.save();c.clip(land)
 const radius=Math.hypot(w,h)/2/scale+10
 const seen=q=>q.l<center.x+radius&&q.r>center.x-radius&&q.t<center.z+radius&&q.b>center.z-radius
 for(const q of areas)if(seen(q))fill(q.path,palette[q.type]||'#729368')
 if(scale>.28)for(const q of houses)if(seen(q)){
  fill(q.path,'#b4b99a')
  if(scale>1.3)stroke(q.path,'#4c685c',.45)
 }
 const visible=roads.filter(q=>seen(q))
 for(const q of visible){
  if(['stream','river'].includes(q.type))stroke(q.path,'#6bc2c4',Math.max(widths[q.type],1.8/scale))
  else stroke(q.path,'#3d6155',Math.max(widths[q.type]||2,1.25/scale)+1.3/scale)
 }
 for(const q of visible){
  if(['stream','river'].includes(q.type))continue
  const main=q.type==='tertiary'
  stroke(q.path,main?'#fff6d6':widths[q.type]?'#dfdfc7':'#bfceb5',Math.max(widths[q.type]||2,(main?2.65:1.2)/scale))
 }
 c.restore()
 for(const row of records){
  if(row.status==='Ditolak')continue
  const p=local(row);c.fillStyle='#4bffd4';c.fillRect(p.x-2,p.z-2,4,4)
 }
 if(trail?.length){
  const path=pathOf(trail.map(p=>[p.x,p.z]))
  stroke(path,'#273c2f',7/scale);stroke(path,'#ffdb2c',4.2/scale)
  const walk=trail.findIndex(p=>p.lastWalk)
  if(walk>0){
   c.setLineDash([4/scale,5/scale])
   stroke(pathOf(trail.slice(walk-1).map(p=>[p.x,p.z])),'#294133',4.5/scale);c.setLineDash([])
  }
 }
 c.restore()
 const labels=[],pins=[],font='600 12px Jakarta, sans-serif'
 function dot(x,y,r,color,border='#fff8df',width=1.6){
  c.beginPath();c.arc(x,y,r,0,pi*2);c.fillStyle=color;c.fill()
  c.strokeStyle=border;c.lineWidth=width;c.stroke()
 }
 c.lineJoin='round';c.textBaseline='middle'
 for(const p of points){
  const [x,y]=project(p)
  if(x<0||x>w||y<0||y>h||p===goal)continue
  if(pins.some(q=>Math.hypot(q.x-x,q.y-y)<(mini?12:21)))continue
  const site=!p.group||p.parking
  pins.push({x,y,p})
  if(mini){dot(x,y,site?4:2.7,p.parking?'#0199e6':site?'#1b4436':'#f8eccc');continue}
  if(site){
   dot(x,y,9,p.parking?'#0e689e':'#113c32')
   c.font='bold 11px Arial';c.fillStyle='#fff5bd';c.textAlign='center';c.fillText(p.parking?'P':p.title[0],x,y+.7)
  }else dot(x,y,4,'#173b33')
  c.font=font
  const title=p.short||p.title,l=c.measureText(title).width
  const left=x+13+l<w-(y<203?62:5)?x+13:x-13-l
  if(left<4||y<15||y>h-13||labels.some(q=>Math.abs(q.y-y)<21&&q.right>left-8&&q.left<left+l+8))continue
  labels.push({left,right:left+l,y})
  c.textAlign='left';c.strokeStyle='#123931';c.lineWidth=3.7;c.strokeText(title,left,y)
  c.fillStyle='#fffdec';c.fillText(title,left,y)
 }
 if(goal){
  const [x,y]=project(goal)
  dot(x,y,mini?7:10,'#ffdf27','#112e24',2.8);dot(x,y,3,'#1c352a','#1c352a')
 }
 const [ax,ay]=project(position)
 c.save();c.translate(ax,ay);c.rotate(turn-yaw)
 dot(0,0,mini?13:12,'#0a362e','#fcfff1',2)
 c.lineJoin=c.lineCap='round';c.beginPath();c.moveTo(-6,4);c.lineTo(0,-5);c.lineTo(6,4)
 c.strokeStyle='#fff';c.lineWidth=3.4;c.stroke();c.restore()
 if(mini){
  const x=w/2+Math.sin(yaw)*73,y=h/2-Math.cos(yaw)*73
  dot(x,y,11,'#0c2c27','#f4efd6',1);c.font='bold 13px Arial';c.textAlign='center';c.fillStyle='#fff';c.fillText('U',x,y+1)
 }
 return pins
}
