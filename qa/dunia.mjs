// World audit. Nothing solid may stand on a street, trees and gardens keep their
// distance, traffic lanes and parking places stay open, and there are no walls
// which stop the player without being visible.
//   node qa/dunia.mjs
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const imports=`
 import * as plan from './tapak.js'
 import * as solid from './halang.js'
 import {approaches} from './geo.js'
 import {strips,nearestStreet} from './roadside.js'
 import {bays} from './parking.js'
 import {fits,spots} from './cars.js'
 import {overlaps,touches,bikeSize} from './contact.mjs'
`
const hook=`
 window.audit={
  // 1. Every carriageway as wide as it is drawn, half a metre apart and nine
  // points wide.
  streets(){
   const by={};let points=0,blocked=0
   for(const s of strips){
    const half=Math.max(0,s.half-.33)
    for(let t=.25;t<s.length;t+=.5)for(let k=-4;k<=4;k++){
     const o=k/4*half,x=s.x+s.dx*t-s.dz*o,z=s.z+s.dz*t+s.dx*o
     if(!onLand(x,z))continue
     points++
     if(!hit(x,z))continue
     blocked++
     const item=solid.obstacle(x,z),name=(item?item.tag||'rumah':solid.trunkAt(x,z)?'pohon atau tiang':'bangunan khusus')+' di '+Math.round(x)+','+Math.round(z)
     by[name]=(by[name]||0)+1
    }
   }
   return {points,blocked,by:Object.entries(by).slice(0,8)}
  },
  // 2. Trees against streets, water, houses, front walks and each other.
  trees(){
   const cells=new Map(),key=(x,z)=>Math.floor(x/8)*100003+Math.floor(z/8),bad={jalan:0,sungai:0,rumah:0,bertumpuk:0}
   for(const t of woods.trees){
    const road=nearestStreet(t.x,t.z,1.2),water=plan.nearestRoad(t.x,t.z,1,true)
    if(road&&road.gap<.9)bad.jalan++
    if(water&&water.gap<.5)bad.sungai++
    if([...plan.lotIndex.at(t.x,t.z,1.5)].some(r=>plan.distanceTo(r,t.x,t.z)<.6))bad.rumah++
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const o of cells.get(key(t.x+8*i,t.z+8*j))||[])if((o.x-t.x)**2+(o.z-t.z)**2<((o.r+t.r)*.44)**2)bad.bertumpuk++
    const k=key(t.x,t.z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(t)
   }
   let walks=0
   for(const {line:[,a,b],gap} of approaches){
    if(gap>17)continue
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.5)
    for(let i=0;i<=n;i++)if(solid.trunkAt(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,.3)){walks++;break}
   }
   const hedges=woods.hedges.filter(h=>{const g=nearestStreet(h.x,h.z,2);return g&&g.gap<.5}).length
   return {trees:woods.trees.length,bad,walks,hedges}
  },
  // 3. A van, a wide coupe and a bike on both lanes of every drivable street.
  lanes(){
   const out={}
   for(const [name,width,length] of [['angkot',1.66,4.38],['mobil',2.054,4.54],['motor',.77,2.05]]){
    let points=0,stuck=[]
    for(const s of plan.segments){
     if(s.wet||s.half*2<(width>1?Math.max(4.4,width*2+.76):3)||!onLand(s.x,s.z)||!onLand(s.u,s.v))continue
     for(const dir of [1,-1])for(let t=2.5;t<s.length-2.5;t+=1.5){
      points++
      let free=false
      // The lane may bend towards the crown of the road, as in lalu-lintas.js.
      for(let o=Math.min(1.54,s.half*.5);!free&&o>-.6;o-=.3)free=fits({width,length},{x:s.x+s.dx*t+dir*s.dz*o,z:s.z+s.dz*t-dir*s.dx*o,yaw:Math.atan2(s.dx*dir,s.dz*dir)},hit,{vehicle:()=>false})
      if(!free)stuck.push([Math.round(s.x+s.dx*t),Math.round(s.z+s.dz*t)].join())
     }
    }
    out[name]={points,stuck:[...new Set(stuck)].slice(0,8)}
   }
   return out
  },
  // 4. Nobody parks on a lane, on a slope or inside a hedge, and the player's own
  // van and coach can drive straight off.
  async parking(){
   await rides.fleet.ready;await new Promise(r=>setTimeout(r,1500))
   const size={l300:[1.66,4.38],bus:[2.47,11.44],truck:[2.3,6]},bad=[]
   const own=[...rides.parking(),...Object.entries(spots).flatMap(([kind,list])=>list.map(([x,z,yaw])=>({kind,x,z,yaw})))],all=[...bays,...own]
   const steep=[],plants=[],shut=[]
   rides.fleet.some(null,v=>{
    if(v.traffic||!v.car&&!v.radius)return false
    const r=v.node.rotation,tilt=Math.max(Math.abs(r.x),v.car?Math.abs(r.z):0)*180/Math.PI,name=v.kind+' '+Math.round(v.x)+','+Math.round(v.z)
    if(tilt>9)steep.push(name+' '+tilt.toFixed(0)+' derajat')
    if(woods.hedges.some(h=>touches(h,v,.3))||woods.trees.some(t=>touches(t,v,.25)))plants.push(name)
    return false
   })
   for(const [kind,list] of Object.entries(spots)){
    const [width,length]=size[kind],b={width,length},[x,z,yaw]=list[0],need=kind==='bus'?15:8
    const open=[0,.035,-.035,.07,-.07].some(k=>{
     let X=x,Z=z,Y=yaw
     for(let d=0;d<need;d+=.4){Y+=k*.4;X+=Math.sin(Y)*.4;Z+=Math.cos(Y)*.4;if(!fits(b,{x:X,z:Z,yaw:Y},hit,{vehicle:()=>false}))return false}
     return (plan.nearestRoad(X,Z,14)?.gap??9)<.5
    })
    if(!open)shut.push(kind)
   }
   for(const b of all){
    const [width,length]=bikeSize[b.kind]||size[b.kind.replace(/\\d+$/,'')]||[2,4.6],v={...b,width,length}
    plan.around(b.x,b.z,14,s=>{
     if(!['tertiary','unclassified','residential'].includes(s.type))return
     for(const dir of [1,-1]){
      const o=Math.min(1.54,s.half*.5),yaw=Math.atan2(s.dx*dir,s.dz*dir)
      for(let t=0;t<s.length;t+=1.5)if(overlaps({x:s.x+s.dx*t+dir*s.dz*o,z:s.z+s.dz*t-dir*s.dx*o,yaw,width:1.8,length:4.4},v,.05)){bad.push(b.kind+' '+Math.round(b.x)+','+Math.round(b.z));return}
     }
    })
   }
   return {vehicles:all.length,own:own.length,bad:[...new Set(bad)],steep,plants,shut}
  },
  // 5. Blocked for the player, yet nothing drawn within three quarters of a metre.
  async ghosts(){
   // Districts stream in over the first seconds. Wait for the last one.
   for(let n=-1,same=0;same<8;){const now=scene.children.filter(m=>m.name==='Rumah penduduk').length;same=now===n?same+1:0;n=now;await new Promise(r=>setTimeout(r,150))}
   const S=.25,seen=new Set(),key=(x,z)=>Math.floor(x/S)*100003+Math.floor(z/S)
   const [L,TT,R,B]=[-320,-330,330,60],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),v=new T.Vector3(),M=new T.Matrix4()
   const inside=(x,z)=>x>L-9&&x<R+9&&z>TT-9&&z<B+9
   const draw=(g,m)=>{
    const p=g.attributes.position,I=g.index,n=I?I.count:p.count
    for(let i=0;i<n;i+=3){
     const at=(o,q)=>o.fromBufferAttribute(p,I?I.getX(i+q):i+q).applyMatrix4(m)
     at(a,0);if(!inside(a.x,a.z))continue
     at(b,1);at(c,2)
     const N=Math.min(70,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/(S*.8)))
     for(let u=0;u<=N;u++)for(let w=0;w<=N-u;w++){
      v.copy(a).multiplyScalar(1-(u+w)/N).addScaledVector(b,u/N).addScaledVector(c,w/N)
      const h=v.y-elevation(v.x,v.z)
      if(h>.25&&h<2.6)seen.add(key(v.x,v.z))
     }
    }
   }
   for(const m of scene.children){
    if(!m.isMesh||/Medan|Pohon|Rumput|Pagar tanaman|Laut|Tebing|Cahaya|Sungai|Kusen/.test(m.name)||m.material.isShaderMaterial)continue
    m.updateMatrixWorld()
    if(m.isInstancedMesh)for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);M.premultiply(m.matrixWorld);if(inside(M.elements[12],M.elements[14]))draw(m.geometry,M)}
    else draw(m.geometry,m.matrixWorld)
   }
   const found={};let walls=0,ghost=0
   for(let x=L;x<R;x+=.5)for(let z=TT;z<B;z+=.5){
    if(!hit(x,z,false)||!onLand(x,z))continue
    walls++
    // Trunks and hedges are drawn near the camera only.
    if(solid.trunkAt(x,z)||solid.obstacle(x,z)?.tag==='pagar tanaman')continue
    let near=false
    for(let i=-3;i<=3&&!near;i++)for(let j=-3;j<=3&&!near;j++)near=seen.has(key(x+i*S,z+j*S))
    if(near||[[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]].every(([p,q])=>hit(x+p,z+q,false)))continue
    ghost++;const n=Math.round(x/4)*4+','+Math.round(z/4)*4;found[n]=(found[n]||0)+1
   }
   return {walls,ghost,found:Object.entries(found).sort((a,b)=>b[1]-a[1]).slice(0,8)}
  },
  // 6. Verandas: enter by the front, stand on the floor, stop at the wall.
  verandas(){
   let tried=0,entered=0,through=0
   for(const s of housing.sites){
    if(s.rise>.42||tried>=400)continue
    const [p,q,,r]=s.q,at=(x,z)=>({x:p[0]+(q[0]-p[0])*x/s.w+(r[0]-p[0])*z/s.d,z:p[1]+(q[1]-p[1])*x/s.w+(r[1]-p[1])*z/s.d})
    const [l,e,a,b]=s.plan.open[0]
    if(b-a<.9||e-l<1.2)continue
    const u=Math.min(e-.6,Math.max(l+.6,s.plan.door[0])),out=at(u,-1.4)
    if(hit(out.x,out.z,false))continue
    tried++
    let here=out,ok=true
    for(let z=-1.35;z<=Math.min(b-.42,.6);z+=.05){
     const next=at(u,z)
     if(hit(next.x,next.z,false)||Math.abs(floor(next.x,next.z)-floor(here.x,here.z))>=.47){ok=false;break}
     here=next
    }
    if(ok&&Math.abs(floor(here.x,here.z)-s.floor)<.01)entered++
    const wall=at(u,b+.5);if(!hit(wall.x,wall.z,false))through++
   }
   return {tried,entered,through}
  },
  // 7. Streams keep off the tarmac and stay between their banks.
  streams(){
   const {ribbon,length,bridges}=housing.streams,p=ribbon.geometry.attributes.position
   let street=0,high=0
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=plan.nearestRoad(x,z,2)
    if(r&&r.s.half>.7&&r.gap<.3)street++
    const dx=x-p.getX(i^1),dz=z-p.getZ(i^1),l=Math.hypot(dx,dz)||1
    if(![.6,1.2,1.8,2.4].some(d=>elevation(x+dx/l*d,z+dz/l*d)>y-.02))high++
   }
   return {meters:Math.round(length),bridges,points:p.count,street,high}
  }
 }
`
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{name:'dunia',setup(api){
 api.onLoad({filter:/[\\/]src[\\/]world\.js$/},({path})=>({contents:imports+readFileSync(path,'utf8')+hook}))
}}]})
const html=readFileSync('World.html','utf8').replace(/<script>[\s\S]*<\/script>/,()=>'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const errors=[]
 // Independent questions run side by side in their own pages.
 const ask=async(names,search='')=>{
  const page=await browser.newPage({viewport:{width:640,height:420},reducedMotion:'reduce'})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,400))}})
  page.setDefaultTimeout(90000)
  await page.route('http://localhost/test*',r=>r.fulfill({body:html,contentType:'text/html'}))
  await page.goto('http://localhost/test'+search+'#balai-desa',{waitUntil:'commit'})
  await page.waitForFunction(()=>window.audit&&!document.getElementById('loading'))
  const out={}
  for(const n of names)out[n]=await page.evaluate(n=>audit[n](),n)
  await page.close()
  return out
 }
 const [a,b,c]=await Promise.all([ask(['streets','trees','verandas','streams']),ask(['lanes','parking'],'?shader'),ask(['ghosts'])])
 const r={...a,...b,...c}
 console.log('Badan jalan',r.streets)
 console.log('Pohon',r.trees)
 console.log('Teras',r.verandas)
 console.log('Lajur',JSON.stringify(r.lanes))
 console.log('Parkir',r.parking)
 console.log('Sungai',r.streams)
 console.log('Dinding tak terlihat',r.ghosts)
 assert(r.streets.points>1e6&&r.streets.blocked<=20,'Ada benda di badan jalan')
 assert.deepEqual(r.trees.bad,{jalan:0,sungai:0,rumah:0,bertumpuk:0});assert.equal(r.trees.walks,0);assert.equal(r.trees.hedges,0)
 for(const [name,l] of Object.entries(r.lanes))assert.deepEqual(l.stuck,[],'Lajur '+name+' terhalang')
 assert(r.parking.own>=6)
 for(const k of ['bad','steep','plants','shut'])assert.deepEqual(r.parking[k],[],'Kendaraan parkir: '+k)
 assert(r.ghosts.walls>50000&&r.ghosts.ghost<r.ghosts.walls*.0008,'Ada dinding tak terlihat')
 assert(r.streams.meters>5000);assert.equal(r.streams.street,0,'Air di atas jalan');assert(r.streams.high<=r.streams.points*.002,'Air lebih tinggi dari tepinya')
 assert(r.verandas.tried>200&&r.verandas.entered>r.verandas.tried*.95);assert.equal(r.verandas.through,0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
