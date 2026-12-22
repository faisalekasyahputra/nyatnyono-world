import {market,lotAngle as turn} from './warung.js'
import {pedestrian,bay as registerParking} from './parking.js'
import {T,PI,group,box,pole,rod,mesh,texture,scene,animate,lantern} from './kit.js'
import {fleet} from './bussid.js'
import data from './map.json'
import {omprengan,vespa} from './garasi.js'

const wood=0x76533b
const level=new URLSearchParams(location.search).get('suasana')
export const density=level==='sepi'?0:level==='foto'?1:2
function paving(lot){
 const tile=texture(512,512,(c,w,h)=>{
 c.fillStyle='#857d70';c.fillRect(0,0,w,h)
 for(let j=-1;j<=16;j++)for(let i=-1;i<=16;i++){
 const x=32*i,y=32*j+(i%2?16:0),tone=166+Math.round(8*Math.cos(i*2+j*87))
 c.fillStyle='rgb('+tone+','+(tone-8)+','+(tone-21)+')'
 c.beginPath()
 for(const [u,v] of [[-19,0],[-12,-15],[12,-15],[19,0],[12,15],[-12,15]])c.lineTo(x+u,y+v)
 c.closePath();c.fill()
 c.strokeStyle='#d3c4a855';c.stroke()
 }
 let seed=9782
 const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 for(let i=0;i<42000;i++){c.fillStyle=i%2?'#20160921':'#ffffef1c';c.fillRect(w*rnd(),h*rnd(),1.6,1.6)}
 })
 tile.repeat.set(.23,.26)
 const boundary=data.areas.find(([id])=>id===1396544933)[2].map(([x,z])=>{
 const a=x-202.9,b=z+249.6
 return new T.Vector2(a*Math.cos(turn)-b*Math.sin(turn),-a*Math.sin(turn)-b*Math.cos(turn))
 })
 const ground=mesh(lot,new T.ShapeGeometry(new T.Shape(boundary)),new T.MeshLambertMaterial({map:tile}),0,.014,0)
 ground.rotation.x=-PI/2;ground.castShadow=false
}

function kiosks(lot,label,hip){
 market(lot,label,hip)
 const hall=group(lot,-26,0,26,PI)
 box(hall,0x9ac571,0,2.43,0,29,5.11,5.4)
 hip(hall,0,5.02,0,30,6.41,1.6,.86)
 for(let i=-6;i<=6;i++){
 box(hall,0x30403d,i*2.21,3.9,2.72,1.39,1.51,.09)
 box(hall,0xeee0bc,i*2.21,3.85,2.79,.062,1.58,.09)
 }
 // Food cart near the turquoise coach.
 const cart=group(lot,-15.1,0,10.9,.31)
 box(cart,0x3b938d,0,.58,0,1.25,.76,.68)
 for(const s of [-1,1]){
 pole(cart,0x29272a,-.27,.29,.373*s,.28,.065).rotation.x=PI/2
 pole(cart,0xc1c1bb,-.27,.29,.416*s,.21,.04).rotation.x=PI/2
 for(const a of [-1,1])pole(cart,wood,.56*a,1.395,.29*s,.026,.95)
 }
 for(let i=0;i<5;i++)pole(cart,0xf1b938,-.43+i*.21,1.098,0,.089,.26)
 box(cart,0xe9b837,0,1.86,0,1.53,.08,.94)
 box(cart,0xc04232,0,1.775,.45,1.51,.115,.06)
 for(let i=0;i<2;i++){
 const lamp=group(lot,-8.65-58*i,0,16.95)
 pole(lamp,0x6d716f,0,3.42,0,.064,6.9)
 rod(lamp,0x6d716f,[0,6.52,0],[0,7.2,-1.55],.048)
 box(lamp,0xf1eacc,0,7.15,-1.52,.28,.134,.68)
 lantern(lamp,0,7.05,-1.52,{post:[0,0,0]})
 }
}

const palette=[[0x27364a,0x182236],[0xcd547d,0x903462],[0xe7d8c3,0x857481],[0x41817b,0x2c4147],[0x993f37,0x544048],[0xe5d4aa,0x644239],[0xa99aa4,0xd6cbd1],[0x67888e,0x333d56]]
function crowds(lot,pilgrim,world){
 const walkers=group(scene,...lot.position,turn)
 const moving=[]
 const person=(g,x,z,a,i)=>{
 const [top,cloth]=palette[i%palette.length]
 return pilgrim(g,x,z,a,top,cloth,i%4!==3&&i%5!==0)
 }
 const clusters=[[-22.3,8.5,4],[-24,3.44,2],[-14.52,10.09,3],[-37.72,7.82,5],[-12.1,.17,3],[-51,1.08,3],[-60,7.36,4],[-29.6,8,3],[-51.47,7.63,5],[-65,2.19,4]]
 let count=0
 for(const [x,z,n] of clusters.slice(0,[2,7,10][density])){
 for(let j=0;j<n;j++){
 const a=j*PI*2/n+.42
 const {actor,pose}=person(world?walkers:lot,x+.77*Math.sin(a),z+.77*Math.cos(a),a+PI,count++)
 actor.position.y=.015;pose(j*.91,0)
 if(world)pedestrian(actor,true,'lot-'+x+'-'+z+'-'+j,'Parkir bus')
 }
 }
 for(let i=0;i<[2,5,9][density];i++){
 const z=4.45+(i%4)*.665
 const {actor,step}=person(walkers,0,z,0,i+2)
 actor.position.y=.015
 const walkTime=world?pedestrian(actor,false,'terminal-'+i,'Terminal bus'):t=>t
 moving.push({actor,step,walkTime,start:-12.5,span:43,v:.92})
 }
 animate.push((t,camera)=>{
 const clock=t
 walkers.visible=walkers.position.distanceToSquared(camera.position)<126**2
 if(!walkers.visible)return
 moving.forEach(({actor,step,start,span,v,walkTime},i)=>{
 const t=walkTime(clock)
 const phase=(t*v+i*6.72)%(2*span+4),reverse=phase>span+2
 const d=phase%(span+2),s=Math.min(d,span)
 actor.position.z=4.26+(i%4)*.721+(reverse?.155:-.155)*Math.min(1,(span-s)*2,s*2)
 actor.position.x=reverse?start-span+s:start-s
 actor.rotation.y=(reverse?PI/2:-PI/2)+PI*T.MathUtils.smoothstep(d,span,span+2)
 step(s,T.MathUtils.smoothstep(Math.min(d,span-d),0,.48),t*5+i)
 })
 })
 return count+moving.length
}

export function terminal(root,H,label,hip,{pilgrim,contact,scooter,world,batch}){
 const lot=group(root,202.9,H(191.06,-249.73),-249.6,turn)
 paving(lot)
 kiosks(lot,label,hip)
 // HD and SHD tour buses only. The blue coach faces the stalls as in the panorama.
 const bays=[
 [-20.1,13.95,3,-.15],
 [-41.2,13.67,2,PI-.14],
 [-27.1,13.87,0,PI-.11],
 [-57,13.45,4,PI-.16],
 [-34.2,13.97,1,PI-.11],
 [-49.1,13.62,2,PI-.14],
 [-64.4,13.04,5,PI-.14],
 [-71.8,11.78,0,PI-.14]
 ]
 const activeBays=bays.slice(0,[2,4,8][density])
 if(density)activeBays.push([14,-2,5,-PI/2-.07,.84])
 const buses=group(scene,...lot.position,turn)
 for(const [u,v,id,a,h=.018] of activeBays){
 const stop=group(lot,u,h,v,a)
 if(world)registerParking(stop,'bus'+(id||''),u===-20.1||u===-41.2)
 else contact(stop,0,0,0,4.3,14)
 }
 if(world)document.body.dataset.buses=activeBays.map(b=>b[2]).join(',')
 else fleet().then(models=>{
 for(const [u,v,id,a,h=.018] of activeBays){
 const bus=models[id].clone()
 bus.position.set(u,h,v);bus.rotation.y=a
 buses.add(bus)
 }
 batch(buses,scene,100);scene.remove(buses)
 document.body.dataset.buses=activeBays.map(b=>models[b[2]].name).join(',')
 },e=>console.error('BUSSID',e))
 for(let i=0;i<3;i++){
 const p=lot.localToWorld(new T.Vector3(-31.2-i*1.26,.04,-1.13))
 scooter(root,p.x,p.y,p.z,turn+2.73,0xc62828)
 }
 // A separate visitor's scooter, parked between the stalls and the first van.
 if(!world){
 const bay=group(lot,-12.25,.019,1.93,1.11)
 contact(bay,0,0,0,1.33,2.46)
 const parkingPoint=bay.getWorldPosition(new T.Vector3())
 vespa().then(m=>{
 m.position.copy(parkingPoint);m.rotation.y=turn+bay.rotation.y;scene.add(m)
 },e=>console.error('Vespa',e))
 }
 // Keep a solid volume for World while the shared L300 geometry decodes.
 const vans=group(scene,...lot.position,turn)
 const n=[2,5,6][density]
 for(let i=0;i<n;i++){
 const stop=group(lot,-16.7-i*6.01,.019,1.69+.19*Math.sin(i*42),PI/2-.05*Math.cos(i))
 if(world){registerParking(stop,'l300',i%2===0);continue}
 contact(stop,0,0,0,2.9,5.4)
 omprengan().then(van=>{
 van.position.copy(stop.position);van.rotation.copy(stop.rotation)
 van.traverse(m=>{
 if(!m.isMesh)return
 m.castShadow=m.receiveShadow=true
 if((i===3||i===5)&&m.material.name==='Putih mutiara'){
 m.material=m.material.clone()
 m.material.color.setHex(i===3?0x326456:0xc7cfc1)
 }
 })
 vans.add(van)
 if(vans.children.length===n){batch(vans,scene,1000);scene.remove(vans)}
 },e=>console.error('L300',e))
 }
 const people=crowds(lot,pilgrim,world)
 document.body.dataset.terminal=[activeBays.length,n,people].join(',')
}
