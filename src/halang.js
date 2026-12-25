import {T,V,PI} from './kit.js'
import {elevation} from './geo.js'
import {floor} from './warga.js'
import {coversRoad,crowds} from './roadside.js'
import {footAccess,doorway} from './navigator.js'

// Everything solid in the village. Outlines live in 20 m cells, tree trunks in
// a separate grid of circles. "Soft" outlines stop vehicles, residents and the
// camera, but the player may step onto them: verandas and front steps.
const clamp=T.MathUtils.clamp
export const grid=new Map()
export const cell=x=>Math.floor(x/20),key=(x,z)=>x*1000+z
// "Low" ones, knee to chest high, stop everybody but do not hide the player.
export function polygon(p,soft=false,tag='',low=false){
 const xx=p.map(a=>a[0]),zz=p.map(a=>a[1])
 const left=Math.min(...xx),right=Math.max(...xx),top=Math.min(...zz),bottom=Math.max(...zz)
 const item={left,right,top,bottom,p,soft,tag,low}
 for(let i=cell(left-4);i<=cell(right+4);i++)for(let j=cell(top-4);j<=cell(bottom+4);j++){
  const id=key(i,j)
  if(!grid.has(id))grid.set(id,[])
  grid.get(id).push(item)
 }
}
function post(x,z,r,tag,low){
 const points=[]
 for(let i=0;i<8;i++)points.push([x+Math.sin(PI*.25*i)*r,z+Math.cos(PI*.25*i)*r])
 polygon(points,false,tag,low)
}
const trunks=new Map(),span=6,trunkKey=(i,j)=>i*100003+j
export function trunk(x,z,r){
 const k=trunkKey(Math.floor(x/span),Math.floor(z/span))
 if(!trunks.has(k))trunks.set(k,[])
 trunks.get(k).push(x,z,r)
}
export function trunkAt(x,z,r=.33,least=0){
 const i=Math.floor(x/span),j=Math.floor(z/span)
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
  const list=trunks.get(trunkKey(a,b))
  if(list)for(let k=0;k<list.length;k+=3)if(list[k+2]>=least&&(x-list[k])**2+(z-list[k+1])**2<(r+list[k+2])**2)return true
 }
 return false
}
const describe=m=>{const p=m.getWorldPosition(V());return m.geometry.type+' '+m.scale.toArray().map(v=>v.toFixed(2)).join('x')+' @'+p.toArray().map(v=>v.toFixed(1)).join(' ')}
const outline=m=>[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,z])=>{const v=V(x,0,z).applyMatrix4(m.matrixWorld);return [v.x,v.z]})
// A bench, cart, table or bollard: what reaches above the knee and starts below the chest.
function low(m){
 const round=m.geometry.type==='CylinderGeometry'
 if(!round&&m.geometry.type!=='BoxGeometry'||(round?m.scale.x<.12:Math.max(m.scale.x,m.scale.z)<.3))return
 if(Math.abs(V(0,1,0).transformDirection(m.matrixWorld).y)<.93)return
 const {x,y,z}=m.scale,flat=y<.25
 // Steps, decks and thin rails.
 if(!round&&flat&&(Math.min(x,z)>=.3&&Math.max(x,z)>=1.8||Math.min(x,z)<.15))return
 const p=m.getWorldPosition(V()),base=floor(p.x,p.z)
 if(p.y+y/2<Math.max(base,elevation(p.x,p.z))+.42||p.y-y/2>base+1.1)return
 // What the scenery puts on a road or a footpath stays passable, or nobody gets through.
 const path=footAccess(p)
 if(Math.hypot(path.x-p.x,path.z-p.z)<Math.hypot(x,z)/2+.5||[[p.x,p.z],...outline(m)].some(q=>doorway(...q)||coversRoad(...q,.35)||crowds(...q,.35)))return
 if(round)post(p.x,p.z,m.scale.x,describe(m),true)
 else polygon(outline(m),false,describe(m),true)
}
// Register upright boxes and posts of a hand-built group before it is batched.
export function collect(root){
 root.updateMatrixWorld()
 root.traverse(m=>{
  if(!m.isMesh||m.userData.open)return
  low(m)
  if(m.geometry.type==='CylinderGeometry'&&m.scale.y>=1.45&&m.scale.x>=.048){
   const center=m.getWorldPosition(V()),axis=V(0,1,0).transformDirection(m.matrixWorld)
   if(Math.abs(axis.y)<.93)return
   const base=elevation(center.x,center.z)
   if(center.y-m.scale.y*.5>base+1.25||center.y+m.scale.y*.5<base+.53)return
   const h=(base+.65-center.y)/axis.y
   post(center.x+h*axis.x,center.z+h*axis.z,m.scale.x,describe(m))
   return
  }
  if(m.geometry.type!=='BoxGeometry'||m.scale.y<1.18||Math.max(m.scale.x,m.scale.z)<.7)return
  const pos=m.getWorldPosition(V()),base=elevation(pos.x,pos.z)
  if(pos.y-m.scale.y/2>base+1.55||pos.y+m.scale.y/2<base+.52)return
  polygon(outline(m),false,describe(m))
 })
}
export function obstacle(x,z,r=.33,soft=true,least=0){
 for(const item of grid.get(key(cell(x),cell(z)))||[]){
  const {left,right,top,bottom,p}=item
  if(!soft&&item.soft||least&&item.low||x<left-r||x>right+r||z<top-r||z>bottom+r||right-left<least&&bottom-top<least)continue
  let within=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[j],[c,d]=p[i],u=c-a,v=d-b
   const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
   if((x-a-t*u)**2+(z-b-t*v)**2<=r*r)return item
   if((b>z)!==(d>z)&&x<a+u*(z-b)/v)within=!within
  }
  if(within)return item
 }
 return null
}
export const blocked=(x,z,r=.33,soft=true)=>!!obstacle(x,z,r,soft)||trunkAt(x,z,r)
// What can hide the player from the camera. Posts and slender trunks do not count:
// pulling the camera in for each of them would make it jump all along a street.
export const screens=(x,z,soft=true)=>!!obstacle(x,z,.33,soft,.5)||trunkAt(x,z,.2,.2)
