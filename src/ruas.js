import {el} from './controls.js'
import data from './map.json'

export function routeMenu(trip,seek){
 const {approach,trail,legs,office,returnOffice,spring,final,at}=trip
 const [border,turn,straight,fork]=approach.distances.map(d=>d-approach.length)
 const metres=d=>Math.round(d).toLocaleString('id-ID')+' m'
 el('routeIntro').textContent='5 ruas · '+metres(final+approach.length)+' dari depan gapura. Buka ruas lalu pilih titik keberangkatan.'
 const details=[
 [[-approach.length,'Depan gapura · Jl. Yos Sudarso'],[border,'Lanjut ke Jl. Hasan Munadi'],[turn,'Belok kanan di Jl. Hasan Munadi']],
 [[office,'Depan Kantor Desa'],[straight,'Lurus setelah Toko Umi'],[fork,'Belok kiri ke masjid dan makam'],[0,'Masjid Subulussalam'],...trail.landmarks.filter((_,i)=>[2,4,5].includes(i))],
 [[trail.marks[1],'Makam Syekh Hasan Munadi'],...trail.landmarks.filter((_,i)=>[7,10,11,13,14].includes(i))],
 [[spring,'Sendang Kalimah Toyyibah'],[spring+118,'Keluar Gang Mawar'],[trip.forkBack,'Simpang masjid · tetap di jalan utama']],
 [[returnOffice,'Kantor Desa · arah terminal'],[trip.turn,'Belok kiri ke jalan akses'],[trip.entry,'Pintu masuk parkir bus'],[final,'Terminal Bus Nyatnyono']]
 ]
 const rows=[]
 const coords=d=>{const p=at(d);return (data.lat-p.z/data.sz).toFixed(7)+','+(data.lon+p.x/data.sx).toFixed(7)}
 for(const [i,leg] of legs.entries()){
 const box=document.createElement('details')
 box.name='ruas'
 box.innerHTML='<summary><b>0'+(i+1)+'</b>'+leg.from+' <i class="chev"></i> '+leg.to+'<span>'+metres(leg.end-leg.start)+'</span><i class="chev down"></i></summary>'
 for(const [distance,title] of details[i]){
 const b=document.createElement('button')
 b.innerHTML='<span>'+metres(distance-leg.start)+'</span>'+title
 b.onclick=()=>{seek(distance);el('turns').close()}
 b.dataset.stop=distance
 rows.push([distance,b]);box.append(b)
 }
 const url=new URL('https://www.google.com/maps/dir/')
 url.search=new URLSearchParams({api:1,origin:coords(leg.start),destination:coords(leg.end),travelmode:'walking',waypoints:details[i].slice(1).filter(([d])=>d<leg.end).map(([d])=>coords(d)).join('|')})
 const link=document.createElement('a')
 link.href=url;link.target='_blank';link.rel='noopener';link.innerHTML='Bandingkan di Google Maps <i class="chev"></i>'
 box.append(link);el('legs').append(box)
 }
 return s=>{
 const turns=el('turns')
 turns.showModal()
 const current=rows.findLast(([d])=>d<=s)[1]
 for(const [,b] of rows)b.setAttribute('aria-current',b===current?'step':'false')
 current.parentElement.open=true
 turns.scrollTop=0
 current.scrollIntoView({block:'nearest'})
 }
}
