import {expression} from './expression.js'
import * as T from 'three'

// Rigid bone attachments suit segmented PSX meshes and the game's IK solvers.
export function bone(parent,name,x=0,y=0,z=0){
 const b=new T.Bone()
 b.name=name;b.position.set(x,y,z);parent.add(b)
 return b
}
const cache=new Map()
export function portrait(style=0){
 style=Math.abs(style)%8
 if(cache.has(style))return cache.get(style)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=32
 const c=canvas.getContext('2d')
 const paint=(color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const [base,light,shadow,shade]=[
 ['#c88456','#e8a876','#ac6044','#844432'],
 ['#ac6748','#d28a60','#944d36','#71352a'],
 ['#d58e67','#efb486','#ba6e4d','#9a503c'],
 ['#b87250','#dd946c','#9b5139','#793a2d']
 ][style%4]
 const ink='#281b21',lip=style%2?'#813931':'#873f37'
 paint(base,0,0,32,32)
 paint(shadow,0,0,32,6);paint(shadow,0,26,32,6)
 paint(shade,0,30,32,2);paint(light,9,6,13,2)
 for(const s of [-1,1]){
  const rect=(col,x,y,w=1,h=1)=>paint(col,s<0?x:32-x-w,y,w,h)
  rect(shadow,0,0,4,32);rect(shade,0,0,2,32)
  rect(shadow,4,20,2,7);rect(shadow,6,23,2,5)
  rect(light,6,17,6);rect('#be704e',7,18,4,1)
  const brow=style%3===0?10:9
  rect(ink,7,brow,6,2);rect(shade,6,brow+1);rect(ink,12,brow+1,2)
  rect(shadow,6,12,8);rect(ink,7,13,6)
  rect('#ffe8cc',7,14,6,2);rect('#52342c',9,14,3,2)
  rect(ink,10,13,2,3);rect('#fff8dc',10,14)
  rect(shade,8,16,4);rect(shadow,6,15)
  rect(shade,13,20,2);rect(light,14,18)
  rect(lip,11,22+(style%2),2)
  if(style===3||style===6){
   rect('#40333a',5,12,10);rect('#40333a',5,13,1,4);rect('#40333a',14,13,1,4)
   rect('#40333a',6,17,8);rect('#eac49b',7,13,2)
  }
  if(style===1||style===5){rect('#51302a',11,21,5);rect('#51302a',10,22,3)}
 }
 paint(light,15,14,2,6);paint(shadow,17,16,1,3)
 paint(shadow,15,21,2);paint(lip,12,23,8);paint(light,14,24,4)
 paint(base,11,26,10,2);paint(light,14,26,4)
 if(style===3||style===6)paint(ink,15,13,2)
 // 6 moods by 3 eyelid positions and 4 mouth shapes. The 2 px gutter
 // prevents texture bleed while the camera moves between mip levels.
 const atlas=document.createElement('canvas')
 atlas.width=12*36;atlas.height=6*36
 const brush=atlas.getContext('2d'),original=c.getImageData(0,0,32,32)
 for(let mood=0;mood<6;mood++)for(let lid=0;lid<3;lid++)for(let mouth=0;mouth<4;mouth++){
  c.putImageData(original,0,0)
  for(const side of [-1,1]){
   const r=(color,x,y,w=1,h=1)=>paint(color,side<0?x:32-x-w,y,w,h)
   r(base,6,8,8,4)
   const y=[9,9,9,8,10,10][mood]
   r(ink,7,y,5,2);r(ink,12,y+(mood===2?1:mood===4?-2:0),2,2)
   r(shade,6,y+1)
   if(mood===1)r('#d47960',7,18,4,1)
   const close=lid||Number(mood===5)
   r(base,6,12,8,5)
   if(close===2){
    r(ink,7,15,6);r(shade,8,16,4)
   }else{
    const top=close?14:mood===3?12:13
    r(ink,7,top,6)
    r('#fff1d7',7,top+1,6,15-top)
    r(ink,9,top+1,3,15-top);r(shade,8,16,4)
    if(!close)r('#fffaf0',10,top+1)
   }
   if(style===3||style===6){
    r('#40333a',5,12,10);r('#40333a',5,13,1,4);r('#40333a',14,13,1,4)
    r('#40333a',6,17,8);r('#eac49b',7,13,2)
   }
  }
  paint(base,10,22,12,5)
  if(style===1||style===5){paint('#51302a',10,22,2);paint('#51302a',20,22,2)}
  if(mouth===3||(!mouth&&mood===3)){
   paint(lip,14,22,4,4);paint(ink,15,23,2,2)
  }else if(mouth){
   paint(lip,12,22,8,mouth===2?5:3)
   paint(ink,12,23,8,mouth===2?3:1);paint('#ffead0',13,22,6)
   if(mouth===2)paint('#e78b78',14,25,4)
  }else{
   const smile=mood===1,down=mood===4||mood===5
   paint(lip,12,smile?24:23,8)
   for(const x of [11,20])if(smile||down)paint(lip,x,smile?22:24,1,2)
   paint(light,14,smile?25:24,4)
  }
  const x=(lid*4+mouth)*36,y=mood*36
  brush.fillStyle=shade;brush.fillRect(x,y,36,36)
  brush.drawImage(canvas,x+2,y+2)
 }
 const map=new T.CanvasTexture(atlas)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapNearestFilter
 const mat=new T.MeshLambertMaterial({map})
 const geo=new T.BufferGeometry(),pos=[],uv=[],idx=[]
 // Front half of an octagonal skull. UVs stay frontal around eyes and lips.
 const rows=[[-.151,.54,.75],[-.104,.83,.93],[-.034,1,1],[.064,.98,.99],[.134,.86,.85],[.163,.46,.46]]
 for(const [y,r,f] of rows){
  for(const [x,z] of [[-1,-.12],[-.87,.59],[-.58,.89],[0,1],[.58,.89],[.87,.59],[1,-.12]]){
   pos.push(x*.127*r,y,z*.136*f)
   uv.push(.5+x*.5,(y+.151)/.314)
  }
 }
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<6;i++){
  const a=j*7+i
  idx.push(a,a+1,a+7,a+1,a+8,a+7)
 }
 for(let j=0;j<rows.length;j++){
  const [y,r,f]=rows[j]
  for(const [x,z] of [[1,-.12],[.66,-.78],[0,-1],[-.66,-.78],[-1,-.12]]){
   pos.push(x*.127*r,y,z*.136*f);uv.push(.06,.42)
  }
  if(j)for(let i=0;i<4;i++){
   const a=42+(j-1)*5+i
   idx.push(a,a+1,a+5,a+1,a+6,a+5)
  }
 }
 for(const rim of [[0,1,2,3,4,5,6,43,44,45],[35,36,37,38,39,40,41,68,69,70].reverse()]){
  for(let i=2;i<rim.length;i++)idx.push(rim[0],rim[i-1],rim[i])
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 const tiles=Array.from({length:72},(_,i)=>{
  const frame=new T.BufferGeometry()
  frame.setIndex(geo.index)
  for(const key of ['position','normal'])frame.setAttribute(key,geo.attributes[key])
  frame.setAttribute('uv',new T.Float32BufferAttribute(uv.map((v,j)=>j%2?
   1-(Math.floor(i/12)*36+2+(1-v)*32)/atlas.height:
   ((i%12)*36+2+v*32)/atlas.width),2))
  return frame
 })
 const result={geo:tiles[0],mat,tiles}
 cache.set(style,result)
 return result
}
export function face(head,style,size=1){
 const {geo,mat,tiles}=portrait(style)
 const m=new T.Mesh(geo,mat)
 head.express=expression(m,tiles)
 m.name='Wajah · PSX';m.scale.setScalar(size);head.add(m)
 return m
}
