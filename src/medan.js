import {T} from './kit.js'
import {strips,nearestStreet} from './roadside.js'
import {profile} from './lereng.js'
import {lots,built,segments,project,corners,distanceTo,index} from './tapak.js'

// Village ground on a regular 2 m grid. The survey samples are 30 m apart, so
// they are smoothed first. Streets are then levelled from side to side along
// their own mapped line, and every house gets a level terrace. The plan
// position of the streets never changes. elevation(), collisions, vehicles and
// the rendered mesh all read this one grid, using the same triangles.
const {min,max,abs,floor,ceil,round,hypot,sqrt}=Math
export const step=2,left=-1770,top=-2150,columns=1861,rows=1561
export const right=left+step*(columns-1),bottom=top+step*(rows-1)
const count=columns*rows
export const heights=new Float32Array(count)
const smooth=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

export function groundAt(x,z){
 const u=(x-left)/step,v=(z-top)/step,i=floor(u),j=floor(v)
 if(!(i>=0&&j>=0&&i<columns-1&&j<rows-1))return null
 const a=u-i,b=v-j,k=j*columns+i,B=heights[k+1],D=heights[k+columns]
 return a+b<1?heights[k]*(1-a-b)+B*a+D*b:heights[k+columns+1]*(a+b-1)+B*(1-b)+D*(1-a)
}

// Uniform cubic B-spline through the survey posts, evaluated one axis at a
// time. The outer ring eases back to the plain survey triangles.
function survey({post,spacing,originX,originZ,size}){
 const per=spacing/step,weights=[]
 for(let s=0;s<per;s++){
  const t=s/per
  weights.push([(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6])
 }
 const i0=round((left-originX)/spacing),j0=round((top-originZ)/spacing)
 const across=ceil((rows-1)/per)+3,lines=[]
 const at=(i,j)=>post(min(size-1,max(0,i)),min(size-1,max(0,j)))
 for(let j=0;j<=across;j++){
  const line=new Float32Array(columns)
  for(let x=0;x<columns;x++){
   const i=i0+floor(x/per),w=weights[x%per]
   line[x]=w[0]*at(i-1,j0+j-1)+w[1]*at(i,j0+j-1)+w[2]*at(i+1,j0+j-1)+w[3]*at(i+2,j0+j-1)
  }
  lines.push(line)
 }
 for(let z=0;z<rows;z++){
  const j=floor(z/per),w=weights[z%per],[a,b,c,d]=[lines[j],lines[j+1],lines[j+2],lines[min(across,j+3)]]
  for(let x=0;x<columns;x++)heights[z*columns+x]=w[0]*a[x]+w[1]*b[x]+w[2]*c[x]+w[3]*d[x]
 }
}
// Visit every grid post within r metres of a box.
function within(l,t,r,b,fn){
 for(let j=max(0,ceil((t-top)/step)),J=min(rows-1,floor((b-top)/step));j<=J;j++)
  for(let i=max(0,ceil((l-left)/step)),I=min(columns-1,floor((r-left)/step));i<=I;i++)
   fn(j*columns+i,left+i*step,top+j*step)
}

export const terrace=.34
// How strongly a hand-levelled site holds the ground here, 0 to 1.
let guard
export function guardAt(x,z){
 const i=round((x-left)/step),j=round((z-top)/step)
 return guard&&i>=0&&j>=0&&i<columns&&j<rows?guard[j*columns+i]/255:0
}
// Roads with a smooth profile of their own. Each is a line of points with a
// half width, and takes the place of the mapped ways it follows. The hill is
// lifted or lowered with the road and is itself again reach metres further out.
// A line with only is a trial: it just settles the height of that one point.
const reach=45
function carry(lines,base,sample){
 const total=new Float32Array(count),lift=new Float32Array(count),pull=new Float32Array(count),near=new Float32Array(count),change=new Float32Array(count)
 const known=new Map(),key=([x,z])=>x.toFixed(2)+','+z.toFixed(2),done=[]
 for(const line of lines){
  const posts=[],pinned=[]
  for(let i=1;i<line.points.length;i++){
   const [x,z]=line.points[i-1],[u,v]=line.points[i],n=max(1,round(hypot(u-x,v-z)/step))
   for(let k=i>1?1:0;k<=n;k++)posts.push([x+(u-x)*k/n,z+(v-z)*k/n])
  }
  const raw=posts.map(([x,z])=>sample(x,z))
  // Hand-levelled ground and roads which are done already stay as they are.
  const weight=posts.map(([x,z],i)=>{
   if(known.has(key([x,z]))){raw[i]=known.get(key([x,z]));return 1e5}
   // A side road starts level with the road it leaves, over its full width.
   for(const s of done){
    if(abs(s.x-x)+abs(s.z-z)>12)continue
    const p=project(s,x,z)
    if(p.d<s.half+.6){raw[i]=s.a+(s.b-s.a)*p.t/s.length;return 1e5}
   }
   return 1+3000*smooth(guardAt(x,z),.75,1)
  })
  const level=profile(raw,weight,{step})
  if(line.only){known.set(key(line.only),level[posts.findIndex(p=>key(p)===key(line.only))]);continue}
  let along=0
  line.parts=posts.slice(1).map(([u,v],i)=>{
   const [x,z]=posts[i],length=hypot(u-x,v-z)||1e-6,part={x,z,u,v,length,dx:(u-x)/length,dz:(v-z)/length,a:level[i],b:level[i+1],half:line.half(along+length/2)}
   along+=length
   return part
  })
  done.push(...line.parts)
  near.fill(reach)
  for(const [i,s] of line.parts.entries())within(min(s.x,s.u)-reach,min(s.z,s.v)-reach,max(s.x,s.u)+reach,max(s.z,s.v)+reach,(k,x,z)=>{
   const p=project(s,x,z)
   if(p.d>=near[k])return
   const t=p.t/s.length
   near[k]=p.d;change[k]=(level[i]-raw[i])*(1-t)+(level[i+1]-raw[i+1])*t
  })
  for(let k=0;k<count;k++)if(near[k]<reach){
   const q=1/(1+near[k]**2)**2
   total[k]+=q;lift[k]+=q*change[k];pull[k]=max(pull[k],1-smooth(near[k],6,reach))
  }
 }
 for(let k=0;k<count;k++)if(total[k]>0)base[k]+=lift[k]/total[k]*pull[k]*(1-guard[k]/255)
}
export function shape({post,spacing,originX,originZ,size,plain,grade,zones,lines=[],banks=[]}){
 survey({post,spacing,originX,originZ,size})
 // Meet the untouched survey mesh at the outer border.
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const edge=min(i,j,columns-1-i,rows-1-j)
  if(edge>=30)continue
  const k=j*columns+i,f=smooth(edge,0,30)
  heights[k]=plain(left+i*step,top+j*step)*(1-f)+heights[k]*f
 }
 // Hand-levelled sites keep their surveyed landings.
 guard=new Uint8Array(count)
 const seen=new Uint8Array(count)
 for(const [l,t,r,b] of zones)within(l,t,r,b,(k,x,z)=>{
  if(seen[k])return
  seen[k]=1
  const {y,hold}=grade(x,z,heights[k])
  heights[k]=y;guard[k]=round(hold*255)
 })
 const base=heights.slice()
 const sample=(x,z)=>{
  const u=min(columns-1.001,max(0,(x-left)/step)),v=min(rows-1.001,max(0,(z-top)/step))
  const i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*columns+i
  return (1-b)*((1-a)*base[k]+a*base[k+1])+b*((1-a)*base[k+columns]+a*base[k+columns+1])
 }
 carry(lines,base,sample)
 heights.set(base)
 const total=new Float32Array(count),level=new Float32Array(count),street=new Float32Array(count),firm=new Float32Array(count)
 const own=new Set(lines.flatMap(l=>l.ways||[]))
 // Posts are 2 m apart. Hold the level past the kerb, so the tarmac itself
 // never belongs to a triangle which already climbs the bank. The nearest
 // piece of road counts most, otherwise a slope turns into a flight of steps.
 function pave(s,height,rank){
  const inner=s.half+(s.half>1?1.45:.8),fall=s.main||s.half>2.4?6:4.4,R=inner+fall
  within(min(s.x,s.u)-R,min(s.z,s.v)-R,max(s.x,s.u)+R,max(s.z,s.v)+R,(k,x,z)=>{
   const p=project(s,x,z)
   if(p.d>=R)return
   const w=1-smooth(p.d,inner,R),q=w*w*w/(.5+p.d*p.d)**2*(rank?1+rank*(1-smooth(p.d,s.half+.5,s.half+4)):1)
   total[k]+=q;level[k]+=q*height(p)
   if(w>street[k])street[k]=w
   if(rank&&w>firm[k])firm[k]=w
  })
 }
 for(const s of strips)if(!s.main&&!own.has(s.id))pave(s,p=>sample(p.x,p.z))
 // Through roads stay level from side to side where a lane joins them.
 for(const l of lines)for(const s of l.parts||[])pave(s,p=>s.a+(s.b-s.a)*p.t/s.length,l.rank||60)
 for(let k=0;k<count;k++)if(total[k]>0){
  const held=guard[k]/255,t=max(street[k]*(1-held),firm[k]*(1-smooth(held,.7,1)))
  heights[k]+=(level[k]/total[k]-heights[k])*t
 }
 for(const {at,from,to,side,foot,rise,crest,back} of banks)raise(at,from,to,side,foot,rise,crest,back)
 // Streams are levelled crosswise too, otherwise a bed along a hillside has no
 // lower bank. Then the shallow bed is dug. Streets cross it on solid ground.
 const damp=new Float32Array(count),bed=new Float32Array(count)
 total.fill(0);level.fill(0)
 for(const s of segments){
  if(!s.wet)continue
  const inner=s.half+.9,R=inner+3.6
  within(min(s.x,s.u)-R,min(s.z,s.v)-R,max(s.x,s.u)+R,max(s.z,s.v)+R,(k,x,z)=>{
   const p=project(s,x,z)
   if(p.d>=R)return
   const w=1-smooth(p.d,inner,R),q=w*w*w
   total[k]+=q;level[k]+=q*sample(p.x,p.z)
   if(w>damp[k])damp[k]=w
   bed[k]=max(bed[k],1-smooth(p.d,s.half-1.1,s.half+1.7))
  })
 }
 for(let k=0;k<count;k++)if(total[k]>0){
  const free=(1-smooth(street[k],.35,.9))*(1-guard[k]/255)
  heights[k]+=((level[k]/total[k]-heights[k])*damp[k]-.95*bed[k])*free
 }
 terraces(street)
}

// A cut slope beside the road which the 30 m survey cannot show. Posts closer
// than foot stay at road level: a wall stands there, see tepi.js.
function raise(at,from,to,side,foot,rise,crest,back){
 const seen=new Map()
 for(let s=from;s<=to;s+=.5){
  const c=at(s),ends=min(smooth(s,from,from+8),1-smooth(s,to-8,to)),road=groundAt(c.x,c.z)
  within(c.x-back,c.z-back,c.x+back,c.z+back,(k,x,z)=>{
   const along=(x-c.x)*c.dx+(z-c.z)*c.dz,across=side*((z-c.z)*c.dx-(x-c.x)*c.dz)
   if(abs(along)>.6||across<foot||across>=back)return
   const top=road+rise*ends-(1-ends)*3,ground=heights[k]
   const want=ground+max(0,top-ground)*(1-smooth(across,crest,back))
   if(!(seen.get(k)>=want))seen.set(k,want)
  })
 }
 for(const [k,y] of seen)heights[k]=max(heights[k],y)
}

// Highest ground a wall can touch without showing above the floor.
const slack=d=>.05+.55/max(.2,2.83-d)
function terraces(street){
 const plots=[...lots,...built]
 const locked=k=>street[k]>.94||guard[k]>96
 for(const r of plots){
  // Natural level under the house, then ease towards the level of the street.
  let sum=0
  for(const a of [-.4,-.13,.13,.4])for(const b of [-.4,-.13,.13,.4])
   sum+=groundAt(r.x+r.nz*a*r.w+r.nx*b*r.d,r.z-r.nx*a*r.w+r.nz*b*r.d)
  const mean=sum/16
  const f=r.d/2+1.6,fx=r.x+r.nx*f,fz=r.z+r.nz*f,front=groundAt(fx,fz)
  // Beside a street the house belongs to the street, further back to the hill.
  const road=nearestStreet(fx,fz,12),near=road?1-smooth(max(0,road.gap),1.5,11):0
  r.mean=mean;r.lift=mean+(front-mean)*(.45+.45*near)
  r.least=mean-1.7;r.most=mean+1.6
  const h=hypot(r.w,r.d)/2+3
  within(r.x-h,r.z-h,r.x+h,r.z+h,(k,x,z)=>{
   if(!locked(k))return
   const d=distanceTo(r,x,z)
   if(d<2.83)r.least=max(r.least,heights[k]-slack(d))
  })
  r.level=max(r.least,min(r.most,r.lift))
 }
 // Neighbours settle towards a common terrace, so a row of houses steps down
 // the hill in small stages instead of a few tall walls.
 const near=index(plots),pairs=plots.map(r=>near.near(r,3.2).map(o=>[o,1/(1+hypot(o.x-r.x,o.z-r.z)*.1)]))
 for(let pass=0;pass<6;pass++)plots.forEach((r,i)=>{
  if(!pairs[i].length)return
  let sum=0,weight=0
  for(const [o,w] of pairs[i]){sum+=o.level*w;weight+=w}
  r.level=max(r.least,min(r.most,r.lift*.46+sum/weight*.54))
 })
 const total=new Float32Array(count),level=new Float32Array(count),pull=new Float32Array(count)
 for(const r of plots){
  const apron=1.7,fall=4.6,R=apron+fall,h=hypot(r.w,r.d)/2+R
  within(r.x-h,r.z-h,r.x+h,r.z+h,(k,x,z)=>{
   const d=distanceTo(r,x,z)
   if(d>=R)return
   const w=1-smooth(d,apron,R),q=w**4
   total[k]+=q;level[k]+=q*r.level
   if(w>pull[k])pull[k]=w
  })
 }
 for(let k=0;k<count;k++)if(total[k]>0){
  const t=pull[k]*(1-smooth(street[k],.8,.97))*(1-guard[k]/255)
  heights[k]+=(level[k]/total[k]-heights[k])*t
 }
 for(const r of plots){
  const h=hypot(r.w,r.d)/2+3
  within(r.x-h,r.z-h,r.x+h,r.z+h,(k,x,z)=>{
   if(locked(k))return
   const d=distanceTo(r,x,z)
   if(d<2.83)heights[k]=min(heights[k],r.level+slack(d)-.05)
  })
 }
 ease(street,pull)
 for(const r of plots){
  const h=hypot(r.w,r.d)/2+3
  within(r.x-h,r.z-h,r.x+h,r.z+h,(k,x,z)=>{
   if(locked(k))return
   const d=distanceTo(r,x,z)
   if(d<2.83)heights[k]=min(heights[k],r.level+slack(d)-.05)
  })
 }
 for(const r of plots)Object.assign(r,footing(r.q||(r.q=corners(r)),r.level))
}
// Two gentle smoothing passes on worked ground only. Carriageways, hand-made
// landings and untouched hillside keep their exact height.
function ease(street,pull){
 const copy=new Float32Array(count)
 for(let pass=0;pass<2;pass++){
  copy.set(heights)
  for(let j=1;j<rows-1;j++)for(let i=1;i<columns-1;i++){
   const k=j*columns+i,worked=max(pull[k],street[k])
   if(worked<.02||street[k]>.9||guard[k]>30)continue
   const mean=(copy[k-1]+copy[k+1]+copy[k-columns]+copy[k+columns])*.25
   heights[k]+=(mean-copy[k])*.55
  }
 }
}
// Exact range of the drawn triangles below a convex plot.
export function footing(q,wanted=-Infinity){
 const xs=q.map(p=>p[0]),zs=q.map(p=>p[1])
 let low=Infinity,high=-Infinity
 const i0=floor((min(...xs)-left)/step),i1=floor((max(...xs)-left)/step)
 const j0=floor((min(...zs)-top)/step),j1=floor((max(...zs)-top)/step)
 const area=q.reduce((a,[x,z],i)=>{const [u,v]=q[(i+1)%q.length];return a+x*v-u*z},0),turn=area<0?-1:1
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
  const x=left+i*step,z=top+j*step
  for(const upper of [false,true]){
   let poly=upper?[[x+step,z],[x+step,z+step],[x,z+step]]:[[x,z],[x+step,z],[x,z+step]]
   for(let e=0;e<q.length&&poly.length;e++){
    const [a,b]=q[e],[c,d]=q[(e+1)%q.length]
    const f=([u,v])=>turn*((c-a)*(v-b)-(d-b)*(u-a)),out=[]
    let prev=poly.at(-1),g=f(prev)
    for(const p of poly){
     const n=f(p)
     if(g*n<0){const t=g/(g-n);out.push([prev[0]+t*(p[0]-prev[0]),prev[1]+t*(p[1]-prev[1])])}
     if(n>=0)out.push(p)
     prev=p;g=n
    }
    poly=out
   }
   for(const [u,v] of poly){
    const y=groundAt(min(right-.001,max(left,u)),min(bottom-.001,max(top,v)))
    if(y<low)low=y
    if(y>high)high=y
   }
  }
 }
 if(!Number.isFinite(high))throw Error('Tapak di luar permukaan medan')
 return {bottom:low-.3,floor:max(high+.24,wanted+terrace)}
}

// ------------------------------------------------------------------ meshes
// Tiles of 240 m. Close ones split into 60 m pieces at full detail. Skirts
// hide the hairline gaps where two levels of detail meet.
const block=120,piece=30
const shared=new Map()
function indices(n){
 if(shared.has(n))return shared.get(n)
 const list=[],m=n+1
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=j*m+i
  list.push(a,a+m,a+1,a+1,a+m,a+m+1)
 }
 const rim=[]
 for(let i=0;i<n;i++)rim.push(i)
 for(let j=0;j<n;j++)rim.push(j*m+n)
 for(let i=n;i>0;i--)rim.push(n*m+i)
 for(let j=n;j>0;j--)rim.push(j*m)
 const base=m*m
 rim.forEach((a,i)=>{
  const k=(i+1)%rim.length,b=rim[k]
  list.push(a,b,base+i,b,base+k,base+i)
 })
 const data={index:new T.BufferAttribute(new Uint32Array(list),1),rim}
 shared.set(n,data)
 return data
}
function tile(i0,j0,cells,stride,drop){
 const n=cells/stride,m=n+1,{index,rim}=indices(n),size=m*m+rim.length
 const pos=new Float32Array(size*3),normal=new Float32Array(size*3)
 let low=Infinity,high=-Infinity
 const h=(i,j)=>heights[min(rows-1,max(0,j))*columns+min(columns-1,max(0,i))]
 for(let b=0;b<m;b++)for(let a=0;a<m;a++){
  const i=i0+a*stride,j=j0+b*stride,k=(b*m+a)*3,y=h(i,j)
  pos[k]=left+min(columns-1,i)*step;pos[k+1]=y;pos[k+2]=top+min(rows-1,j)*step
  const r=min(stride,2),dx=h(i-r,j)-h(i+r,j),dz=h(i,j-r)-h(i,j+r),up=2*r*step,l=1/hypot(dx,dz,up)
  normal[k]=dx*l;normal[k+1]=up*l;normal[k+2]=dz*l
  if(y<low)low=y
  if(y>high)high=y
 }
 rim.forEach((a,i)=>{
  const k=(m*m+i)*3
  for(let c=0;c<3;c++){pos[k+c]=pos[a*3+c]-(c===1?drop:0);normal[k+c]=normal[a*3+c]}
 })
 const geo=new T.BufferGeometry()
 geo.setIndex(index)
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.BufferAttribute(normal,3))
 const span=cells*step
 geo.boundingSphere=new T.Sphere(new T.Vector3(left+i0*step+span/2,(low+high)/2,top+j0*step+span/2),hypot(span,span,high-low+drop)/2)
 return geo
}
export function ground(scene,material,{keep=()=>true}={}){
 const tiles=[],root=new T.Group()
 root.name='Medan desa';scene.add(root)
 for(let j=0;j<rows-1;j+=block)for(let i=0;i<columns-1;i+=block){
  const x=left+(i+block/2)*step,z=top+(j+block/2)*step
  if(!keep(x,z,block*step*.71))continue
  tiles.push({i,j,x,z,y:heights[min(rows-1,j+block/2)*columns+min(columns-1,i+block/2)],meshes:new Map(),pieces:null,show:null})
 }
 function make(geo){
  const m=new T.Mesh(geo,material)
  m.receiveShadow=true;m.castShadow=false;m.matrixAutoUpdate=false
  root.add(m)
  return m
 }
 const far=(p,x,y,z,half)=>hypot(max(0,abs(p.x-x)-half),max(0,p.y-y-30),max(0,abs(p.z-z)-half))
 let last=null
 function update(camera){
  const p=camera.position
  if(last&&last.distanceToSquared(p)<9)return
  last=p.clone()
  for(const t of tiles){
   const d=far(p,t.x,t.y,t.z,block*step/2)
   const mode=d<96?1:d<460?2:d<1300?5:15
   for(const [k,m] of t.meshes)m.visible=k===mode
   if(mode===1){
    if(!t.pieces){
     t.pieces=[]
     for(let b=0;b<block;b+=piece)for(let a=0;a<block;a+=piece){
      const x=left+(t.i+a+piece/2)*step,z=top+(t.j+b+piece/2)*step
      if(t.i+a<columns-1&&t.j+b<rows-1&&keep(x,z,piece*step*.71))t.pieces.push({i:t.i+a,j:t.j+b,x,z,fine:null,plain:null})
     }
    }
    for(const c of t.pieces){
     const close=far(p,c.x,t.y,c.z,piece*step/2)<96
     if(close)c.fine??=make(tile(c.i,c.j,piece,1,1.6))
     else c.plain??=make(tile(c.i,c.j,piece,2,1.6))
     if(c.fine)c.fine.visible=close
     if(c.plain)c.plain.visible=!close
    }
   }else{
    if(t.pieces)for(const c of t.pieces){if(c.fine)c.fine.visible=false;if(c.plain)c.plain.visible=false}
    if(!t.meshes.has(mode))t.meshes.set(mode,make(tile(t.i,t.j,block,mode,mode*1.4)))
    t.meshes.get(mode).visible=true
   }
   // Free the detailed buffers of districts left far behind.
   if(d>760&&t.pieces){
    for(const c of t.pieces)for(const m of [c.fine,c.plain])if(m){root.remove(m);m.geometry.dispose()}
    t.pieces=null
   }
  }
 }
 return {update,root,tiles}
}
