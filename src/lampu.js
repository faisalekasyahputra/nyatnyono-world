import {T,scene,animate,lanterns} from './kit.js'
import {lotIndex,distanceTo,hash} from './tapak.js'
import {groundAt} from './medan.js'
import {strips,nearestStreet,crowds} from './roadside.js'
import {clearanceAt} from './lebar.js'
import {warm} from './geo.js'

// Street lamps on the verge, lit between dusk and dawn. The light itself is a
// soft pool on the tarmac and a halo at the lamp, so hundreds of lamps cost two
// draw calls and no real light sources.
const {floor,min,max,hypot}=Math
export function streetLamps({keep=()=>true,occupied,trunk}){
 const spots=[]
 const cells=new Map(),key=(x,z)=>floor(x/24)*100003+floor(z/24)
 const crowded=(x,z,r)=>{
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of cells.get(key(x+24*i,z+24*j))||[])if(hypot(p.x-x,p.z-z)<r)return true
  return false
 }
 const ways=new Map()
 for(const s of strips)if(s.half>=1.5&&s.type!=='service'||s.main){
  if(!ways.has(s.id))ways.set(s.id,[])
  ways.get(s.id).push(s)
 }
 for(const [id,parts] of ways){
  const main=parts[0].type==='tertiary',pitch=main?34:42
  let next=pitch*(.35+(hash(id)%30)/100),side=hash(id)%2?1:-1
  for(const s of parts){
   for(;next<s.length;next+=pitch){
    const cx=s.x+s.dx*next,cz=s.z+s.dz*next
    // Lamps belong to inhabited streets and to the main road.
    if(!keep(cx,cz)||!main&&!lotIndex.at(cx,cz,18).length)continue
    let placed=false
    for(const k of [side,-side])for(const slide of [0,2,-2,4,-4]){
     // Long coaches swing out over the kerb of the main road in tight bends.
     const o=k*(main?clearanceAt(s.half*2)+.5:s.half+.62),x=cx+s.dx*slide+s.dz*o,z=cz+s.dz*slide-s.dx*o
     if(placed||crowded(x,z,20))continue
     const road=nearestStreet(x,z,3)
     if(road&&road.gap<.45||crowds(x,z,.45)||occupied(x,z,.55)||lotIndex.at(x,z,.8).some(r=>distanceTo(r,x,z)<.55))continue
     const lamp={x,z,y:groundAt(x,z)??0,yaw:Math.atan2(-s.dz*k,s.dx*k)}
     lamp.lx=x+Math.sin(lamp.yaw)*1.55;lamp.lz=z+Math.cos(lamp.yaw)*1.55
     spots.push(lamp);placed=true
     const c=key(x,z)
     if(!cells.has(c))cells.set(c,[])
     cells.get(c).push(lamp)
     trunk?.(x,z,.09)
    }
    side=-side
   }
   next-=s.length
  }
 }
 // Lamps which already stand at the office, the terminal and the shrine road.
 for(const l of lanterns){
  spots.push({x:l.x,z:l.z,lx:l.x,lz:l.z,y:groundAt(l.x,l.z)??l.y-4,top:l.y,pool:l.pool,bare:true})
  if(l.post)trunk?.(l.post.x,l.post.z,.09)
 }
 // One merged post: tapered pole, arm and shade.
 const parts=[[new T.CylinderGeometry(.045,.075,4.9,6),0,2.35,0,0x5d6a66],[new T.BoxGeometry(.05,.05,1.6),0,4.74,.78,0x5d6a66],[new T.BoxGeometry(.24,.09,.5),0,4.72,1.52,0x39443f]]
 const pos=[],nor=[],col=[],idx=[]
 for(const [g,x,y,z,c] of parts){
  const k=pos.length/3,p=g.attributes.position,n=g.attributes.normal,tint=new T.Color(c)
  for(let i=0;i<p.count;i++){pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(tint.r,tint.g,tint.b)}
  for(let i=0;i<g.index.count;i++)idx.push(g.index.getX(i)+k)
 }
 const post=new T.BufferGeometry()
 post.setIndex(idx);post.setAttribute('position',new T.Float32BufferAttribute(pos,3));post.setAttribute('normal',new T.Float32BufferAttribute(nor,3));post.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const posts=new T.InstancedMesh(post,new T.MeshLambertMaterial({vertexColors:true}),max(1,spots.length))
 posts.name='Tiang lampu';posts.castShadow=true;posts.receiveShadow=true;posts.count=0;posts.frustumCulled=false
 // Pool of light, draped over the ground in a small grid so it follows slopes.
 const halo=new T.BufferGeometry(),glow=new T.BufferGeometry()
 const hp=[],gp=[],gu=[],gi=[],N=6,R=6.4
 for(const s of spots){
  hp.push(s.lx,s.top??s.y+4.66,s.lz)
  if(s.pool===false)continue
  const k=gp.length/3
  for(let b=0;b<=N;b++)for(let a=0;a<=N;a++){
   const x=s.lx+(a/N*2-1)*R,z=s.lz+(b/N*2-1)*R
   gp.push(x,(groundAt(x,z)??s.y)+.06,z);gu.push(a/N*2-1,b/N*2-1)
  }
  for(let b=0;b<N;b++)for(let a=0;a<N;a++){const q=k+b*(N+1)+a;gi.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}
 }
 halo.setAttribute('position',new T.Float32BufferAttribute(hp,3))
 glow.setIndex(gi);glow.setAttribute('position',new T.Float32BufferAttribute(gp,3));glow.setAttribute('spread',new T.Float32BufferAttribute(gu,2))
 const shared={transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{warm}}
 const pools=new T.Mesh(glow,new T.ShaderMaterial({...shared,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:'attribute vec2 spread;varying vec2 v;varying float d;void main(){v=spread;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform float warm;varying vec2 v;varying float d;void main(){float r=dot(v,v);if(r>1.)discard;float a=pow(1.-r,2.2);gl_FragColor=vec4(vec3(1.,.72,.34)*a*.42*smoothstep(.3,.75,warm)*exp(-d*.006),1.);}'}))
 const lights=new T.Points(halo,new T.ShaderMaterial({...shared,
  vertexShader:'varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_PointSize=clamp(1300./max(1.,-p.z),3.,120.);gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform float warm;varying float d;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*5.2)*.9+exp(-r*r*70.)*1.3;gl_FragColor=vec4(vec3(1.,.78,.42)*a*smoothstep(.3,.75,warm)*exp(-d*.0045),1.);}'}))
 pools.name='Cahaya lampu';lights.name='Lampu jalan';pools.renderOrder=2;lights.renderOrder=4
 scene.add(posts,pools,lights)
 const last=new T.Vector3(1e9,0,0),m=new T.Matrix4(),up=new T.Vector3(0,1,0),q=new T.Quaternion(),one=new T.Vector3(1,1,1),at=new T.Vector3()
 animate.push((t,camera)=>{
  pools.visible=lights.visible=warm.value>.28
  if(last.distanceToSquared(camera.position)<144)return
  last.copy(camera.position)
  let n=0
  for(const s of spots)if(!s.bare&&(s.x-last.x)**2+(s.z-last.z)**2<230**2)posts.setMatrixAt(n++,m.compose(at.set(s.x,s.y,s.z),q.setFromAxisAngle(up,s.yaw),one))
  posts.count=n;posts.instanceMatrix.needsUpdate=true
 })
 return spots
}

// Head lamps of the vehicle the player drives, done the way consoles of the
// time did it: a warm cone laid over the road plus a glare at each lamp. A real
// spot light would make every material in the village more expensive.
export function headlamp(){
 const across=8,along=14,far=19,pos=new Float32Array((across+1)*(along+1)*3),cone=[],idx=[]
 for(let j=0;j<=along;j++)for(let i=0;i<=across;i++)cone.push(i/across*2-1,j/along)
 for(let j=0;j<along;j++)for(let i=0;i<across;i++){const k=j*(across+1)+i;idx.push(k,k+1,k+across+1,k+1,k+across+2,k+across+1)}
 const g=new T.BufferGeometry()
 g.setIndex(idx);g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('cone',new T.Float32BufferAttribute(cone,2))
 const power={value:0},look={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{power}}
 const pool=new T.Mesh(g,new T.ShaderMaterial({...look,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
  vertexShader:'attribute vec2 cone;varying vec2 v;void main(){v=cone;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float power;varying vec2 v;void main(){float side=1.-smoothstep(.35,1.,abs(v.x));float reach=smoothstep(0.,.1,v.y)*pow(1.-v.y,1.35);gl_FragColor=vec4(vec3(1.,.87,.6)*side*reach*power*.62,1.);}'}))
 const lamps=new T.BufferGeometry();lamps.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3).setUsage(T.DynamicDrawUsage))
 const glare=new T.Points(lamps,new T.ShaderMaterial({...look,
  vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(330./max(1.,-p.z),4.,90.);gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform float power;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.9,.68)*power*(exp(-r*5.)*.8+exp(-r*r*60.)),1.);}'}))
 pool.name='Sorot lampu';glare.name='Lampu depan';pool.frustumCulled=glare.frustumCulled=false;pool.renderOrder=2;glare.renderOrder=4
 pool.visible=glare.visible=false;scene.add(pool,glare)
 return (vehicle,strength)=>{
  const on=!!vehicle&&strength>.03
  pool.visible=glare.visible=on
  if(!on)return
  power.value=strength
  const c=Math.cos(vehicle.yaw),s=Math.sin(vehicle.yaw),front=vehicle.length*(vehicle.car?.5:.42),wide=vehicle.car?vehicle.width*.42:.12
  let k=0
  for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
   const d=front+.25+j/along*far,w=(i/across*2-1)*(wide+.35+j/along*far*.3)
   const x=vehicle.x+c*w+s*d,z=vehicle.z-s*w+c*d
   pos[k++]=x;pos[k++]=(groundAt(x,z)??vehicle.node.position.y)+.08;pos[k++]=z
  }
  g.attributes.position.needsUpdate=true
  const a=lamps.attributes.position,p=new T.Vector3(),h=vehicle.car?(vehicle.bus||vehicle.truck?.95:.66):.84
  for(const [n,side] of [[0,-1],[1,1]]){p.set(side*wide,h,front+.03).applyQuaternion(vehicle.node.quaternion).add(vehicle.node.position);a.setXYZ(n,p.x,p.y,p.z)}
  a.needsUpdate=true
 }
}
