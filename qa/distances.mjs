import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('src/map.json'))
const bundle=await build({entryPoints:['src/lintasan.js'],format:'esm',bundle:true,write:false})
const {approachRoute,journey,itinerary}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const r=approachRoute(()=>0),j=journey(()=>0)
const end=r.at(r.length),start=j.at(0)
assert(Math.hypot(end.x-start.x,end.z-start.z)<1e-6)
assert.deepEqual(r.distances.map(Math.round),[903,1595,2700,2866,2920])
// From the turnoff after Toko Umi to the junction, every vertex must stay
// on the marked section of Hasan Munadi, including the bend by the side road.
const way=id=>data.ways.find(w=>w[0]===id)[2]
const main=way(1166531011)
const at=([x,z])=>main.findIndex(([a,b])=>a===x&&b===z)
const startMain=at(way(1411214497).at(-1)),endMain=at(way(746832773)[0])
assert(startMain>=0&&endMain>startMain)
const marked=r.samples.filter(p=>p.start>=r.distances[2]&&p.start<=r.distances[3])
assert.deepEqual(marked.map(p=>[p.x,p.z]),main.slice(startMain,endMain+1))
assert(!r.samples.some(p=>p.x===92.2&&p.z===-86.6))
assert.deepEqual(j.marks.map(Math.round),[0,164,670])

// The five legs use one distance axis, with the mosque at zero.
const route=itinerary(()=>0)
const {legs,stops,at:position,office,returnOffice,turn,entry,final,spring}=route
assert.deepEqual(legs.map(l=>l.from).concat(legs.at(-1).to),['Gapura utama','Kantor Desa','Makam','Sendang','Kantor Desa','Terminal bus'])
assert.deepEqual(legs.map(l=>Math.round(l.end-l.start)),[2666,418,506,498,174])
assert.equal(Math.round(final+r.length),4261)
assert.deepEqual(stops,[-r.length,office,j.marks[1],j.length,returnOffice,final])
function near(s,[x,z]){
 const p=position(s)
 assert(Math.hypot(p.x-x,p.z-z)<1e-5,'unexpected position at '+s)
}
for(const [i,{start,end}] of legs.entries()){
 assert.equal(start,stops[i]);assert.equal(end,stops[i+1])
 console.log(i+1,legs[i].from,legs[i].to,(end-start).toFixed(1)+' m')
}
near(office,[187.1,-134.5])
near(returnOffice,[187.1,-134.5])
near(route.forkBack,way(746832773)[0])
near(turn,way(623697089)[0])
near(entry,way(623697088)[0])
near(final,[(110.3857457-data.lon)*data.sx,(data.lat+7.1479999)*data.sz])
// Verify the return path follows the same spring access, then Hasan Munadi,
// through both junctions and onto the parking entrance, without shortcuts.
const pair=p=>[p.x,p.z]
const outward=j.samples.map(pair)
const returning=route.back.samples.map(pair)
const access=way(623697089)
const expected=[
 pair(j.at(spring)),
 ...outward.slice(outward.findIndex(p=>at(p)===endMain)).reverse(),
 ...main.slice(at(access[0]),endMain).reverse(),
 ...access.slice(1,access.findIndex(([x,z])=>x===way(623697088)[0][0]&&z===way(623697088)[0][1])+1)
]
assert.deepEqual(returning.slice(0,expected.length),expected)
for(const s of [0,...stops.slice(1,-1),turn,entry]){
 const a=position(s-.01),b=position(s+.01)
 assert(Math.hypot(a.x-b.x,a.z-b.z)<=.02001,'discontinuity at '+s)
}
// Closest point on the model centreline to each of the six reference panoramas.
const checks=[[-7.1342645,110.3981034],[-7.1387645,110.3921646],[-7.1443188,110.3941928],[-7.1490413,110.3855367],[-7.1490922,110.3840127],[-7.149401,110.3836886]]
let previous=-1
for(const [lat,lon] of checks){
 const x=(lon-data.lon)*data.sx,z=(data.lat-lat)*data.sz
 let best=Infinity,distance
 for(const p of r.samples){
 const s=Math.min(p.end-p.start,Math.max(0,(x-p.x)*p.dx+(z-p.z)*p.dz))
 const d=Math.hypot(x-p.x-p.dx*s,z-p.z-p.dz*s)
 if(d<best){best=d;distance=p.start+s}
 }
 console.log(lat,lon,distance.toFixed(1),best.toFixed(1))
 assert(best<7&&distance>previous)
 previous=distance
}
