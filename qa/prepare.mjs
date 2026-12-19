import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
const osm=JSON.parse(fs.readFileSync('qa/area.json'))
// Extend only the northeast section of the map to the entrance on Jl. Yos Sudarso.
const north=JSON.parse(fs.readFileSync('qa/north.json'))
const known=new Set(osm.elements.map(e=>e.type+e.id))
for(const e of north.elements)if(!known.has(e.type+e.id))osm.elements.push(e)
const dem=gunzipSync(fs.readFileSync('qa/S08E110.hgt.gz'))
const origin=osm.elements.find(n=>n.id===10870179234)
const {lat,lon}=origin,sx=110459,sz=110591
const xy=n=>[Math.round((n.lon-lon)*sx*10)/10,Math.round((lat-n.lat)*sz*10)/10]
const nodes=new Map(osm.elements.filter(n=>n.type==='node').map(n=>[n.id,xy(n)]))
const places=osm.elements.filter(n=>n.tags?.place).map(n=>[n.tags.name,...xy(n),n.id])
const buildings=[],ways=[],areas=[]
for(const w of osm.elements){
 if(!w.nodes||!w.tags)continue
 const t=w.tags,pts=w.nodes.map(id=>nodes.get(id))
 if(!pts.every(Boolean))continue
 if(t.building)buildings.push([w.id,pts.slice(0,-1)])
 else if(t.highway||t.waterway)ways.push([w.id,t.highway||t.waterway,pts])
 else if(t.landuse||t.natural||t.amenity==='parking')areas.push([w.id,t.landuse||t.natural||'parking',pts])
}
const size=361,dx=30,offsetX=-2400,offsetZ=-500
function H(x,z){
 const j= Math.round((lon+x/sx-110)*3600),i=Math.round((-7-lat+z/sz)*3600)
 return dem.readInt16BE(2*(i*3601+j))
}
const heights=Array.from({length:size*size},(_,i)=>H((i%size-180)*dx+offsetX,(Math.floor(i/size)-180)*dx+offsetZ))
console.log(places,buildings.length,ways.length,areas.length,H(0,0),Math.max(...heights.slice(0,60000)))
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v)
console.log(ways.map(([id,k,p])=>[id,k,Math.round(Math.min(...p.map(a=>dist(a,[0,0])))),Math.round(p.slice(1).reduce((s,b,i)=>s+dist(p[i],b),0))]).filter(a=>a[2]<300&&a[3]>100))
fs.writeFileSync('src/map.json',JSON.stringify({lat,lon,sx,sz,places,buildings,ways,areas,size,dx,offsetX,offsetZ,heights}))
