import {T,scene,animate} from './kit.js'
import {segments,project,around} from './tapak.js'
import {localRoads,nearestStreet,crowds} from './roadside.js'
import {clearanceAt} from './lebar.js'
import {groundAt,guardAt} from './medan.js'

// Streams as flowing ribbons in their shallow beds. Streets cross on solid
// ground, so the water ends at a low culvert wall on either side of the road.
// Where the map runs a stream along a street, the water keeps clear of the tarmac,
// stays below its banks and tapers off where the bed runs out.
const {hypot,min,max,ceil}=Math
// Parapets stand this far beyond the asphalt. Along the main road two vehicles
// must be able to pass between them.
const kerb=s=>s.main?Math.max(.52,clearanceAt(s.half*2)-s.half+.16):.52
export function streams({keep=()=>true,polygon}){
 const byWay=new Map()
 for(const s of segments)if(s.wet){
  if(!byWay.has(s.id))byWay.set(s.id,[])
  byWay.get(s.id).push(s)
 }
 const pos=[],uv=[],idx=[],wall={pos:[],nor:[],idx:[]}
 function block(x,z,ux,uz,w,d,low,high){
  // Upright box: u runs along the wall, v across it.
  const vx=-uz,vz=ux,at=(a,b,y)=>[x+ux*a+vx*b,y,z+uz*a+vz*b],k=[[-w,-d],[w,-d],[w,d],[-w,d]]
  const face=(p,n)=>{const i=wall.pos.length/3;for(const q of p){wall.pos.push(...q);wall.nor.push(...n)}wall.idx.push(i,i+1,i+2,i,i+2,i+3)}
  k.forEach(([a,b],i)=>{
   const [c,e]=k[(i+1)%4],n=i===0?[-vx,0,-vz]:i===1?[ux,0,uz]:i===2?[vx,0,vz]:[-ux,0,-uz]
   face([at(a,b,low),at(c,e,low),at(c,e,high),at(a,b,high)],n)
  })
  face(k.map(([a,b])=>at(a,b,high)),[0,1,0])
 }
 // Free width on one side, measured from the middle of the stream.
 const width=(x,z,ux,uz,w)=>{
  for(let v=w;v>.6;v-=.2){const r=nearestStreet(x+ux*v,z+uz*v,2);if(!r||r.s.half<=.7||r.gap>kerb(r.s)-.02)return v}
  return 0
 }
 function section(s,t){
  const x=s.x+s.dx*t,z=s.z+s.dz*t,base=groundAt(x,z),road=nearestStreet(x,z,4)
  if(base===null||!keep(x,z)||!!road&&road.s.half>.7&&road.gap<kerb(road.s)+.03||guardAt(x,z)>.5)return null
  const w=s.half*.96,a=width(x,z,-s.dz,s.dx,w),b=width(x,z,s.dz,-s.dx,w)
  if(!a||!b)return null
  const rim=min(groundAt(x-s.dz*(a+.5),z+s.dx*(a+.5))??base,groundAt(x+s.dz*(b+.5),z-s.dx*(b+.5))??base)
  if(rim-base<.13)return null
  return {id:s.id,x,z,dx:s.dx,dz:s.dz,a,b,y:min(base+.4,rim-.06)}
 }
 let bridges=0
 const reaches=[],culverts=[]
 for(const parts of byWay.values()){
  let run=0,reach=null
  for(const s of parts){
   const n=max(1,ceil(s.length/2.2))
   for(let i=reach?1:0;i<=n;i++){
    const c=section(s,s.length*i/n)
    if(c){if(!reach)reaches.push(reach=[]);c.run=run;reach.push(c)}else reach=null
    run+=s.length/n
   }
   // Parapets where this reach passes under a street.
   const mx=(s.x+s.u)/2,mz=(s.z+s.v)/2,near=s.length/2+8
   for(const r of localRoads(mx-near,mx+near,mz-near,mz+near)){
    if(r.half<1.25)continue
    const det=s.dx*r.dz-s.dz*r.dx
    if(Math.abs(det)<.35)continue
    const a=((r.x-s.x)*r.dz-(r.z-s.z)*r.dx)/det,b=((r.x-s.x)*s.dz-(r.z-s.z)*s.dx)/det
    if(a<0||a>s.length||b<0||b>r.length)continue
    const px=s.x+s.dx*a,pz=s.z+s.dz*a,half=min(4.2,s.half/Math.abs(det)+.75)
    if(!keep(px,pz)||guardAt(px,pz)>.05)continue
    let made=false
    for(const side of [-1,1]){
     const o=side*(r.half+kerb(r)),cx=px+r.dz*o,cz=pz-r.dx*o
     // A second street or a house may already use this side.
     let free=true
     for(const q of [-1,0,1]){const g=nearestStreet(cx+r.dx*q*half,cz+r.dz*q*half,2);if(g&&g.gap<.3||crowds(cx+r.dx*q*half,cz+r.dz*q*half))free=false}
     if(!free)continue
     const deck=groundAt(px,pz),low=min(groundAt(cx+r.dz*side,cz-r.dx*side)??deck,deck)-.7
     block(cx,cz,r.dx,r.dz,half,.14,low,deck+.52)
     for(const q of [-1,1])block(cx+r.dx*q*half,cz+r.dz*q*half,r.dx,r.dz,.21,.21,low,deck+.68)
     polygon?.([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[cx+r.dx*u*half+r.dz*v*.16,cz+r.dz*u*half-r.dx*v*.16]))
     made=true;culverts.push([cx,cz])
    }
    if(made)bridges++
   }
  }
 }
 for(const reach of reaches){
  if(reach.length<3)continue
  // Full width at a culvert wall and where another stream carries on, a narrowing
  // tongue where the water just ends.
  const joins=c=>{let yes=false;around(c.x,c.z,3,r=>{if(r.wet&&r.id!==c.id&&project(r,c.x,c.z).d<r.half+.4)yes=true});return yes}
  const open=c=>!culverts.some(([x,z])=>hypot(x-c.x,z-c.z)<c.a+3.4)&&!joins(c),first=open(reach[0]),final=open(reach.at(-1)),length=reach.at(-1).run
  reach.forEach((c,i)=>{
   const f=min(first?(c.run-reach[0].run)/6.5+.06:1,final?(length-c.run)/6.5+.06:1,1),k=pos.length/3
   pos.push(c.x-c.dz*c.a*f,c.y,c.z+c.dx*c.a*f,c.x+c.dz*c.b*f,c.y,c.z-c.dx*c.b*f);uv.push(0,c.run,1,c.run)
   if(i)idx.push(k-2,k-1,k,k-1,k+1,k)
  })
 }
 const flow={value:0}
 const g=new T.BufferGeometry()
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3))
 const water=new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide})
 water.name='Air sungai'
 water.defines={USE_UV:''}
 water.onBeforeCompile=s=>{
  s.uniforms.flow=flow
  s.fragmentShader='uniform float flow;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  // Ripples run downstream, slower and calmer at the banks.
  vec2 p=vec2((vUv.x-.5)*4.4,vUv.y);
  float bank=min(vUv.x,1.-vUv.x)*2.;
  float drift=sin(p.y*.55-flow*.7)*1.1+sin(p.y*1.35-flow*1.3+p.x)*.5;
  float a=sin(p.x*6.3+drift*2.1+flow*.25);
  float b=sin(p.y*.92-flow*1.5+p.x*1.7+sin(p.y*.31)*2.);
  float c=sin(p.x*13.7-drift*3.1-flow*.4)*sin(p.y*2.1-flow*2.3);
  // Thin threads of light, drawn out along the current.
  float glint=(smoothstep(.86,.995,a)*smoothstep(.05,.8,b)+smoothstep(.8,.98,c)*.4)*smoothstep(.08,.55,bank);
  float foam=(1.-smoothstep(.0,.16+.05*sin(p.y*2.3+flow),bank))*.55;
  vec3 deep=mix(vec3(.13,.29,.25),vec3(.07,.21,.22),smoothstep(.1,.9,bank));
  deep+=vec3(.022,.038,.034)*(a*.35+b*.65);
  diffuseColor.rgb=mix(deep,vec3(.62,.74,.69),clamp(glint*.5+foam,0.,1.));
  diffuseColor.a=mix(.62,.88,smoothstep(0.,.45,bank));`)
 }
 water.customProgramCacheKey=()=>'air-sungai'
 const ribbon=new T.Mesh(g,water);ribbon.name='Sungai';ribbon.receiveShadow=true;ribbon.renderOrder=1;scene.add(ribbon)
 const h=new T.BufferGeometry()
 h.setIndex(wall.idx);h.setAttribute('position',new T.Float32BufferAttribute(wall.pos,3));h.setAttribute('normal',new T.Float32BufferAttribute(wall.nor,3))
 const parapet=new T.Mesh(h,new T.MeshLambertMaterial({color:0xc9c2ae,side:T.DoubleSide}))
 parapet.name='Pagar jembatan';parapet.castShadow=parapet.receiveShadow=true;scene.add(parapet)
 animate.push(t=>{flow.value=t%3600})
 return {bridges,length:idx.length/6*2.2,ribbon}
}
