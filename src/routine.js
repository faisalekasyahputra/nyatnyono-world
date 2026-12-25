import doors from './doors.json'
import {route,footAccess} from './navigator.js'
const buildings=doors.map(([id,x,z])=>({id,x,z})).sort((a,b)=>Math.hypot(a.x-110,a.z+135)-Math.hypot(b.x-110,b.z+135))
const homes=buildings.slice(0,580),taken=new Set()
const places={Petani:'Lahan tani',Penjahit:'Rumah jahit',Pedagang:'Warung',Guru:'Ruang belajar',Perajin:'Bengkel kerajinan',Pekebun:'Kebun'}
const shift=(p,x,z)=>({x:p.x+x,z:p.z+z})
const shop={x:178.84,z:-129.48},mart={x:1015.77,z:-1090.53},mosque={x:-25.5,z:-89.6}
const distance=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
export const wib=()=>((Date.now()/1000+25200)%86400)
export const timeScale=30
export function clockText(s){
 const m=Math.floor(s/60)
 return String(Math.floor(m/60)%24).padStart(2,'0')+'.'+String(m%60).padStart(2,'0')
}
function walk(a,b){
 const path=[a]
 // Give the inside corner near the roadside obstacle a little more room.
 for(const q of [...route(footAccess(a),footAccess(b)),b]){
  const p=path.at(-1),len=distance(p,q)
  if(len>.1&&Math.min(p.x,q.x)<-15&&Math.max(p.x,q.x)>-17&&Math.min(p.z,q.z)<-153&&Math.max(p.z,q.z)>-155){
   const t=Math.min(1,Math.max(0,((-16-p.x)*(q.x-p.x)+(-154-p.z)*(q.z-p.z))/(len*len)))
   if(Math.hypot(p.x+(q.x-p.x)*t+16,p.z+(q.z-p.z)*t+154)<1.5)path.push({x:-15.4,z:-155})
  }
  path.push(q)
 }
 let length=0
 const edges=[]
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i],len=distance(p,q)
  if(len<.001)continue
  edges.push({p,q,start:length,end:length+len,yaw:Math.atan2(q.x-p.x,q.z-p.z)})
  length+=len
 }
 return {length,edges}
}
export function reserveHomes(rows){
 for(const d of rows)if(d.home)taken.add(d.home)
}
export function routine(d,n){
 let home=buildings.find(p=>p.id===d.home)
 if(!home){
  const pool=d.id==='mart'?buildings.filter(p=>distance(mart,p)<280):homes
  for(let i=0;i<pool.length;i++){
   const p=pool[(n+i)%pool.length]
   if(!taken.has(p.id)){home=p;break}
  }
  home??=buildings.find(p=>!taken.has(p.id))
  d.home=home.id
 }
 taken.add(home.id)
 const slot=homes.indexOf(home)+1
 const service=d.id==='hall'||d.id==='mart'||d.id==='umi'
 const transport=['Kernet','Sopir truk','Pengemudi'].includes(d.role)
 const work=d.id==='hall'?{x:185.5,z:-145.1}:d.id==='mart'?mart:d.id==='umi'?shop:
 transport?{x:206.5+(n%6)*.68,z:-225.2+(n%3)*.82}:buildings[580+n%125]
 const job=service?d.location:transport?'Terminal bus':places[d.role]||d.location
 const far=d.id==='umi'||d.id!=='mart'&&(n%9===0||distance(work,mart)<distance(work,shop))
 const store=far?mart:shop
 const shopName=far?'SM Mart':'Toko Umi'
 // Customers of Toko Umi wait in the small yard beside it, clear of the trucks.
 const market=far?store:{x:181.3+n%6*.8,z:-128.3+Math.floor(n%18/6)*.8}
 const prayer=shift(mosque,(slot%6)*.95,Math.floor(slot%30/6)*.78)
 const stops=[home,work,market,prayer,home]
 const legs=stops.slice(1).map((to,i)=>walk(stops[i],to))
 const speed=1.15+(n%17)*.018
 const begin=d.start*60,finish=begin+28800
 // Give pedestrians real walking time on a fast clock. Reserve time for
 // shopping and prayer, and keep long cross-village trips inside one day.
 const walkTimes=legs.map(l=>l.length/speed)
 const morning=Math.min(timeScale,(begin-600)/Math.max(1,walkTimes[0]))
 const evening=Math.min(timeScale,(86400-finish-900)/Math.max(1,walkTimes[1]+walkTimes[2]+walkTimes[3]))
 const durations=walkTimes.map((t,i)=>t*(i?evening:morning))
 const leave=begin-durations[0]
 const buy=finish+durations[1],paid=buy+190+n%155
 const pray=paid+durations[2],back=pray+300+n%90,arrive=back+durations[3]
 const entries=[
  [0,'home','Di rumah'],[leave,'out','Berangkat kerja',0],[begin,'work',d.task],
  [begin+14400,'work','Istirahat siang'],[begin+17100,'work',d.task],
  [finish,'shopping','Menuju '+shopName,1],[buy,'shop','Belanja di '+shopName],
  [paid,'worship','Menuju masjid',2],[pray,'pray','Beribadah di Masjid Subulussalam'],
  [back,'return','Pulang ke rumah',3],[arrive,'home','Di rumah']
 ].map(([at,key,label,leg])=>({at,key,label,leg}))
 function state(t){
  const e=entries.findLast(entry=>entry.at<=t)||entries[0]
  if(e.leg==null){
   const p=e.key==='work'?work:e.key==='shop'?market:e.key==='pray'?prayer:home
   return {...p,...e,yaw:e.key==='pray'?-1.98:0,dist:0}
  }
  const l=legs[e.leg],dist=Math.min(l.length,(t-e.at)*speed/(e.leg?evening:morning))
  const edge=l.edges.find(q=>q.end>=dist)||l.edges.at(-1)
  if(!edge)return {...stops[e.leg+1],...e,dist:0,yaw:0}
  const k=(dist-edge.start)/(edge.end-edge.start)
  return {...e,x:edge.p.x+(edge.q.x-edge.p.x)*k,z:edge.p.z+(edge.q.z-edge.p.z)*k,dist,yaw:edge.yaw}
 }
 // Visible walkers advance along their own route at walking speed even
 // when a long trip would otherwise be compressed to fit before midnight.
 function advance(t,dt,leg){
  return t+dt*(leg==null?timeScale:leg===0?morning:evening)
 }
 return {home,job,work,shopName,item:['roti','air mineral','buah','beras','teh','gula'][n%6],entries,legs,state,advance,speed,n,service,transport}
}
