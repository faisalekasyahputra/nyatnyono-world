import fs from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
// Builds src/map.json from files in this folder. No network access.
//   node qa/prepare.mjs                  repeat the import
//   node qa/prepare.mjs jawaban.json     first store a new Overpass answer
// The answer comes from https://overpass-api.de/api/interpreter with this query:
const query='[out:json][timeout:120];(way["building"](-7.158,110.369,-7.131,110.401);way["highway"](-7.158,110.369,-7.131,110.401););out geom;'
const store='qa/osm-jalan-bangunan.json.gz'
if(process.argv[2]){
 const raw=JSON.parse(fs.readFileSync(process.argv[2]))
 const keep=['building','highway','width','lanes','surface','name','bridge']
 const elements=raw.elements.filter(e=>e.type==='way'&&e.geometry&&(e.tags?.building||e.tags?.highway)).map(({id,tags,geometry})=>({
  id,tags:Object.fromEntries(keep.filter(k=>tags[k]).map(k=>[k,tags[k]])),geometry:geometry.map(({lat,lon})=>[lat,lon])
 })).sort((a,b)=>a.id-b.id)
 if(elements.length<4000)throw Error('Jawaban Overpass tidak lengkap')
 const time=raw.osm3s?.timestamp_osm_base
 fs.writeFileSync(store,gzipSync(JSON.stringify({source:'© OpenStreetMap contributors, ODbL 1.0',time,query,elements}),{level:9}))
}
const fresh=JSON.parse(gunzipSync(fs.readFileSync(store)))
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
// The newer file covers only streets and buildings. Known ids keep their place in
// the list, new ones follow. Ids that OSM has dropped stay: other files name them.
const number=v=>Number.isFinite(parseFloat(v))?parseFloat(v):undefined
const facts=t=>{
 const out=JSON.parse(JSON.stringify({width:number(t.width),lanes:number(t.lanes),surface:t.surface,name:t.name}))
 return Object.keys(out).length?[out]:[]
}
const place=(list,item)=>{const i=list.findIndex(o=>o[0]===item[0]);if(i<0)list.push(item);else list[i]=item}
for(const {id,tags,geometry} of fresh.elements){
 const pts=geometry.map(([lat,lon])=>xy({lat,lon}))
 if(tags.building)place(buildings,[id,pts.slice(0,-1)])
 // The fourth entry holds what surveyors wrote about the street itself.
 else place(ways,[id,tags.highway,pts,...facts(tags)])
}
const size=361,dx=30,offsetX=-2400,offsetZ=-500
function H(x,z){
 const j= Math.round((lon+x/sx-110)*3600),i=Math.round((-7-lat+z/sz)*3600)
 return dem.readInt16BE(2*(i*3601+j))
}
const heights=Array.from({length:size*size},(_,i)=>H((i%size-180)*dx+offsetX,(Math.floor(i/size)-180)*dx+offsetZ))
console.log('OSM',fresh.time,places,buildings.length,ways.length,areas.length,H(0,0),Math.max(...heights.slice(0,60000)))
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v)
console.log(ways.map(([id,k,p])=>[id,k,Math.round(Math.min(...p.map(a=>dist(a,[0,0])))),Math.round(p.slice(1).reduce((s,b,i)=>s+dist(p[i],b),0))]).filter(a=>a[2]<300&&a[3]>100))
fs.writeFileSync('src/map.json',JSON.stringify({lat,lon,sx,sz,places,buildings,ways,areas,size,dx,offsetX,offsetZ,heights}))
