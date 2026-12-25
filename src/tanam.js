import data from './map.json'
import {lots,built,pieces,lotIndex,index,distanceTo,nearestRoad,segments,hash} from './tapak.js'
import {approaches} from './geo.js'
import {doorway} from './navigator.js'
import {strips,nearestStreet,crowds} from './roadside.js'
import {clearanceAt} from './lebar.js'
import {edgeDistance,forestWidth} from './coast.js'
import {approachRoute,eastStreet,gatePoint,gateYaw} from './lintasan.js'
import {guardAt,left,top,right,bottom} from './medan.js'
import {species} from './daun.js'

// Planting plan. Every plant has to pass the same test: clear of carriageways,
// streams, houses, front walks, hand-built sites and the crowns around it.
const {hypot,min,max,abs,floor,ceil,round,sin,cos,atan2,PI}=Math
export const names=Object.keys(species)
const kind=Object.fromEntries(names.map((n,i)=>[n,i]))
let state=0
const rnd=(a=0,b=1)=>a+(b-a)*((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
const pick=list=>list[floor(rnd(0,list.length))]

// Land use on a 4 m raster, painted in the same order as the ground sheet.
const res=4,W=ceil((right-left)/res),H=ceil((bottom-top)/res)
const codes={residential:1,orchard:2,wood:3,forest:3,scrub:4,meadow:5,farmland:6}
let land
function spans(p,z){
 const xs=[]
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j]
  if((b>z)!==(d>z))xs.push(a+(c-a)*(z-b)/(d-b))
 }
 return xs.sort((a,b)=>a-b)
}
function survey(){
 land=new Uint8Array(W*H)
 for(const [,type,p] of data.areas){
  const code=codes[type]||9,zs=p.map(q=>q[1])
  for(let j=max(0,floor((min(...zs)-top)/res));j<min(H,(max(...zs)-top)/res);j++){
   const xs=spans(p,top+(j+.5)*res)
   for(let k=0;k+1<xs.length;k+=2)land.fill(code,j*W+min(W,max(0,round((xs[k]-left)/res))),j*W+min(W,max(0,round((xs[k+1]-left)/res))))
  }
 }
}
export const landAt=(x,z)=>{
 const i=floor((x-left)/res),j=floor((z-top)/res)
 return i<0||j<0||i>=W||j>=H?0:land[j*W+i]
}

export function plant({coast,occupied}){
 survey()
 const list=[],cells=new Map(),size=7,at=(i,j)=>i*100003+j,houses=index([...built,...pieces])
 // Front walks as short segments in the same kind of grid.
 const paths=new Map()
 for(const {line:[,a,b]} of approaches){
  const n=ceil(hypot(b[0]-a[0],b[1]-a[1])/1)
  for(let i=0;i<=n;i++){
   const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,k=at(floor(x/size),floor(z/size))
   if(!paths.has(k))paths.set(k,[])
   paths.get(k).push(x,z)
  }
 }
 const lot=data.areas.find(([id])=>id===1396544933)[2]
 const inLot=(x,z)=>{const xs=spans(lot,z);for(let k=0;k+1<xs.length;k+=2)if(x>xs[k]-3&&x<xs[k+1]+3)return true;return false}
 const why={}
 const no=reason=>{why[reason]=(why[reason]||0)+1;return false}
 function put(name,x,z,scale=1,{road=1.05,house=.5,space=.62,near=true}={}){
  const s=species[name],r=s.radius*scale
  if(coast?edgeDistance(x,z)>forestWidth-5:x<left+8||x>right-8||z<top+8||z>bottom-8)return no('luar')
  const ci=floor(x/size),cj=floor(z/size),reach=ceil((r+4.6)*space/size)
  for(let i=ci-reach;i<=ci+reach;i++)for(let j=cj-reach;j<=cj+reach;j++)for(const q of cells.get(at(i,j))||[])
   if((q.x-x)**2+(q.z-z)**2<((q.r+r)*space)**2)return no('rapat')
  const street=nearestStreet(x,z,road+.1)
  if(street&&street.gap<road||crowds(x,z,s.trunk*scale+1.2))return no('jalan')
  const water=nearestRoad(x,z,1.6,true)
  if(water&&water.gap<.75)return no('air')
  const margin=r*house+.45
  for(const h of lotIndex.at(x,z,margin))if(distanceTo(h,x,z)<margin)return no('rumah')
  for(const h of houses.at(x,z,margin))if(distanceTo(h,x,z)<margin)return no('rumah')
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
   const w=paths.get(at(i,j))
   if(w)for(let k=0;k<w.length;k+=2)if((w[k]-x)**2+(w[k+1]-z)**2<(1.15+s.trunk)**2)return no('setapak')
  }
  if(near&&guardAt(x,z)>.02)return no('khusus')
  if(inLot(x,z))return no('terminal')
  if(hypot(x-gatePoint[0],z-gatePoint[1])<26&&near)return no('gapura')
  if(occupied(x,z,max(.6,r*.42)))return no('bangunan')
  const tree={x,z,r,s:scale,k:kind[name],yaw:rnd(0,2*PI),tint:rnd()}
  list.push(tree)
  const k=at(ci,cj)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(tree)
  return true
 }

 // 1. Chosen trees around the pilgrim sites, the office and Toko Umi.
 state=4057
 const big=h=>h>=13?['sengon',h/13.5]:h>=9.5?['mangga',min(1.45,h/7.6)]:h>=7.6?['mangga',h/7.6]:['rambutan',h/6.4]
 const garden=(x,z,h)=>{const [n,s]=big(h);for(const f of [1,.8,.62])if(put(n,x,z,s*f,{near:false,house:.42,space:.5}))return}
 for(const [x,z,h] of [[-51,-73,9],[-57,-68,10],[-37,-118,13],[-66,-108,14],[-87,-105,12],[-91,-88,10],[-79,-90,9],[-113,-100,15],[-138,-92,13],[-159,-96,16],[-169,-88,12],[-125,-55,10],[-245,-122,14],[-221,-132,10],[-229,-135,9],[-256,-160,12],[-268,-139,14],[-272,-150,11],[-237,-171,13],[-202,-175,12],
  [205,-135,8],[202,-129,8],[193,-166,14],[183,-178,15],[168,-166,18],[151,-153,16],[153,-122,8],[153,-117,9],[158,-109,8],[163,-101,12],[196,-122,8],[179,-95,12],[185,-92,14],[177,-89,10],[161,-92,12],[148,-126,11],[145,-145,8],[153,-145,11],[137,-132,9],[132,-122,10],[137,-117,9],[143,-107,11],[122,-108,16],[177,-82,15],[167,-84,10]])garden(x,z,h)
 for(let j=0;j<18;j++)garden(-160+rnd(-16,4),-71+rnd(-18,15),rnd(9,19))
 for(let j=0;j<13;j++)garden(-91+rnd(-10,10),-97+rnd(-14,8),rnd(9,17))
 for(let j=0;j<8;j++)put('glodokan',-8,-95+j*4,1,{near:false})
 for(let j=0;j<7;j++)put('cengkeh',-42-j*4.6,-111+j*1.2,1.1,{near:false})
 for(let j=0;j<12;j++)garden(-218+rnd(-8,4),-120+rnd(-10,6),rnd(7,13))
 for(let j=0;j<14;j++)garden(-265+rnd(-15,1),-147+rnd(-13,18),rnd(8,16))
 // A row of palms leads up to the village gate. Each one steps aside for the stream.
 for(let k=0;k<5;k++)for(const slide of [0,1.6,-1.6,3]){
  const u=-8.5,v=-6-6*k+slide
  if(put('kelapa',gatePoint[0]+u*cos(gateYaw)+v*sin(gateYaw),gatePoint[1]-u*sin(gateYaw)+v*cos(gateYaw),1,{near:false,space:.4}))break
 }
 // Straight rows behind the coach park.
 for(let i=0;i<18;i++){
  const u=-97,v=-11+2.6*i
  put(i%2?'cengkeh':'mangga',202.9+.8162*u-.5778*v,-249.6+.5778*u+.8162*v,1.05,{near:false,space:.45})
 }
 for(let i=0;i<11;i++)put('mangga',148+4.4*i,-307+3.1*i,1.05,{near:false,space:.5})

 // 2. Street trees at an even pitch. One species pair per street.
 const quiet=new Set(['path','footway','service'])
 const done=new Map()
 for(const s of strips){
  if(quiet.has(s.type))continue
  if(!done.has(s.id))done.set(s.id,[])
  done.get(s.id).push(s)
 }
 for(const [id,parts] of done){
  const h=hash(id),main=parts[0].type==='tertiary'
  if(!main&&h%10<3)continue
  state=h
  const wide=main?(h>>>4)%3?'mangga':'rambutan':['rambutan','mangga','rambutan','jati'][(h>>>5)%4],slim=(h>>>7)%2?'glodokan':'pucuk',scale=main?.95:.82
  for(const side of [-1,1]){
   let next=6+(side>0?0:5)
   for(const s of parts){
    while(next<s.length){
     const x0=s.x+s.dx*next,z0=s.z+s.dz*next
     const spot=g=>[x0+s.dz*side*(s.half+g),z0-s.dx*side*(s.half+g)]
     // Keep corners open so drivers can see into the junction.
     const code=landAt(x0,z0),town=code===1||main||lotIndex.at(x0,z0,16).length>0
     if(!town){next+=11;continue}
     if(put(wide,...spot(main?clearanceAt(s.half*2)-s.half+1.7:2.5),scale,{road:main?2.5:2.2,house:.62,space:.72})){next+=main?13:12;continue}
     // Coaches swing out over the kerb of the main road, so keep further back.
     put(slim,...spot(main?clearanceAt(s.half*2)-s.half+1.4:1.05),slim==='pucuk'?.9:.86,{road:main?1.4:.95,house:.5,space:.8})
     next+=main?9:8
    }
    next-=s.length
   }
  }
 }

 // 3. Yard trees beside and behind the houses. The front stays open.
 const yard=['pisang','mangga','rambutan','kelapa','rambutan','pisang','jati','mangga','kelapa','cengkeh']
 for(const r of lots){
  state=r.seed
  const first=r.seed%yard.length
  let count=0
  const spots=[[-1,-.32],[1,-.3],[-.55,-1],[.6,-1],[0,-1]]
  for(let i=0;i<spots.length&&count<2;i++){
   const [a,b]=spots[(i+r.seed)%spots.length],name=yard[(first+i*3)%yard.length]
   const out=species[name].radius*.62+rnd(.7,1.9),scale=rnd(.72,.94)
   const u=abs(a)===1?a*(r.w/2+out):a*r.w/2,v=b===-1?-(r.d/2+out):b*r.d
   if(put(name,r.x+r.nz*u+r.nx*v,r.z-r.nx*u+r.nz*v,scale,{road:1.5,house:.6,space:.66}))count++
  }
 }

 // 4. Orchards in straight rows, one crop per plot.
 const crops=['cengkeh','mangga','cengkeh','rambutan','pisang']
 for(const [id,type,p] of data.areas){
  if(type!=='orchard')continue
  const h=hash(id);state=h
  let longest=0,angle=0
  p.forEach(([x,z],i)=>{const [u,v]=p[(i+1)%p.length],l=hypot(u-x,v-z);if(l>longest){longest=l;angle=atan2(v-z,u-x)}})
  const c=cos(angle),s=sin(angle),q=p.map(([x,z])=>[x*c+z*s,z*c-x*s]),zs=q.map(k=>k[1])
  for(let v=min(...zs)+4,row=0;v<max(...zs);v+=9.4,row++){
   const xs=spans(q,v),crop=crops[(h+floor(row/9))%crops.length]
   for(let k=0;k+1<xs.length;k+=2)for(let u=ceil(xs[k]/9)*9+(row%2)*4.5;u<xs[k+1]-2;u+=9){
    const a=u+rnd(-.3,.3),b=v+rnd(-.3,.3),x=a*c-b*s,z=a*s+b*c
    if(landAt(x,z)===2)put(crop,x,z,rnd(.84,1.02),{road:2.4,house:.9,space:.7})
   }
  }
 }

 // 5. Woods and scrub: loose triangular pitch, mixed by neighbourhood.
 state=712509
 const mixes=[['sengon','jati','sengon','mangga','bambu'],['pinus','pinus','sengon','pinus','jati'],['sengon','rambutan','jati','cengkeh','kelapa']]
 const pitch=9.1
 for(let j=0,z=top+12;z<bottom-12;z+=pitch*.87,j++)for(let x=left+12+(j%2)*pitch/2;x<right-12;x+=pitch){
  const u=x+rnd(-2.2,2.2),v=z+rnd(-2.2,2.2),roll=rnd(),code=landAt(u,v)
  if(code===3){
   const mix=mixes[abs(floor(u/190)*7+floor(v/170)*3)%3]
   put(mix[floor(roll*5)],u,v,rnd(.78,1.12),{road:2.6,house:.95,space:.68})
  }else if(code===4){
   if(roll<.62)put(roll<.2?'perdu':roll<.4?'pisang':'rambutan',u,v,rnd(.7,1),{road:2.2,house:.9,space:.8})
  }else if(code===0||code===5){
   if(roll<.075)put(pick(['mangga','kelapa','sengon','rambutan']),u,v,rnd(.8,1.05),{road:2.6,house:.9,space:.9})
  }else if(code===1&&roll<.05)put(pick(['kelapa','pisang','mangga']),u,v,rnd(.75,.95),{road:1.8,house:.75,space:.85})
 }

 // 6. Bamboo groves along the streams, alternating banks.
 state=3317
 for(const s of segments){
  if(!s.wet)continue
  for(let t=rnd(3,12),n=0;t<s.length;t+=rnd(13,19),n++){
   const side=n%2?1:-1,o=side*(s.half+rnd(1.5,2.4))
   put('bambu',s.x+s.dx*t+s.dz*o,s.z+s.dz*t-s.dx*o,rnd(.72,.98),{road:1.9,house:.6,space:.7})
  }
 }
 const inland=list.length

 // 7. The game world ends in a belt of forest above the cliffs.
 if(coast){
  state=88123
  for(let j=0,z=top+4;z<bottom;z+=7.6,j++)for(let x=left+4+(j%2)*4.3;x<right;x+=8.6){
   const u=x+rnd(-1.9,1.9),v=z+rnd(-1.9,1.9),d=edgeDistance(u,v),roll=rnd()
   if(d<3||d>forestWidth-5||roll<.1)continue
   if(u>1804&&abs(v+1780)<3.4)continue // walkable trail to the overlook
   const mix=mixes[abs(floor(u/210)+floor(v/230)*5)%3]
   put(mix[floor(roll*49.9)%5],u,v,rnd(.85,1.3),{road:1.8,house:.8,space:.66})
  }
 }
 // Front walks and the forest trail stay free of grass as well.
 const trodden=(x,z,r=.75)=>{
  if(x>1802&&abs(z+1780)<1.9)return true
  const ci=floor(x/size),cj=floor(z/size)
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
   const w=paths.get(at(i,j))
   if(w)for(let k=0;k<w.length;k+=2)if((w[k]-x)**2+(w[k+1]-z)**2<r*r)return true
  }
  return false
 }
 return {list,inland,why,trodden}
}

// ------------------------------------------------------------ front gardens
// Clipped hedges along the front of a yard, open at the walk, with a flowering
// shrub at the corners. They never stand on a road, a walk or another plot.
export function hedges(occupied){
 const rows=[],shrubs=[]
 const houses=index([...built,...pieces])
 for(const r of lots){
  const h=r.seed>>>5
  if(h%100>=62||r.w<5)continue
  const v=r.d/2+1.95,open=1.05
  const to=(u,w)=>[r.x+r.nz*u+r.nx*w,r.z-r.nx*u+r.nz*w]
  const free=(x,z,m)=>{
   if(crowds(x,z,.5)||doorway(x,z))return false
   const road=nearestStreet(x,z,1.4)
   if(road&&road.gap<m)return false
   const water=nearestRoad(x,z,1,true)
   if(water&&water.gap<.4||guardAt(x,z)>.02||occupied(x,z,.35))return false
   for(const o of lotIndex.at(x,z,.8))if(o!==r&&distanceTo(o,x,z)<.75)return false
   for(const o of houses.at(x,z,.8))if(distanceTo(o,x,z)<.75)return false
   return true
  }
  const piece=.92
  for(const side of [-1,1]){
   const n=floor((r.w/2-open+.15)/piece),line=[]
   for(let i=0;i<n;i++){
    const u=side*(open+(i+.5)*piece),[x,z]=to(u,v)
    if(!free(x,z,.62)||!free(...to(u+side*piece*.5,v),.55))break
    line.push({x,z,yaw:atan2(r.nx,r.nz),k:h%3})
   }
   // A single clipped cube looks lost. Plant a proper row or nothing.
   if(line.length<2)continue
   rows.push(...line)
   const [x,z]=to(side*(r.w/2+.25),v-.1)
   if(free(x,z,.9))shrubs.push({x,z,k:(h>>>3)%4,s:.62+.2*((h>>>6)%3)/2})
  }
 }
 return {rows,shrubs}
}
