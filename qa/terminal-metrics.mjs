// Run from the project root. No network access and no writes.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

const {lat,lon,sx,sz,areas,ways}=JSON.parse(readFileSync('src/map.json','utf8'))
const hgt=gunzipSync(readFileSync('qa/S08E110.hgt.gz'))
const side=3601
assert.equal(hgt.length,side*side*2)
const lot=areas.find(([id])=>id===1396544933)[2]
const [entrance,end]=ways.find(([id])=>id===623697088)[2]
assert.deepEqual(lot[0],lot.at(-1))
const pin=[(110.3857457-lon)*sx,(lat+7.1479999)*sz]
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const perimeter=lot.slice(0,-1)
const area=Math.abs(perimeter.reduce((sum,[x,z],i)=>sum+x*lot[i+1][1]-z*lot[i+1][0],0))/2
const dx=(end[0]-entrance[0])/distance(entrance,end),dz=(end[1]-entrance[1])/distance(entrance,end)
const span=(a,b)=>{
 const projection=perimeter.map(([x,z])=>a*x+b*z)
 return Math.max(...projection)-Math.min(...projection)
}

// S08E110 is a one-arcsecond grid whose northwest sample is 7°S, 110°E.
function elevation(latitude,longitude){
 const x=(longitude-110)*3600,z=(-7-latitude)*3600
 const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
 const sample=(u,v)=>{
  assert(u>=0&&v>=0&&u<side&&v<side)
  const value=hgt.readInt16BE(2*(v*side+u))
  assert.notEqual(value,-32768)
  return value
 }
 return (1-b)*((1-a)*sample(i,j)+a*sample(i+1,j))+b*((1-a)*sample(i,j+1)+a*sample(i+1,j+1))
}
const extreme=(axis,sign)=>perimeter.reduce((p,q)=>sign*p[axis]>sign*q[axis]?p:q)
const points={Pin:pin,Utara:extreme(1,-1),Timur:extreme(0,1),Selatan:extreme(1,1),Barat:extreme(0,-1),Akses:entrance}
console.log('Luas (m²)',area.toFixed(2),'Bentang sejajar dan melintang (m)',span(dx,dz).toFixed(1),span(-dz,dx).toFixed(1))
console.log('Jarak lurus akses ke pin (m)',distance(pin,entrance).toFixed(2))
console.table(Object.entries(points).map(([titik,[x,z]])=>{
 const lintang=lat-z/sz,bujur=lon+x/sx
 return {titik,lintang:lintang.toFixed(7),bujur:bujur.toFixed(7),mdpl:elevation(lintang,bujur).toFixed(1)}
}))
