import {T,scene,V,group,box,mesh} from './kit.js'

// Share a single low-resolution right-hand mirror between all vehicles.
// Avoid a second shadow pass, and skip frames when the mirror is offscreen.
let buffer,previous,last=-Infinity
const camera=new T.PerspectiveCamera(62,.625,.1,165)
const sky=new T.Color(0xc7e0de)
export function rearView(b){
 buffer??=new T.WebGLRenderTarget(160,256)
 const panel=group(b.model)
 const material=new T.MeshBasicMaterial({map:buffer.texture,side:T.DoubleSide})
 let glass
 if(b.bus||b.truck||b.mpv){
  // The dash-mounted camera display keeps the driver's blind side visible.
  panel.position.set(b.seat[0]-.398,b.eyes[1]-.19,b.seat[2]+.489)
  panel.rotation.y=-.47
  box(panel,0x141b1e,0,0,0,.159,.239,.038)
  glass=mesh(panel,new T.PlaneGeometry(.138,.217),material,0,0,-.022)
 }else{
  const plane=new T.PlaneGeometry()
  const pos=plane.attributes.position
  const corners=[[-.9799,1.4795,1.5783],[-.8722,1.4795,1.6649],
   [-.9358,1.2484,1.508],[-.833,1.2484,1.5946]]
  corners.forEach(([x,y,z],i)=>pos.setXYZ(i,x+.003,y,z-.004))
  glass=mesh(panel,plane,material)
 }
 glass.castShadow=glass.receiveShadow=false
 panel.visible=false
 function draw(renderer,now){
  if(previous===b&&now-last<.095)return
  previous=b;last=now
  const background=scene.background,shadows=renderer.shadowMap.autoUpdate
  const target=renderer.getRenderTarget()
  camera.position.copy(V(-b.width*.5-.29,b.eyes[1],b.doorZ+.24).applyQuaternion(b.node.quaternion).add(b.node.position))
  camera.rotation.set(-.255,.147,0,'YXZ')
  camera.quaternion.premultiply(b.node.quaternion)
  try{
   panel.visible=false;scene.background=sky
   renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(buffer);renderer.render(scene,camera)
  }finally{
   renderer.setRenderTarget(target);renderer.shadowMap.autoUpdate=shadows
   scene.background=background;panel.visible=true
  }
 }
 return {draw,show(pov){panel.visible=pov}}
}
