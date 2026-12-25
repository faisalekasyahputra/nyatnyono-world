import * as T from 'three'
import art from './materials/rumah.jpg'
import {villageAtlas} from './bahan.js'

const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x))
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const {min,max,round}=Math
const white=0xffffff,concrete=0xb9b5ab,wood=11,stone=9,brick=3,batako=5
// Row-major cells of the diffuse atlas. UV borders keep adjacent swatches out.
export function houseMaterial(warm={value:0},painted=false){
 const map=painted?villageAtlas():new T.TextureLoader().load(art)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,map,vertexColors:true})
 mat.name='Rumah Nyatnyono'
 mat.onBeforeCompile=s=>{
  s.uniforms.warm=warm
  s.fragmentShader='uniform float warm;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   vec2 pane=vMapUv*4.;
   if(pane.x<1. && pane.y<1. && pane.x>.09 && pane.x<.91 && pane.y>.08 && pane.y<.91){
    // Far mipmaps blend panes and frames, so accept lighter glass out there.
    float away=smoothstep(12.,70.,length(vViewPosition));
    float glass=1.-smoothstep(mix(.03,.12,away),mix(.10,.6,away),diffuseColor.r);
    totalEmissiveRadiance+=warm*glass*vec3(.94,.46,.105);
   }`)
 }
 return mat
}

const seen=(c,[r,g,b]=[.86,.73,.56])=>{const t=new T.Color(c);t.r/=r;t.g/=g;t.b/=b;return t}
// Clay roofs as street photos show them: mostly dark and weathered, some still
// brown orange, few red. Divided by the mean of the tile cell of each atlas.
const genteng=[0x7d6354,0x8a6a54,0x74604f,0x96694c,0x86604a,0xa8663f,0x7a5c4c,0xb05a3a]
const clay=(site,mean)=>seen(genteng[(site.seed>>>18)%8],mean)
// One indexed mesh per neighbourhood, shared atlas, per-vertex painted shading.
export class HouseBatch {
 pos=[];uv=[];col=[];idx=[]
 face(tile,tint,pts,coords,shade=1,top=1){
  const k=this.pos.length/3,c=new T.Color(tint)
  for(let i=0;i<pts.length;i++){
   const [u,v]=coords[i],s=shade*(1+(top-1)*v)
   this.pos.push(...pts[i]);this.col.push(c.r*s,c.g*s,c.b*s)
   this.uv.push(((tile%4)+.022+.956*u)/4,(3-(tile>>2)+.022+.956*v)/4)
  }
  this.idx.push(k,k+1,k+2)
  if(pts.length===4)this.idx.push(k,k+2,k+3)
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setIndex(this.idx)
  for(const [key,a,n] of [['position',this.pos,3],['uv',this.uv,2],['color',this.col,3]])g.setAttribute(key,new T.Float32BufferAttribute(a,n))
  g.computeVertexNormals()
  return g
 }
}
const uv=[[0,0],[1,0],[1,1],[0,1]]
const palette=[
 [0xe8e5dc,0xc8dbd4,0xffe4be,0xc2c7cc],
 [0xf7bbad,0xa7d7cf,0xffdb9f,0xbacded],
 [0xffffff,0xece6d8,0xd9dcdd,0xf6eddc],
 [0xb9b7af,0xc3d8c0,0xecc9b6,0xb7cddc],
 [0xffffff,0xf1ddd0,0xffeedd,0xe0d2c8],
 [0xe9e7e0,0xffffff,0xd6d3c9,0xe4e7e8],
 [0xffedcc,0xecc2a4,0xc7b8ab,0xffdbaf]
]
// Pressed-steel folding doors, painted at the workshop.
const folding=[0x4f8cc4,0x4c9468,0xb0603f,0xa9b0b4]
// Rectangle from the site plan, front edge first. tapak.js picks the model, so
// a house keeps its look between visits and in both game modes.
export function layout({id,part,q,w,d,seed,model,main,warna,aksen,atap,warnaAtap,dinding,tingkat,kanopi,pintu,tiang}){
 const n=+model[1],style=model[0]==='S'?n:0
 return {id,part,q,w,d,seed,main,regular:true,kind:style?0:n,paint:(seed>>>8)%4,style,warna,aksen,atap,warnaAtap,dinding,tingkat,kanopi,pintu,tiang}
}
const bayCount=(style,X)=>style===5?max(3,round(X/4.6)):style===4?max(2,round(X/3)):style===3&&X<7?2:max(3,2*round((X/2.62-1)/2)+1)
// Floor plan in house coordinates: x along the front, z into the plot.
// solid parts stop everyone, open verandas can be entered, door is the sill.
export function rooms({w,d,kind:k,style}){
 const doorAt=(from,length,last)=>{
  const n=max(1,round(length/2.68))
  return from+((last?n-1:Math.floor(n/2))+.5)*length/n
 }
 if(style){
  const porch=min(d*.28,1.95),garage=style===3,X=garage?w-min(4.25,w*.4):w
  const bays=bayCount(style,X),solid=[[0,X,porch,d]]
  if(garage)solid.push([X,w,.24,d])
  if(style===2&&X>7){
   const gap=X/(2*bays)
   solid.push([.18,X/2-gap,.06,.26],[X/2+gap,X-.18,.06,.26])
  }
  return {solid,open:[[0,X,0,porch]],door:[(Math.floor((bays-1)/2)+.5)*X/bays,0]}
 }
 if(k===6){
  const z=min(d*.38,3.4),x=w*.44
  return {solid:[[0,x,0,z],[0,w,z,d]],open:[[x,w,0,z]],door:[doorAt(0,x),0]}
 }
 const porch=min(d*.32,k===1?2.18:k===3?1.34:1.72)
 if(k===0)return {solid:[[0,w*.32,0,d],[w*.32,w,porch,d]],open:[[w*.32,w,0,porch]],door:[doorAt(w*.32,w*.68,true),0]}
 if(k>=4){
  const x=w*(k===4?.46:.38),z=porch*.73
  return {solid:[[x,w,0,d],[0,x,z,d]],open:[[0,x,0,z]],door:[doorAt(0,x),0]}
 }
 const solid=[[0,w,porch,d]]
 if(k===1)solid.push([.03,.31,0,porch],[w-.31,w-.03,0,porch])
 return {solid,open:[[0,w,0,porch]],door:[doorAt(0,w,k===3),0]}
}
// Steps from the yard to the front floor, in house coordinates. Straight out
// where there is room before the street, otherwise from a landing along the
// wall. drop(x,z) is the height of the floor above the ground there, room the
// free depth in front of the house.
export function stairs({door:[at]},floor,width,room,drop){
 const run=.31,half=.72
 const down=drop(at,-.5)
 if(down<.27)return []
 const straight=min(7,Math.floor((room-.15)/run))
 for(let n=1;n<=straight;n++){
  const rise=drop(at,-n*run-.25)
  if(rise/(n+1)>.225)continue
  return Array.from({length:n},(_,j)=>({l:at-half,r:at+half,a:-(j+1)*run,b:-j*run,y:floor-(j+1)*rise/(n+1)}))
 }
 if(room<1.12){
  // Tight verge: one or two higher steps if they reach the ground at all.
  const n=max(1,straight),rise=drop(at,-n*run-.2)
  return straight>0&&rise/(n+1)<.42?Array.from({length:n},(_,j)=>({l:at-half,r:at+half,a:-(j+1)*run,b:-j*run,y:floor-(j+1)*rise/(n+1)})):[]
 }
 let best=null
 for(const side of [-1,1])for(let n=2;n<=14;n++){
  const end=at+side*(half+n*run)
  if(end<-.9||end>width+.9)break
  const rise=drop(end+side*.25,-.5)
  if(rise/(n+1)>.225)continue
  if(!best||n<best.n)best={n,side,rise}
  break
 }
 if(!best)return []
 const {n,side,rise}=best,list=[{l:at-half,r:at+half,a:-1,b:0,y:floor}]
 for(let j=0;j<n;j++){
  const p=at+side*(half+j*run),q=p+side*run
  list.push({l:min(p,q),r:max(p,q),a:-1,b:0,y:floor-(j+1)*rise/(n+1)})
 }
 return list
}

export function drawHouse(batch,site,detail=false){
 const {q,w,d,kind:k,paint,regular,bottom,floor}=site
 const tint=site.warna??palette[k][paint],wall=[4,4,batako,4,brick,batako,7][k],roof=site.atap==='seng'?2:[0,0,1,2,0,0,0][k],dado=k===3||k===5
 const timber=[0xf0d7c2,0xffdfaf,0xcca78b,0xe2cfb8,0xf7c5a0,0xcfac87,0xc1977e][k]
 const roofTint=site.warnaAtap??(roof?[white,0xd9d7ce,0xf4d5bb,0xe1e4ec][paint]:clay(site,[.331,.095,.034]))
 // Local +Z goes into the house. Bilinear coordinates keep all four corners.
 function point(x,y,z){
  if(!regular)return [x,y,z]
  const u=x/w,v=z/d
  const axis=j=>(1-v)*((1-u)*q[0][j]+u*q[1][j])+v*((1-u)*q[3][j]+u*q[2][j])
  return [axis(0),y,axis(1)]
 }
 function panel(tile,col,a,b,c,d,n=1,m=1,shade=1,top=1){
  const sub=(x,y)=>mix(mix(a,b,x),mix(d,c,x),y)
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const p=n===1&&m===1?[a,b,c,d]:[sub(i/n,j/m),sub((i+1)/n,j/m),sub((i+1)/n,(j+1)/m),sub(i/n,(j+1)/m)]
   batch.face(tile,col,p.map(t=>point(...t)),uv,shade,j===m-1?top:1)
  }
 }
 function tri(tile,col,a,b,c,shade=1){
  batch.face(tile,col,[a,b,c].map(v=>point(...v)),[[0,0],[1,0],[.5,1]],shade)
 }
 function side(tile,col,a,b,y,Y,n=1,m=1,shade=1,top=1){
  panel(tile,col,[a[0],y,a[1]],[b[0],y,b[1]],[b[0],Y,b[1]],[a[0],Y,a[1]],n,m,shade,top)
 }
 function slab(tile,col,x,X,z,Z,y,n=1,m=1,shade=1){
  panel(tile,col,[x,y,z],[X,y,z],[X,y,Z],[x,y,Z],n,m,shade)
 }
 function rect(x,X,z,Z){return [[x,z],[X,z],[X,Z],[x,Z]]}
 function edges(poly,fn){poly.forEach((a,i)=>fn(a,poly[(i+1)%poly.length],i))}
 function block(x,X,z,Z,y,Y,tile=wood,col=timber){
  edges(rect(x,X,z,Z),(a,b)=>side(tile,col,a,b,y,Y))
  slab(tile,col,x,X,z,Z,Y)
 }
 // Front steps. The same boxes carry the walkable floor in geo.js.
 if(!detail)for(const {l,r,a,b,y} of site.stairs||[])block(l,r,a,b,bottom,y,site.style?15:k===1?10:9,site.style?0xe6dccb:0xf2ebe0)
 if(site.style){
  paintedHouse(site,detail,{panel,side,slab,tri,block,edges,rect})
  return
 }
 const H=floor+[3.22,3.36,3.04,3.14,3.18,3.08,3.06][k]
 const base=regular?rect(0,w,0,d):q
 if(!detail){
  edges(base,(a,b)=>{
   const n=max(1,round(length(a,b)/3.4))
   // Cement skirting under block and render. Stone keeps its proportions when low.
   const foot=k===4?brick:k===2||k===3||k===5?4:stone,low=floor-bottom
   side(foot,foot===4?concrete:0xefe6da,a,b,bottom,floor-.09,foot===4?n:max(n,round(length(a,b)/max(1.1,1.7*low))),max(1,round(low/2)),.98)
   side(4,0xbca999,a,b,floor-.09,floor,n)
  })
  if(regular)slab(k%2||k===4?10:4,k%2||k===4?white:concrete,0,w,0,d,floor,max(1,round(w/3)),max(1,round(d/3)),.86)
 }
 // Doors and sills are projected from each actual wall, even on irregular lots.
 function facade(a,b,door=false,tile=wall,color=tint,height=H,shade=1){
  const L=length(a,b)
  if(L<.02)return
  const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L
  // Depth is reversed by point() only on rectangular lots.
  const normal=regular?1:-1
  const at=(t,out=0)=>[a[0]+t*dx+normal*out*dz,a[1]+t*dz-normal*out*dx]
  const trim=(l,r,y,Y,offset,t=wood,c=timber)=>side(t,c,at(l,offset),at(r,offset),y,Y)
  if(!detail){
   const n=max(1,round(L/(tile===brick||tile===batako?2.6:4.8)))
   if(dado)side(4,k===5?concrete:color,a,b,floor,floor+.68,n,1,shade*.72)
   side(tile,color,a,b,dado?floor+.68:floor,height,n,1,shade,.56)
  }
  if(L<1.1||k===0&&tile===brick&&!door)return
  if(detail&&k>=2){
   // Concrete frame around block and brick, planks around teak.
   const [t,c]=k===6?[wood,timber]:[4,concrete]
   trim(.01,.145,floor,height,.024,t,c)
   trim(L-.145,L-.01,floor,height,.024,t,c)
   trim(.14,L-.14,height-.17,height,.02,t,c)
   if(dado)trim(.14,L-.14,floor+.64,floor+.72,.025,t,c)
  }
  const count=max(1,round(L/2.68)),slot=L/count
  const index=door?(k===3||k===0?count-1:Math.floor(count/2)):-1
  for(let i=0;i<count;i++){
   const entry=i===index
   if(!entry&&!detail)continue
   const middle=(i+.5)*slot,half=min(slot*.38,entry?(k===0&&tile!==brick?1.22:.76):k===1?1.16:.84)
   const l=middle-half,r=middle+half,y=floor+(entry?.015:k===1?.46:.91),Y=floor+(entry?2.37:2.26)
   const shutter=entry&&k===0&&tile!==brick,cell=entry?shutter?8:k===1?14:13:12
   side(cell,shutter?site.pintu??folding[paint]:white,at(l,.045),at(r,.045),y,Y,1,1,shade*.92)
   if(!detail)continue
   for(const [x,X] of [[l-.078,l],[r,r+.078]]){
    trim(x,X,y,Y,.09)
    side(wood,timber,at(x),at(x,.09),y,Y)
    side(wood,timber,at(X),at(X,.09),y,Y)
   }
   trim(l-.078,r+.078,Y,Y+.1,.09)
   if(!entry){
    trim(l-.11,r+.11,y-.095,y,.13)
    const pt=(t,h,o)=>{const [x,z]=at(t,o);return [x,h,z]}
    panel(wood,timber,pt(l-.11,y,.13),pt(r+.11,y,.13),pt(r+.11,y,0),pt(l-.11,y,0))
   }
   if(k<2&&height>floor+2.75){
    for(let j=-2;j<=2;j++)trim(middle+j*.149-.054,middle+j*.149+.054,floor+2.56,floor+2.68,.02,11,0x413d38)
   }
  }
 }
 if(!regular){
  // Follow concave footprints exactly. Split the roof triangles at the ridge.
  const faces=T.ShapeUtils.triangulateShape(q.map(([x,z])=>new T.Vector2(x,z)),[])
  const dx=(q[1][0]-q[0][0])/w,dz=(q[1][1]-q[0][1])/w
  const depth=([x,z])=>(x-q[0][0])*dz-(z-q[0][1])*dx
  const ds=q.map(depth),mid=(min(...ds)+max(...ds))/2
  const pitch=min(.44,6/max(.1,max(...ds)-min(...ds)))
  const peak=H+pitch*(max(...ds)-mid)
  const top=p=>[p[0],peak-pitch*Math.abs(depth(p)-mid),p[1]]
  edges(q,(a,b,i)=>{
   facade(a,b,i===0)
   if(detail)return
   const slope=(a,b)=>panel(wall,tint,[a[0],H,a[1]],[b[0],H,b[1]],top(b),top(a),1,1,.84)
   const f=depth(a)-mid,g=depth(b)-mid
   if(f*g<0){const r=mix(a,b,f/(f-g));slope(a,r);slope(r,b)}else slope(a,b)
  })
  if(!detail)for(const ids of faces){
   const pts=ids.map(i=>q[i])
   tri(9,white,...pts.map(([x,z])=>[x,floor,z]))
   for(const sign of [1,-1]){
    const poly=[]
    edges(pts,(a,b)=>{
     const f=sign*(depth(a)-mid),g=sign*(depth(b)-mid)
     if(f>=0)poly.push(a)
     if(f*g<0)poly.push(mix(a,b,f/(f-g)))
    })
    if(poly.length<3)continue
    const us=poly.map(([x,z])=>x*dx+z*dz),vs=poly.map(depth)
    const norm=(a,i)=>(a[i]-min(...a))/(max(...a)-min(...a)||1)
    batch.face(roof,roofTint,poly.map(top),poly.map((v,i)=>[norm(us,i),sign>0?1-norm(vs,i):norm(vs,i)]))
   }
  }
  return
 }

 const porch=min(d*.32,k===1?2.18:k===3?1.34:1.72)
 const e=.24
 function front(x,X,z,Z,hasDoor=true,material=wall,col=tint,h=H){
  edges(rect(x,X,z,Z),(a,b,i)=>facade(a,b,hasDoor&&i===0,material,col,h,i===0?.84:1))
 }
 function lean(x,X,z,Z,y,Y,t=roof,trim=timber){
  if(detail)return
  const a=[x,y,z],b=[X,y,z],c=[X,Y,Z],f=[x,Y,Z]
  panel(t,roofTint,a,b,c,f,max(1,round((X-x)/2.8)),max(1,round((Z-z)/3)))
  side(wood,trim,[x,z],[X,z],y-.13,y,max(1,round((X-x)/4)))
  for(const u of [x,X])panel(wood,trim,[u,y-.13,z],[u,Y-.13,Z],[u,Y,Z],[u,y,z])
 }
 function post(x,z,y=H-.32){
  if(detail)return
  block(x-.075,x+.075,z-.075,z+.075,floor,y,k===6?wood:4,k===6?timber:0xd5c9b8)
 }
 function gable(x,X,z,Z,turned=false,hip=false){
  if(detail)return
  const span=turned?Z-z:X-x,run=turned?X-x:Z-z
  const pt=(u,y,v)=>turned?[x+v,y,z+u]:[x+u,y,z+v]
  const mid=span/2,P=H+min(3.3,span*(k===1?.36:.277))
  const inset=hip?min(run*.38,span*.38):0
  for(const u of [-e,span+e]){
   const a=pt(u,H,-e),b=pt(u,H,run+e)
   const f=pt(mid,P,inset-e),c=pt(mid,P,run+e-inset)
   panel(roof,roofTint,a,b,c,f,max(1,round(run/2.6)),max(1,round(mid/2.5)))
   panel(wood,timber,pt(u,H-.12,-e),pt(u,H-.12,run+e),b,a)
   for(const v of [-e,run+e]){
    const ridge=v<0?v+inset:v-inset
    panel(wood,k===1?0xffedbe:timber,pt(u,H-.14,v),pt(mid,P-.14,ridge),pt(mid,P,ridge),pt(u,H,v))
   }
  }
  for(const v of [0,run]){
   if(hip){
    const end=v===0?-e:run+e
    tri(roof,roofTint,pt(-e,H,end),pt(span+e,H,end),pt(mid,P,v===0?end+inset:end-inset))
   }else{
    tri(wall,tint,pt(-e,H,v),pt(span+e,H,v),pt(mid,P,v),.85)
    if(k<2)for(const u of [mid-.39,mid+.39]){
     const V=v===0?-.02:run+.02
     for(let i=0;i<3;i++){
      const y=H+(P-H)*.31+i*.097
      panel(wood,0x443d35,pt(u-.22,y,V),pt(u+.22,y,V),pt(u+.22,y+.063,V),pt(u-.22,y+.063,V))
     }
    }
   }
  }
  panel(roof,roofTint,pt(mid-.115,P-.06,-e+inset),pt(mid-.115,P-.06,run+e-inset),pt(mid,P+.068,run+e-inset),pt(mid,P+.068,-e+inset))
  panel(roof,roofTint,pt(mid+.115,P-.06,-e+inset),pt(mid+.115,P-.06,run+e-inset),pt(mid,P+.068,run+e-inset),pt(mid,P+.068,-e+inset))
 }
 if(k===0){
  // Brick side wing and blue folding doors behind a galvanized awning.
  const x=w*.32
  front(x,w,porch,d)
  gable(x,w,porch,d)
  facade([0,0],[x,0],false,brick,white,H-.48)
  facade([x,d],[0,d],false,brick,white,H-.48)
  facade([0,d],[0,0],true,brick,white,H-.48)
  facade([x,0],[x,porch],false,brick,white,H-.48)
  lean(x-.1,w+.15,-.15,porch+.04,H-.59,H-.24,2)
  if(!detail){
   const y=H-.48
   panel(0,roofTint,[-e,y,-e],[-e,y,d+e],[x,H+.12,d+e],[x,H+.12,-e],max(1,round(d/2.5)),max(1,round(x/2.5)))
   for(const z of [0,d])tri(brick,white,[0,y,z],[x,y,z],[x,H+.12,z])
   side(brick,white,[x,0],[x,porch],y,H+.12)
   side(4,0xcbbbae,[0,-.015],[x,-.015],y-.35,y-.2)
   for(let i=.13;i<x-.07;i+=.19)side(wood,0x493429,[i,-.025],[i+.1,-.025],y-.325,y-.225)
  }
 }else if(k<=3){
  front(0,w,porch,d)
  gable(0,w,porch,d,k===2)
  lean(-.13,w+.13,-.14,porch+.085,H-.5,H-.18,k===1?2:roof,k===1?0xffe1a6:timber)
  for(const x of [.17,w-.17]){
   post(x,.16,H-.5)
   if(!detail&&k===1)block(x-.135,x+.135,0,porch,floor,floor+.59,10,0xeabcaa)
  }
  if(k===2&&!detail){
   const bays=max(1,round(w/2.68))
   for(let i=1;i<bays;i++){
    const x=w*i/bays
    block(x-.06,x+.06,porch-.08,porch,floor,H,4,concrete)
   }
  }
 }else if(k<=5){
  // Recessed entrance beside a projecting wing under the lower roof.
  const x=w*(k===4?.46:.38),z=porch*.73
  facade([0,z],[x,z],true)
  facade([x,z],[x,0],false,wall,tint,H-.32)
  facade([x,0],[w,0],false,wall,tint,H-.31)
  facade([w,0],[w,z],false,wall,tint,H-.32)
  facade([w,z],[w,d])
  facade([w,d],[0,d])
  facade([0,d],[0,z])
  gable(0,w,z,d,true)
  lean(-.18,w+.18,-.18,z+.05,H-.36,H+.04,roof)
  post(.13,.14,H-.33)
  if(!detail){
   for(const u of [x,w])tri(wall,tint,[u,H-.32,0],[u,H-.32,z],[u,H,z])
  }
 }else{
  const z=min(d*.38,3.4),x=w*.44
  front(0,w,z,d,false)
  gable(0,w,z,d,false,true)
  facade([0,0],[x,0],true,7,tint,H-.4)
  facade([x,0],[x,z],false,7,tint,H-.4)
  facade([0,z],[0,0],false,7,tint,H-.4)
  lean(-.17,x+.15,-.16,z+.06,H-.4,H-.07,1)
  if(!detail)for(const u of [0,x])tri(7,tint,[u,H-.4,0],[u,H-.4,z],[u,H-.07,z])
 }
}

export function buildHouses(scene,sites,warm,animate,{stream=false}={}){
 const materials=[houseMaterial(warm),houseMaterial(warm,true)]
 const cells=new Map()
 function attach(batch,name,painted){
  const m=new T.Mesh(batch.geometry(),materials[painted])
  m.name=name;m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m)
  return m
 }
 for(const site of sites){
  const painted=site.style?1:0,size=84
  const [x,z]=site.q[0],i=Math.floor(x/size),j=Math.floor(z/size),key=painted+','+i+','+j
  if(!cells.has(key))cells.set(key,{x:(i+.5)*size,z:(j+.5)*size,painted,sites:[],shell:null,trim:null})
  cells.get(key).sites.push(site)
 }
 const list=[...cells.values()]
 function draw(c,detail){
  const batch=new HouseBatch()
  for(const s of c.sites)drawHouse(batch,s,detail)
  return attach(batch,detail?'Kusen dan jendela':'Rumah penduduk',c.painted)
 }
 const drop=m=>{scene.remove(m);m.geometry.dispose()}
 // Districts appear beyond the haze, nearest first and a few per frame, so
 // driving never waits for them. Frames and trim follow at close range.
 let first=true
 animate.push((time,camera)=>{
  const {x,y,z}=camera.position,queue=[]
  for(const c of list){
   const d=Math.hypot(x-c.x,z-c.z,stream?0:y-c.sites[0].floor)
   // The wide map keeps every district. World only holds what the haze shows.
   if(!c.shell&&(!stream||d<660))queue.push([d,c,false])
   if(stream&&c.shell&&d>880){drop(c.shell);c.shell=null}
   if(d<205&&!c.trim)queue.push([d+60,c,true])
   if(c.trim){
    c.trim.visible=d<225
    if(d>390){drop(c.trim);c.trim=null}
   }
  }
  queue.sort((a,b)=>a[0]-b[0])
  const nearest=queue.length?queue[0][0]:0
  for(const [d,c,detail] of queue.slice(0,first?1e4:stream?2:5)){
   if(first&&d>max(330,stream?0:nearest+420))break
   if(detail)c.trim=draw(c,true);else c.shell=draw(c)
  }
  first=false
 })
}

// Four maintained plastered homes under clay tile: a porch, two storeys, a car
// port and a shop with roller doors. The canopy is tiled or corrugated zinc.
// Style 5 is a long shed under zinc with tall roller doors.
function paintedHouse(site,detail,{panel,side,slab,tri,block,edges,rect}){
 const {w,d,style,paint,bottom,floor:F,dinding}=site
 const hall=style===5,shop=style===4||hall,zinc=site.kanopi??(shop||style!==2&&paint>1)
 const shade=(site.seed>>>10)%7,skin=dinding==='batako'?8:dinding==='seng'?9:10
 // Plaster is cream in the atlas; a chosen colour is meant as seen.
 const color=site.warna!==undefined?seen(site.warna):(dinding?white:[0xfff0cf,0xc9e6c8,0xffd3ac,0xcfe2f1,0xf8df9c,0xf3c6ba,0xf6f4ea][shade])
 const accent=site.aksen??[0x9c4a32,0x3d7a5c,0x8a5a3a,0x3f6486,0x6d7f45,0x8d4642,0x4f7a78][shade]
 const frame=[0xffffff,0xb98a5e,0x8f6142,0xa9c9b6][(site.seed>>>15)%4],leaf=[0xc08a58,0x9a6238,0xf4ecdc,0x86ad94][(site.seed>>>15)%4]
 const cover=site.atap?site.atap==='seng'?9:3:hall||shop&&paint>1?9:3,tiles=site.warnaAtap??(cover===3?clay(site,[.59,.088,.02]):[0xefe0d6,0xcdb1a4,0xdfc6b6,0xb89d92][paint])
 const porch=Math.min(d*.28,1.95),garage=style===3
 const height=hall?4.3:3.09,levels=site.tingkat??(style===2||style===4&&paint===1?2:1),X=garage?w-Math.min(4.25,w*.4):w
 const H=F+height*levels,cap=0xfffaf1
 const bays=bayCount(style,X)
 function beam(x,X,z,Z,y,Y,col=cap){block(x,X,z,Z,y,Y,10,col)}
 function trim(x,X,z,y,Y,col=cap){side(10,col,[x,z],[X,z],y,Y)}
 function windows(a,b,y,front=false){
  const L=length(a,b),n=front?bays:max(2,round(L/(hall?5.2:2.62))),space=L/n
  const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L
  const p=(x,r)=>[a[0]+dx*x+dz*r,a[1]+dz*x-dx*r]
  const strip=(l,r,h,t,s,c=cap)=>side(10,c,p(l,s),p(r,s),h,t)
  for(let i=0;i<n;i++){
   const entry=front&&y===F&&i===Math.floor((n-1)/2)
   const roller=shop&&front&&y===F&&!entry
   const x=space*(i+.5),half=roller?min(space*.43,hall?1.9:1.5):min(space*.285,entry?.61:.795)
   const A=x-half,B=x+half,Y=y+(entry||roller?.015:.84),top=y+(roller&&hall?3.3:2.43)
   if(!detail){
    side(entry?13:roller?14:12,entry?leaf:roller?site.pintu??white:frame,p(A,.045),p(B,.045),Y,top)
    continue
   }
   for(const s of [A-.085,B]){
    strip(s,s+.085,Y,top,.079)
    side(10,cap,p(s,0),p(s,.079),Y,top)
    side(10,cap,p(s+.085,0),p(s+.085,.079),Y,top)
   }
   strip(A-.12,B+.12,top,top+.125,.085)
   if(!entry&&!roller)strip(A-.135,B+.135,Y-.105,Y,.087)
  }
 }
 function roof(x,X,z,Z,y,turned=false,small=false){
  const width=turned?Z-z:X-x,depth=turned?X-x:Z-z
  const peak=y+min(width*(small?.376:.34),small?1.35:3.55)
  const pt=(u,h,v)=>turned?[x+v,h,z+u]:[x+u,h,z+v]
  const mid=width/2,e=small?.117:.237
  for(const u of [-e,width+e]){
   panel(cover,tiles,pt(u,y,-e),pt(u,y,depth+e),pt(mid,peak,depth+e),pt(mid,peak,-e),max(1,round(depth/2.2)),max(1,round(mid/1.9)))
   panel(10,cap,pt(u,y-.153,-e),pt(u,y-.153,depth+e),pt(u,y,depth+e),pt(u,y,-e))
   for(const v of [-e,depth+e])panel(10,cap,pt(u,y-.14,v),pt(mid,peak-.14,v),pt(mid,peak,v),pt(u,y,v))
  }
  for(const v of [0,depth])tri(skin,color,pt(-e,y,v),pt(width+e,y,v),pt(mid,peak,v),.88)
  if(!turned&&peak-y>.8){
   const midX=(x+X)/2
   for(let j=0;j<4;j++)trim(midX-.25,midX+.25,z-.02,y+.22+j*.075,y+.268+j*.075,accent)
  }
 }
 if(!detail){
  edges(rect(0,w,0,d),(a,b)=>side(15,0xc1b6a2,a,b,bottom,F,max(1,round(length(a,b)/3)),max(1,round((F-bottom)/1.67))))
  slab(15,white,0,w,0,d,F,round(w/2.8),round(d/2.8))
 }
 const body=rect(0,X,porch,d)
 for(let level=0;level<levels;level++){
  const y=F+height*level
  edges(body,(a,b,i)=>{
   if(!detail){
    side(skin,color,a,b,y,y+height-.14,max(1,round(length(a,b)/3.2)),1,1,.71)
    // Painted dado along the foot of the wall, usual on village plaster.
    if(!level&&!dinding){
     const L=length(a,b),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,o=.018
     side(10,accent,[a[0]+dz*o,a[1]-dx*o],[b[0]+dz*o,b[1]-dx*o],y,y+.78,max(1,round(L/3)),1,.95)
    }
    side(10,cap,a,b,y+height-.14,y+height)
   }
   if(i!==1||!garage)windows(a,b,y,i===0)
  })
 }
 if(detail){
  for(const x of [.08,X-.08])beam(x-.085,x+.085,porch-.055,porch+.107,F,H)
  if(levels===2)trim(0,X,porch-.034,F+height-.06,F+height+.09)
  return
 }
 roof(0,X,porch,d,H,style===2||hall&&X>d)
 const Y=F+2.81
 if(zinc){
  panel(9,site.kanopi>1?site.kanopi:white,[-.15,Y,-.22],[X+.15,Y,-.22],[X+.15,Y+.3,porch+.02],[-.15,Y+.3,porch+.02],max(1,round(X/2.4)))
  side(10,accent,[-.15,-.22],[X+.15,-.22],Y-.11,Y+.02)
 }else if(style===2){
  panel(cover,tiles,[-.13,Y,0],[X+.13,Y,0],[X+.13,Y+.35,porch+.02],[-.13,Y+.35,porch+.02],max(1,round(X/3)))
  for(const s of [0,X])tri(10,cap,[s,Y,0],[s,Y,porch],[s,Y+.35,porch])
 }else{
  const step=X/bays,mid=(Math.floor((bays-1)/2)+.5)*step
  const A=max(0,mid-1.58),B=min(X,mid+1.58)
  roof(A,B,.025,porch,Y,false,true)
  for(const [a,b] of [[0,A],[B,X]])if(b-a>.16)panel(cover,tiles,[a,Y,0],[b,Y,0],[b,Y+.29,porch],[a,Y+.29,porch],max(1,round((b-a)/3)))
 }
 beam(0,X,.015,.22,Y-.162,Y)
 const posts=[.18,X-.18]
 if(hall)for(let i=1;i<bays;i++)posts.push(X*i/bays)
 else if(X>7)posts.push(X/2-X/(2*bays),X/2+X/(2*bays))
 posts.sort((a,b)=>a-b)
 for(const x of posts){
  if(zinc){const r=site.tiang?.13:.04;beam(x-r,x+r,.13-r,.13+r,F,Y-.15,site.tiang??0x8d979b);continue}
  beam(x-.091,x+.091,.078,.267,F,Y-.15)
  block(x-.155,x+.155,.018,.33,F,F+.56,15,0xcdbda9)
  beam(x-.168,x+.168,.012,.34,F+.56,F+.66)
  beam(x-.136,x+.136,.026,.313,Y-.36,Y-.16)
 }
 if(style===2&&posts.length===4){
  for(const i of [0,2]){
   const a=posts[i],b=posts[i+1]
   beam(a,b,.095,.215,F+.846,F+.94)
   beam(a,b,.11,.193,F+.143,F+.22)
   const n=round((b-a)/.22)
   for(let j=1;j<n;j++){
    const x=a+(b-a)*j/n
    trim(x-.031,x+.031,.157,F+.22,F+.846)
   }
  }
 }
 if(garage){
  const y=F+2.92
  edges(rect(X,w,.24,d),(a,b,i)=>{
   if(i!==3)side(skin,color,a,b,F,y,max(1,round(length(a,b)/3)),1,1,.79)
  })
  side(skin,color,[X,.24],[X,porch],F,y)
  side(14,white,[X+.21,.195],[w-.21,.195],F,F+2.46)
  beam(X+.12,w-.12,.12,.24,F+2.452,F+2.593)
  for(const x of [X+.15,w-.15])beam(x-.071,x+.071,.12,.24,F,F+2.52)
  roof(X,w,.24,d,y)
 }
}
