import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {covered} from '../registry.mjs'

const data=JSON.parse(readFileSync('src/map.json'))
const source=await build({stdin:{contents:"export {route} from './src/navigator.js'; export {itinerary,gatePoint,terminalPoint} from './src/lintasan.js'",resolveDir:process.cwd()},format:'esm',bundle:true,write:false})
const {route,itinerary,gatePoint,terminalPoint}=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'))
const p=(x,z)=>({x,z}),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const length=r=>r.slice(1).reduce((s,v,i)=>s+distance(v,r[i]),0)
const plan=itinerary(()=>0),office=p(187.1,-134.5),gate=p(...gatePoint),terminal=p(...terminalPoint)
const shrine=p(-131,-73),spring=p(-229,-152),mosque=p(-36,-94)
const pos=v=>[v.x,v.z]
const way=id=>data.ways.find(w=>w[0]===id)[2]
const main=way(1166531011),at=([x,z])=>main.findIndex(([a,b])=>x===a&&z===b)
const corrected=main.slice(at(way(1411214497).at(-1)),at(way(746832773)[0])+1)
const onMain=r=>r.map(pos).filter(v=>at(v)>=at(corrected[0])&&at(v)<=at(corrected.at(-1)))
const coveredPoint=v=>covered(data.lat-v.z/data.sz,data.lon+v.x/data.sx)
let tests=0
function check(a,b,drive=false){
 const r=route(a,b,{drive})
 assert.deepEqual(pos(r[0]),pos(a))
 assert.deepEqual(pos(r.at(-1)),pos(b))
 assert(r.length>=2)
 assert(r.slice(1,-1).every(coveredPoint),'Outside map: '+pos(b))
 assert(r.slice(1).every((q,i)=>distance(q,r[i])>.0001),'Duplicate waypoint')
 const foot=r.findIndex(v=>v.lastWalk)
 if(foot>=0)assert(drive&&r.slice(foot).every(v=>v.lastWalk))
 tests++
 return r
}

for(const drive of [false,true]){
 const approach=check(plan.at(plan.stops[0]),office,drive)
 assert.equal(Math.round(length(approach)),2666)
 assert(approach.some(v=>distance(v,gate)<.01))
 assert(!approach.at(-1).lastWalk)
 for(const to of [shrine,mosque,spring]){
 const r=check(office,to,drive)
 assert.deepEqual(onMain(r),corrected)
 assert(!r.some(v=>v.x===92.2&&v.z===-86.6))
 }
 assert.deepEqual(onMain(check(spring,office,drive)),corrected.slice().reverse())
 const lot=check(office,terminal,drive)
 assert.equal(Math.round(length(lot)),174)
 assert.deepEqual(lot.slice(2,-2).map(pos),way(623697089).slice(0,7))
}
for(const [to,exit] of [[shrine,[-131,-32.35]],[spring,[-211.5,-159.5]],[terminal,[197.137,-253.68]]]){
 const r=check(office,to,true)
 const i=r.findIndex(q=>q.lastWalk)
 assert(i>0&&distance(r[i-1],p(...exit))<.01)
}
const a=p(80,-149),b=p(70,-147.65)
assert(length(check(a,b))<12)
assert.deepEqual(route(a,a),[a])
assert.deepEqual(route(a,p(NaN,1)),[])
assert(check(office,p(-1690,-850),true).at(-1).lastWalk)
const start=performance.now()
const places=[gate,mosque,shrine,spring,terminal,p(-44,-91),p(-60,-81),p(-131,-33),p(186.64,-133.31),p(183.54,-131.53),p(169.02,-137.21),p(180.89,-111.81),...data.places.map(([,x,z])=>p(x,z))]
for(const target of places)for(const drive of [false,true]){
 check(office,target,drive)
 check(target,office,drive)
}
console.log(tests+' routes checked. '+((performance.now()-start)/(4*places.length)).toFixed(2)+' ms per site route with assertions.')
