import {data} from './geo.js'
import {roofs} from './tapak.js'
import {validate,covered} from '../registry.mjs'
import {inside} from './warga.js'
const server=document.body.hasAttribute('data-server')
export const el=id=>document.getElementById(id)
export const coords=(x,z)=>({lat:+(data.lat-z/data.sz).toFixed(7),lon:+(data.lon+x/data.sx).toFixed(7)})
export const local=({lat,lon})=>({x:(lon-data.lon)*data.sx,z:(data.lat-lat)*data.sz})
export const reachable=(x,z)=>{const p=coords(x,z);return covered(p.lat,p.lon)}
const mode=server?'SQLite lokal':'IndexedDB di browser ini'
let openDB
async function api(method='GET',input){
 if(server){
 const response=await fetch('/api/houses',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})
 const result=await response.json()
 if(!response.ok)throw Error(result.error||'Database tidak dapat diakses.')
 return result
 }
 openDB??=new Promise((ok,fail)=>{
 const r=indexedDB.open('NyatnyonoWorld',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('homes',{keyPath:'id'}).createIndex('position',['lat','lon'],{unique:true})
 r.onerror=()=>fail(Error('Penyimpanan browser tidak tersedia.'))
 r.onsuccess=()=>ok(r.result)
 })
 const db=await openDB
 return new Promise((ok,fail)=>{
 const tx=db.transaction('homes',method==='GET'?'readonly':'readwrite'),store=tx.objectStore('homes')
 let result
 if(method==='GET'){const r=store.getAll();r.onsuccess=()=>result={mine:r.result.sort((a,b)=>b.created.localeCompare(a.created)),shared:[]}}
 if(method==='POST'){
 result={...validate(input),id:crypto.randomUUID(),created:new Date().toISOString(),status:'Menunggu'}
 store.add(result)
 }
 if(method==='DELETE')store.delete(input.id)
 tx.oncomplete=()=>ok(result)
 tx.onabort=()=>fail(Error(tx.error?.name==='ConstraintError'?'Titik sudah ada di Rumah saya.':'Penyimpanan gagal. Coba lagi.'))
 })
}
// Reuse the same projected metre coordinates for the minimap and the location picker.
const shapes=[]
for(const [id,t,p] of [...roofs.map(([id,p])=>[id,'roof',p]),...data.ways]){
 const path=new Path2D()
 for(let i=0;i<p.length;i++)i?path.lineTo(...p[i]):path.moveTo(...p[i])
 const xx=p.map(v=>v[0]),zz=p.map(v=>v[1])
 shapes.push({t,path,left:Math.min(...xx),right:Math.max(...xx),top:Math.min(...zz),bottom:Math.max(...zz)})
}
export function drawMap(canvas,x,z,scale,houses=[],angle=null){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,r=w/(2*scale),d=h/(2*scale)
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#ccdca9';c.fillRect(0,0,w,h)
 c.translate(w/2,h/2);c.scale(scale,scale);c.translate(-x,-z)
 c.lineCap=c.lineJoin='round'
 for(const q of shapes){
 if(q.right<x-r||q.left>x+r||q.top>z+d||q.bottom<z-d)continue
 if(q.t==='roof'){c.fillStyle='#b88864';c.fill(q.path)}
 else{
 c.strokeStyle=q.t==='stream'?'#73b4b0':'#fff7dd'
 c.lineWidth=Math.max(1.8/scale,q.t==='tertiary'?6.8:q.t==='residential'?4.4:2.8);c.stroke(q.path)
 }
 }
 c.save();c.translate(185,-153);c.rotate(-.05);c.fillStyle='#23634d';c.fillRect(-8.7,-5.5,17.4,11);c.restore()
 for(const h of houses){
 if(h.status==='Ditolak')continue
 const p=local(h);c.fillStyle=h.status==='Menunggu'?'#d88e10':'#007361'
 c.beginPath();c.arc(p.x,p.z,9/scale,0,Math.PI*2);c.fill()
 }
 c.setTransform(1,0,0,1,w/2,h/2)
 c.font='bold 24px Arial';c.textAlign='center';c.fillStyle='#183f35';c.fillText('U',0,-h/2+31)
 c.lineWidth=4;c.strokeStyle='white';c.fillStyle='#be4928'
 c.beginPath()
 if(angle===null){c.arc(0,-21,16,0,Math.PI*2);c.lineTo(0,0);c.lineTo(-15,-19)}
 else{c.rotate(-angle);c.moveTo(-16,10);c.lineTo(0,-8);c.lineTo(16,10);c.lineWidth=17;c.lineJoin=c.lineCap="round";c.stroke();c.strokeStyle="#14644d";c.lineWidth=10;c.stroke();return}
 c.fill();c.stroke()
}
function picker(form,origin){
 const map=el('map'),lat=form.elements.lat,lon=form.elements.lon
 const size=()=>{map.width=map.clientWidth*2;map.height=map.clientHeight*2}
 size()
 let x,z,scale=4,drag
 const paint=()=>drawMap(map,x,z,scale)
 function select(p){
 x=p.x;z=p.z
 const a=coords(x,z);lat.value=a.lat;lon.value=a.lon
 paint()
 }
 select(origin)
 el('savedPoint').onclick=()=>select(origin)
 function zoom(v){scale=Math.max(.25,Math.min(27,scale*v));paint()}
 el('plus').onclick=()=>zoom(1.65);el('minus').onclick=()=>zoom(.606)
 map.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.76:1.32)}
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag={u:e.clientX,v:e.clientY,x,z}}
 map.onpointermove=e=>{
 if(!drag)return
 select({x:drag.x-(e.clientX-drag.u)*2/scale,z:drag.z-(e.clientY-drag.v)*2/scale})
 }
 map.onpointerup=e=>{
 if(drag&&Math.hypot(e.clientX-drag.u,e.clientY-drag.v)<4){
 const b=map.getBoundingClientRect()
 select({x:drag.x+(e.clientX-b.left-b.width/2)*2/scale,z:drag.z+(e.clientY-b.top-b.height/2)*2/scale})
 }
 drag=null
 }
 map.onlostpointercapture=()=>drag=null
 lat.oninput=lon.oninput=()=>{
 const p={lat:lat.valueAsNumber,lon:lon.valueAsNumber}
 if(covered(p.lat,p.lon)){({x,z}=local(p));paint()}
 }
}
export function registration({show,close,update,go,desk,atDesk,position}){
 let rows=[],shared=[],origin=null,problem='',busy=false
 function sync(){update([...rows,...shared])}
 async function refresh(){
 try{const data=await api();rows=data.mine;shared=data.shared;problem='';sync()}
 catch{problem='Database tidak dapat dibuka. Periksa server atau izin penyimpanan browser.'}
 }
 const ready=refresh()
 function form(){
 if(!atDesk()){origin={...position};desk();return}
 const main=show('Pendaftaran rumah')
 main.append(el('form').content.cloneNode(true))
 const f=el('request')
 picker(f,origin||position)
 el('privacy').textContent=mode+'. '+(server?'Alamat hanya untuk profil browser ini dan pengelola lokal.':'Mode mandiri. Pengajuan hanya tersimpan di browser ini, tanpa pengiriman ke pengelola.')+' Simulasi, bukan bukti kepemilikan.'
 f.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const raw=Object.fromEntries(new FormData(f))
 for(const k of ['lat','lon','lantai'])raw[k]=Number(raw[k])
 raw.consent=f.elements.consent.checked
 busy=true;el('submit').disabled=true;el('error').textContent=''
 try{
 const row=validate(raw),p=local(row),q=inside(p.x,p.z)
 if(Math.abs(q.x)<10&&q.z>-7&&q.z<9)throw Error('Titik masih di Balai Desa. Pindahkan ke rumah Anda.')
 if([...rows,...shared].some(h=>h.status!=='Ditolak'&&Math.hypot(local(h).x-p.x,local(h).z-p.z)<3))throw Error('Sudah ada pengajuan di dekat titik ini.')
 await ready
 if(problem)await refresh()
 if(problem)throw Error(problem)
 const saved=await api('POST',raw)
 rows.unshift(saved);origin=null;sync();problem=''
 if(f.isConnected)list(saved.id)
 }catch(err){if(f.isConnected)el('error').textContent=err.message}
 finally{busy=false;f.querySelector('#submit').disabled=false}
 }
 }
 function list(saved){
 const main=show(saved?'Pengajuan tersimpan':'Rumah saya')
 const p=document.createElement('p')
 p.textContent=problem||(mode+' · '+(rows.length?'Ketuk Lihat untuk menuju titik rumah. Pin kuning berarti menunggu persetujuan.':'Belum ada pengajuan di profil browser ini. Daftarkan rumah melalui loket Balai Desa.'))
 main.append(p)
 if(!server){
 const hint=document.createElement('p');hint.className='micro'
 hint.textContent='Mode mandiri. Untuk memakai database SQLite dan persetujuan pengelola, buka Mulai Nyatnyono World.cmd dari folder proyek. Data kedua mode tersimpan terpisah.'
 main.append(hint)
 }
 for(const r of rows){
 const card=document.createElement('div');card.className='card'
 const text=document.createElement('div')
 text.textContent=r.alamat+' · '+r.dusun+' · RT '+r.rt+' / RW '+r.rw+' · '+r.lantai+' lantai · '+r.warna
 const status=document.createElement('small')
 status.textContent=r.status+' · '+r.id.slice(0,8)
 text.prepend(status);card.append(text)
 const b=document.createElement('button');b.textContent='Lihat di desa'
 b.onclick=()=>{close();go(local(r))}
 const del=document.createElement('button');del.className='danger';del.textContent='Hapus'
 del.onclick=async()=>{
 if(del.textContent==='Hapus'){del.textContent='Ya, hapus';return}
 del.disabled=true
 try{await api('DELETE',{id:r.id});rows=rows.filter(a=>a.id!==r.id);sync();card.isConnected&&list()}
 catch{del.disabled=false;p.textContent='Penghapusan gagal. Silakan coba lagi.'}
 }
 card.append(b,del);main.append(card)
 }
 const add=document.createElement('button');add.className='primary'
 add.textContent=atDesk()?'Daftarkan rumah':'Ke loket Balai Desa'
 add.onclick=()=>{close();form()}
 main.append(add)
 }
 el('my').onclick=async()=>{await ready;await refresh();list()}
 return {form,mark(){origin={...position};desk()},clear(){origin=null}}
}
