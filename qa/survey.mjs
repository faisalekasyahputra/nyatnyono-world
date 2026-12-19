import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=p=>JSON.parse(readFileSync(p))
const data=read('src/map.json')
const names={},checks=[],angles=[]
for(const f of ['area','north'])for(const {id,tags} of read('qa/'+f+'.json').elements)if(tags?.highway&&tags.name)names[id]=tags.name
for(const f of ['street-checks','street-east','street-west','street-centre','street-east2','street-west2','street-east3']){
 const path='qa/'+f+'.json'
 if(!existsSync(path))continue
 for(const p of read(path)){
  assert(p.lat< -7&&p.lat> -7.3&&p.lon>110&&p.lon<111&&p.note&&p.pano&&Number.isFinite(p.heading),JSON.stringify(p))
  angles.push(p)
  if(!checks.some(v=>v.pano===p.pano))checks.push(p)
 }
}
const samples=[],header=['OSM','jenis','nama_OSM','jarak_m','lat','lon','arah','tautan_Street_View','panorama_terdekat_12m','jarak_ke_panorama_m','catatan_panorama','tautan_panorama','tautan_OSM']
const base='https://www.google.com/maps/@?api=1&map_action=pano&'
let total=0
for(const [id,type,points] of data.ways){
 if(['river','stream'].includes(type))continue
 let dist=0
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],d=Math.hypot(u-x,v-z),n=Math.ceil(d/25)
  if(!n)continue
  const heading=Math.round(Math.atan2(u-x,z-v)*180/Math.PI+360)%360
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,a=x+(u-x)*t,b=z+(v-z)*t
   const lat=+(data.lat-b/data.sz).toFixed(7),lon=+(data.lon+a/data.sx).toFixed(7)
   samples.push({id,type,x:+a.toFixed(2),z:+b.toFixed(2),lat,lon,heading,dist:Math.round(dist+d*t)})
  }
  dist+=d
 }
 total+=dist
}
// Match an observation only once, to the nearest sample. Proximity alone
// cannot establish which branch an image depicts at a junction.
for(const p of checks){
 const delta=q=>Math.hypot((p.lon-q.lon)*data.sx,(p.lat-q.lat)*data.sz)
 const q=samples.reduce((a,b)=>delta(a)<delta(b)?a:b)
 p.distance=+delta(q).toFixed(1)
 if(p.distance<=12&&!q.check)q.check=p
}
const csv=[header,...samples.map(({id,type,lat,lon,dist,heading,check:p})=>[id,type,names[id]||'',dist,lat,lon,heading,base+'viewpoint='+lat+','+lon+'&heading='+heading,p?.pano||'',p?.distance??'',p?.note||'',p?base+'pano='+encodeURIComponent(p.pano)+'&heading='+p.heading:'','https://www.openstreetmap.org/way/'+id])]
writeFileSync('Survei-jalan.csv','\ufeff'+csv.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n'))
const attempts={}, requestLinks={}, owners={}, direct={}, along={}, audit={}, near={},missing=[],elsewhere=[]
for(const f of ['east','centre','west']){
 for(const row of readFileSync('qa/roads-'+f+'.csv','utf8').trim().split(/\r?\n/).slice(1)){
  const [id,lat,lon,heading]=row.split(',')
  owners[id]=f
  requestLinks[id]=base+'viewpoint='+lat+','+lon+'&heading='+heading
 }
 const path='qa/results-'+f+'.json'
 if(!existsSync(path))continue
 for(const [id,pano] of Object.entries(read(path)))if(owners[id]===f)attempts[id]=pano
}
for(const [name,owner] of [['west2','west'],['east3','east']]){
 const extra='qa/results-'+name+'.json'
 if(existsSync(extra))for(const [id,pano] of Object.entries(read(extra))){
  assert.equal(owners[id],owner)
  attempts[id]=pano
 }
}
const tests='qa/street-collisions.json'
if(existsSync(tests))for(const q of read(tests))audit[q.id]=q
const panoURL=p=>base+'pano='+encodeURIComponent(p.pano)+'&heading='+p.heading
const streets=[['OSM','jenis','panjang_m','status_titik','jarak_ke_ruas_m','panorama','catatan','uji_game_tengah_terhalang','uji_game_di_luar','tautan_OSM','nama_OSM','titik_permintaan','hasil_permintaan','ID_panorama_permintaan','jarak_kamera_permintaan_ke_ruas_m','tautan_hasil_permintaan','catatan_hasil_permintaan']]
const obs=[['lat','lon','arah','panorama','catatan','id_panorama','ruas_diminta_jika_dicatat']]
for(const p of angles)obs.push([p.lat,p.lon,p.heading,panoURL(p),p.note,p.pano,p.way??''])
for(const [id,type,line] of data.ways){
 if(['river','stream'].includes(type))continue
 const close=new Set()
 const asked=attempts[id],index=asked?checks.findIndex(p=>p.pano===asked):-1
 const angle=angles.find(p=>p.pano===asked&&Number(p.way)===id)??checks[index]
 if(index>=0)direct[id]=index
 let best=Infinity,length=0,nearest,requestedDist=Infinity
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[a,b]=line[i],u=a-x,v=b-z,n=Math.hypot(u,v)
  if(!n)continue
  length+=n
  for(const p of checks){
   const dx=(p.lon-data.lon)*data.sx-x,dz=(data.lat-p.lat)*data.sz-z
   const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(n*n)))
   const d=Math.hypot(dx-t*u,dz-t*v)
   if(d<=12)close.add(p)
   if(d<best){best=d;nearest=p}
   if(asked===p.pano)requestedDist=Math.min(requestedDist,d)
  }
 }
 const checked=best<=12
 if(checked){
  near[id]=checks.indexOf(nearest)
  if(close.size>1)along[id]=[...close].map(p=>checks.indexOf(p))
 }
 else if(attempts[id]===null)missing.push(id)
 else if(attempts[id])elsewhere.push(id)
 const status=checked?'Ada panorama dalam 12 m':attempts[id]===null?'Panorama tidak muncul saat dicek':attempts[id]?'Kamera di luar ruas':'Belum terverifikasi'
 const result=asked===undefined?(checked?'Dicocokkan dengan panorama sekitar':'Belum dicoba'):asked===null?'Tidak muncul':index<0?'Catatan belum tersedia':requestedDist<=12?'Kamera dalam 12 m':'Kamera di luar 12 m'
 streets.push([id,type,Math.round(length),status,best.toFixed(1),checked?panoURL(nearest):'',checked?nearest.note:'',audit[id]?.blocked??'',audit[id]?.outside??'','https://www.openstreetmap.org/way/'+id,names[id]||'',requestLinks[id]||'',result,asked||'',index<0?'':requestedDist.toFixed(1),angle?panoURL(angle):'',angle?.note||''])
}
function output(name,rows){
 writeFileSync(name,'\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'))
}
output('Survei-ruas.csv',streets)
output('Panorama.csv',obs)
console.log('Nearby roads',Object.keys(near).length,'no panorama',missing.length,'distant',elsewhere.length,'unverified',streets.filter(r=>r[3]==='Belum terverifikasi').length)
writeFileSync('src/survey-data.json',JSON.stringify({names,checks,near,direct,along,missing,elsewhere,km:+(total/1000).toFixed(1)}))
const count=new Set(samples.map(p=>p.id)).size
console.log({count,total,samples:samples.length,checks:checks.length,matched:samples.filter(p=>p.check).length})
assert.equal(count,data.ways.filter(w=>!['river','stream'].includes(w[1])).length)
const inRange=Object.keys(near).length,unknown=count-inRange-missing.length-elsewhere.length
const num=n=>n.toLocaleString('id-ID')
const tested=Object.keys(owners).filter(id=>id in attempts)
const auditSum=key=>num(Object.values(audit).reduce((s,v)=>s+v[key],0))
const report=[
 '# Cakupan pemeriksaan jalan Nyatnyono',
 '',
 'Peta permainan memuat **'+count+' ruas** sepanjang '+num(Math.round(total/10)/100)+' km. Sebagian ruas berlanjut ke luar batas permainan. Panjang diukur mengikuti garis tengah OpenStreetMap pada bidang mendatar.',
 '',
 'Pemeriksaan menggabungkan '+angles.length+' catatan dari '+checks.length+' panorama unik dengan geometri tiap ruas. Sebanyak '+(count-Object.keys(owners).length)+' ruas sudah dekat dengan kamera pada pemeriksaan awal. Tim meminta panorama di '+tested.length+' dari '+Object.keys(owners).length+' ruas sisanya, menggunakan titik tengah segmen lurus terpanjang sebagai acuan pencarian.',
 '',
 '| Hasil berdasarkan jarak terdekat ke garis jalan | Ruas |',
 '| --- | ---: |',
 '| Setidaknya satu posisi kamera dalam 12 m | '+inRange+' |',
 '| Tidak ada kamera dalam 12 m, pencarian tidak menampilkan panorama | '+missing.length+' |',
 '| Tidak ada kamera dalam 12 m, pencarian mengarah ke tempat lain | '+elsewhere.length+' |',
 '| Belum ada hasil | '+unknown+' |',
 '',
 'Satu kamera di persimpangan bisa berdekatan dengan beberapa ruas. Jarak 12 m hanya membantu mencari referensi. Satu panorama dapat dilihat dari beberapa arah. Arah kamera, perubahan kondisi sejak foto diambil, serta bangunan yang menutupi pandangan membatasi apa yang dapat dipastikan. Foto kontribusi pengguna dapat muncul dalam hasil.',
 '',
 '## Membandingkan dengan permainan',
 '',
 '- [Survei jalan di World](World.html#survei) membuka peta interaktif. Pilih **Perlu foto** untuk melihat ruas yang belum punya panorama dekat, lalu pilih garis jingga untuk menelusuri titik pencarian.',
 '- [Survei per ruas](Survei-ruas.csv) membedakan kamera terdekat dan hasil permintaan Street View. Kolom jarak memakai meter. Tautan titik permintaan berlaku untuk kelompok yang ditelusuri setelah pemeriksaan awal.',
 '- [Panorama](Panorama.csv) memuat posisi kamera, arah dalam derajat searah jarum jam dari utara, tautan dan catatan visual. [Catatan perjalanan](SURVEI-RUTE.md) merangkum jalur utama.',
 '- [Daftar titik jalan](Survei-jalan.csv) memuat '+num(samples.length)+' tautan pencarian dengan jarak antartitik maksimal 25 m. Itu adalah daftar titik untuk penelusuran lanjutan. Catatan hanya disematkan ke satu sampel terdekat per kamera dalam radius 12 m, maksimal satu catatan per sampel.',
 '',
 '## Pengujian di dunia 3D',
 '',
 'Garis tengah jalan diuji setiap maksimal 0,5 m. Ada '+auditSum('clear')+' titik bebas, '+auditSum('blocked')+' titik terhalang objek statis dan '+auditSum('outside')+' titik di luar dunia permainan. Tes ini tidak mengukur lebar kendaraan, ruang belok atau lalu lintas.',
 '',
 'Sumber geometri © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Acuan visual melalui [Google Street View](https://www.google.com/maps/).',
 ''
]
writeFileSync('CAKUPAN.md',report.join('\n'))
if(process.argv.includes('--final')){
 assert.equal(unknown,0)
 assert.deepEqual(tested.sort(),Object.keys(owners).sort())
 assert.equal(Object.keys(audit).length,count)
 assert.equal(auditSum('blocked'),'0')
 assert(!streets.some(r=>r[12]==='Catatan belum tersedia'))
}
