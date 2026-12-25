// Fifteen simulated minutes of traffic on the main road, at several places. No truck
// may stand still for more than a minute, nobody may drive into anybody else, and
// everybody finds a way past a car that is left on the shoulder or half on the road.
//   node qa/macet.mjs            the places below
//   node qa/macet.mjs 730 9      one place, another starting position
//   node qa/macet.mjs parkir 9   the parked cars
// The real traffic code runs here without a browser. Only models and people are
// stand-ins.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const glb=readFileSync('BUSSID-Nyatnyono.glb'),json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
const units=json.scenes[json.scene||0].nodes.map(i=>({length:json.nodes[i].extras.length,width:json.nodes[i].extras.width}))
const stand={
 kit:`import * as T from 'three';export {T};export const {sin,cos,PI,abs,max,min,sqrt,atan2}=Math
  export const scene=new T.Scene(),animate=[];export function group(p){const g=new T.Group();p.add(g);return g}`,
 bussid:`import * as T from 'three';const all=${JSON.stringify(units)}.map((u,i)=>Object.assign(new T.Group(),{name:'u'+i,userData:u}))
  export const units=all.map(g=>g.userData),fleet=async()=>all,trafficModels=async()=>all.slice(7)`,
 'npc-memory':`export const residents=new Map(),resident=id=>({id,rate:1,data:{counts:{}},sync(){}}),remember=()=>{}`,
 evacuation:`export const evacuations=()=>()=>{}`,
 expression:`export const say=()=>{},react=()=>{}`,
 garasi:`export const omprengan=async()=>null`,
 cars:`import {T} from './kit.js';import {units} from './bussid.js'
  const size={l300:[1.66,4.38],rz:[1.86,4.64],a90:[2.054,4.54],kuhl:[2.054,4.54]}
  export async function makeCar(kind){
   const node=new T.Group(),big=/^(truck|bus)(\\d+)/.exec(kind),[width,length]=big?[units[+big[2]].width,units[+big[2]].length]:size[kind]
   return {car:true,kind,node,mpv:true,model:node,radius:.4,height:2,roll:0,speed:0,steer:0,lean:0,width,length,dash:{root:{}}}
  }
  export const fits=(b,p,hit,o)=>!o.vehicle?.(b,p)`,
 'ride-bike':`import {T} from './kit.js';export const rideBike=async()=>({model:new T.Group(),radius:.3})`,
 passengers:`export const passengers=b=>{b.riders=[];return {update(){},detail(){},driver(){},count:1}}`,
 rider:`export const rider=()=>({})`,warga:`export const person=()=>({}),floor=()=>0`,
 parking:`export const bays=[],walkers=[]`,setelan:`export const level=(n,l)=>l[2]`
}
mkdirSync('qa/tmp-route',{recursive:true})
const bundle='qa/tmp-route/macet.mjs'
await build({stdin:{contents:`export {T,animate} from './kit.js';export {streetFleet} from './street-fleet.js'
 export {mainTraffic} from './traffic.js';export {villageTraffic} from './lalu-lintas.js'
 export {separation} from './contact.mjs';export {mainRoad} from './giliran.mjs'`,resolveDir:'src',sourcefile:'entry.js'},
 bundle:true,format:'esm',platform:'node',outfile:bundle,loader:{'.glb':'empty','.bin':'empty','.jpg':'empty'},logLevel:'error',
 plugins:[{name:'stand-in',setup(b){
  b.onLoad({filter:/[\\/]src[\\/][\w-]+\.js$/},({path})=>{const n=path.match(/([\w-]+)\.js$/)[1];return stand[n]&&{contents:stand[n],resolveDir:'src'}})
 }}]})

globalThis.document={getElementById:()=>({hidden:true})};globalThis.innerHeight=640
let load=0
async function run(place,[x,z],seed,parked,minutes=15,touching=false){
 let r=seed*7919+1
 const random=()=>(r=r*16807%2147483647)/2147483647
 const {T,animate,streetFleet,mainTraffic,villageTraffic,separation,mainRoad}=await import(pathToFileURL(bundle)+'?'+load++)
 const position={x,z},cars=[],trucks=new Set(),dt=.1
 let car,gone=false
 const world=streetFleet({cars,bikes:[],align:b=>b.node.position.set(b.x,0,b.z),position,notice(){},driving:()=>car||null,hit:()=>false,stepping:()=>null,coast(){},fall:null})
 const move=world.move
 world.move=(car,...a)=>{if(!car.local)trucks.add(car);move(car,...a)}
 const ready=mainTraffic(()=>0,position,world)
 while(!ready())await new Promise(done=>setTimeout(done))
 const camera=new T.PerspectiveCamera(50,1.6,.1,900)
 camera.position.set(x,3,z);camera.lookAt(x+1,3,z)
 // Another starting position for every seed.
 for(const f of animate)f(0,camera)
 for(const u of trucks)u.s+=random()*24-12
 const village=villageTraffic(position,world,()=>false)
 const still=new Map(),seen={stop:0,overlap:0,waiting:0,who:''}
 for(let i=1;i<=minutes*600;i++){
  const t=i*dt
  // The player drives the car there within two minutes, as soon as its place is free. In the long run it
  // leaves again. touching: it comes to rest against a truck and pushes that aside.
  const at=parked&&{x:parked[0],z:parked[1],yaw:parked[2],width:1.66,length:4.38},gap=u=>separation(at,u.body||u)
  const pushed=touching&&!car&&t>40&&[...trucks].find(u=>u.dir>0&&u.x!=null&&gap(u)<0&&gap(u)>-.8)
  if(pushed){
   const b=pushed.body||pushed,c=Math.cos(b.yaw),s=Math.sin(b.yaw),side=Math.sign((b.x-at.x)*c-(b.z-at.z)*s)
   while(gap(pushed)<-.03){b.x+=side*c*.01;b.z-=side*s*.01;pushed.shiftX=(pushed.shiftX||0)+side*c*.01;pushed.shiftZ=(pushed.shiftZ||0)-side*s*.01}
   pushed.velocity=0
  }
  if(pushed||parked&&!touching&&t>40+seed*7&&!car&&(minutes>9||[...trucks].some(u=>u.dir>0&&u.x!=null&&Math.hypot((u.body||u).x-parked[0],(u.body||u).z-parked[1])<13))&&!world.some(null,v=>separation(v,{x:parked[0],z:parked[1],yaw:parked[2],width:1.66,length:4.38})<.3)){
   const [px,pz,yaw]=parked,node=new T.Group();node.position.set(px,0,pz)
   cars.push(car={x:px,z:pz,yaw,width:1.66,length:4.38,height:2,kind:'l300',car:true,mpv:true,speed:0,node,model:node,
    bounds:new T.Sphere(new T.Vector3(),2),dash:{root:{}},people:{detail(){},update(){}}})
  }
  if(car&&t>600&&!gone){gone=true;cars.splice(cars.indexOf(car),1)}
  for(const f of animate)f(t,camera)
  if(i%50===0)await new Promise(done=>setImmediate(done))
  seen.waiting+=mainRoad.turns.waiting().filter(w=>w.for&&w.to>=w.from).length?1:0
  for(const u of trucks){
   if(Math.abs(u.velocity)>=.1||!still.has(u))still.set(u,t)
   const stop=t-still.get(u)
   if(stop>seen.stop){seen.stop=stop;seen.who=u.key+' s '+u.s.toFixed(0)}
  }
  if(i%5)continue
  const all=[...car&&!gone?[car]:[],...trucks,...village.filter(u=>u.path&&!u.taken)].map(u=>u.body||u).filter(b=>b.x!=null)
  for(const [j,a] of all.entries())for(const b of all.slice(j+1)){
   if(Math.abs(a.x-b.x)<14&&Math.abs(a.z-b.z)<14)seen.overlap=Math.max(seen.overlap,-separation(a,b))
  }
 }
 console.log(place,'· benih',seed,touching?'· mobil menempel':parked?'· mobil parkir':'','· truk berhenti paling lama',seen.stop.toFixed(0),'dtk',seen.who,'· tumpang',seen.overlap.toFixed(2),'m · bergiliran',(seen.waiting/minutes/6).toFixed(0)+'% waktu')
 assert.equal(trucks.size,12)
 assert(seen.stop<=60,place+': '+seen.who+' stands still for '+seen.stop.toFixed(0)+' s')
 assert(seen.overlap<.06,place+': vehicles overlap by '+seen.overlap.toFixed(2)+' m')
 assert(!parked||car,'The car never found its place')
 assert(seen.waiting,'Nobody ever waited for a turn')
}
const places={200:[1620,-1819],730:[1180,-1547],1376:[1004,-1077],1700:[1117,-785],2940:[176,-139],3126:[-2,-124],3290:[-122,-196]}
const [only,seed=1]=process.argv.slice(2)
for(const [name,p] of Object.entries(places))if(!only||only===name)await run('km '+(name/1000).toFixed(2),p,+seed)
// On the shoulder beside the village office, where qa/cars.mjs leaves the van: the
// driver's door faces the road. The other one stands half on the road.
// Seeds 11 and 20 locked the whole road at km 2.91 before trucks went round a parked car.
for(const s of only==='parkir'?[+seed]:only?[]:[11,20])await run('km 2.91',[208.9,-133.6],s,[206.4,-139.1,-1.37],6)
if(!only||only==='parkir')await run('km 2.91',[208.9,-133.6],+seed,[206.4,-139.1,-1.37],6,true)
if(!only||only==='parkir')await run('km 2.10',[912,-521],+seed,[906.7,-527.4,-1.12])
