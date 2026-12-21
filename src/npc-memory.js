// Stable role/route keys survive changes in loading order and graphics density.
export const residents=new Map(),saved=new Map(),pending=new Map()
const day=86400000,minute=60000
const first='Sari Dimas Nuri Raka Ratih Adi Sekar Bima Rini Bayu Dewi Jati Rani Bagas Tia Yudi Intan Eko Ayu Fajar'.split(' ')
const last='Lestari Wijaya Utami Pratama Santoso Wibowo Nugraha Setiawan Hidayat Kusuma Rahayu Pertiwi Saputra Mulyani'.split(' ')
const trades=['Petani','Penjahit','Pedagang','Guru','Perajin','Pekebun']
const tasks=['Merawat tanaman','Menjahit pesanan','Melayani pembeli','Mengajar','Membuat kerajinan','Merawat kebun']
const traits=['Sabar','Ramah','Sigap','Teliti']
const hash=id=>[...id].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261)
let planner,reserve,loaded=false
export function schedule(make,hold){
 planner=make;reserve=hold
}
function plan(r){
 if(!planner||r.day)return
 r.day=planner(r.data,hash(r.id))
 queue(r)
}
let db,status='Membuka database…',scheduled=false,enabled=false
const local=t=>t+7*3600000
const fmt=m=>String(Math.floor(m/60)%24).padStart(2,'0')+'.'+String(m%60).padStart(2,'0')
const stamp=t=>new Date(t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
export function resident(id,role,location,task,name){
 if(residents.has(id))return residents.get(id)
 const n=hash(id),k=n%trades.length
 const data={id,name:name||first[n%first.length]+' '+last[(n>>>9)%last.length],role:role||trades[k],location,task:task||tasks[k],
  trait:traits[(n>>>6)%4],start:360+15*((n>>>4)%13),created:Date.now(),events:[],counts:{}}
 const r={id,data,rate:1}
 residents.set(id,r)
 if(saved.has(id))r.data=structuredClone(saved.get(id))
 refresh(r)
 if(!saved.has(id))queue(r)
 if(loaded)plan(r)
 return r
}
function refresh(r,now=Date.now()){
 const d=r.data,m=Math.floor(local(now)%day/minute),a=d.start,b=a+480
 const completed=t=>Math.floor((local(t)-b*minute)/day)
 d.shifts=Math.max(0,completed(now)-completed(d.created))
 d.level=1+Math.min(9,Math.floor((d.shifts+(d.counts.pass||0)+(d.counts.sale||0)+(d.counts.desk||0))/3))
 d.activity=m<a-60?'Istirahat':m<a?'Bersiap bekerja':m<a+240?d.task:m<a+285?'Istirahat siang':m<b?d.task:m<b+90?'Pulang dan berbelanja':m<1200?'Bersama keluarga':'Istirahat'
 if(r.day)d.activity=r.day.state(local(now)%day/1000).label
 r.rate=(d.activity===d.task?1.08+.01*(d.level-1):d.activity.startsWith('Istirahat')?.66:.92)*(d.trait==='Sigap'?1.1:d.trait==='Sabar'?.92:1)
 r.sync?.(d)
}
function apply(d,event){
 d.counts[event.kind]=(d.counts[event.kind]||0)+1
 d.events=[event,...d.events].slice(0,12)
}
export function remember(r,kind,text){
 if(!r)return
 const e={kind,text,time:Date.now()}
 apply(r.data,e);refresh(r);queue(r,e)
}
function queue(r,e){
 if(!pending.has(r))pending.set(r,[])
 if(e)pending.get(r).push(e)
 if(db&&!scheduled){scheduled=true;queueMicrotask(flush)}
}
function fail(){loaded=true;for(const r of residents.values())plan(r);status='Penyimpanan gagal · perubahan hanya di sesi ini';db=null}
function flush(){
 scheduled=false
 if(!db||!pending.size)return
 try{
 const tx=db.transaction('residents','readwrite'),store=tx.objectStore('residents')
 tx.onabort=fail
 for(const [r,events] of pending){
  const request=store.get(r.id)
  request.onsuccess=()=>{
   const base=request.result||{...r.data,counts:{},events:[]}
   for(const e of events)apply(base,e)
   base.home=r.data.home
   base.friends=r.data.friends||base.friends
   base.lastChat=r.data.lastChat||base.lastChat
   base.shifts=Math.max(base.shifts,r.data.shifts)
   base.level=Math.max(base.level||1,r.data.level)
   base.activity=r.day?.state(local(Date.now())%day/1000).label||r.data.activity
   base.updated=Date.now()
   store.put(base)
  }
 }
 pending.clear()
 }catch{fail()}
}
export function startLife(){
 if(enabled)return
 enabled=true
 try{
 const req=indexedDB.open('nyatnyono-life',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('residents',{keyPath:'id'})
 req.onerror=req.onblocked=fail
 req.onsuccess=()=>{
  const conn=req.result,read=conn.transaction('residents').objectStore('residents').getAll()
  read.onerror=fail
  read.onsuccess=()=>{
   db=conn;status='IndexedDB · perangkat ini'
   reserve?.(read.result)
   for(const d of read.result){
    saved.set(d.id,d)
    const r=residents.get(d.id)||resident(d.id,d.role,d.location,d.task,d.name)
    r.data=structuredClone(d)
    for(const e of pending.get(r)||[])apply(r.data,e)
    refresh(r)
    if(d.shifts!==r.data.shifts||d.activity!==r.data.activity)queue(r)
   }
   loaded=true
   for(const r of residents.values())plan(r)
   flush()
  }
 }
 }catch{fail()}
 setInterval(()=>{for(const r of residents.values()){
  const n=r.data.shifts,activity=r.data.activity
  refresh(r)
  if(n!==r.data.shifts||activity!==r.data.activity)queue(r)
 }},30000)
 addEventListener('pagehide',flush)
}
export function directory(box,visit,seconds=local(Date.now())%day/1000){
 box.innerHTML='<section class="life"><p></p><input type="search" placeholder="Cari nama, pekerjaan, atau tempat" aria-label="Cari NPC"><div class="lifeList"></div></section>'
 const [info,input,list]=box.firstChild.children
 function render(){
  const term=input.value.toLowerCase()
  const matches=[...residents.values()].filter(r=>{const d=r.data;return [d.name,d.location,d.role,r.day?.job,d.home].join(' ').toLowerCase().includes(term)})
  matches.sort((a,b)=>(b.data.events[0]?.time||0)-(a.data.events[0]?.time||0)||a.data.name.localeCompare(b.data.name))
  info.textContent=matches.length+' NPC · '+fmt(Math.floor(seconds/60))+' WIB · '+status
  list.replaceChildren()
  for(const r of matches){
   refresh(r)
   const d=r.data,card=document.createElement('details'),title=document.createElement('summary')
   title.textContent=d.name+' · '+d.role
   card.append(title)
   const line=text=>{const p=document.createElement('p');p.textContent=text;card.append(p)}
   const day=r.day,current=r.now?.slot!=null?r.now:day?.state(seconds)
   line((day?day.job:d.location)+' · '+d.trait+' · '+(current?.label||d.activity))
   if(day){
    line('Rumah simulasi #'+day.home.id+' · Belanja '+day.item+' di '+day.shopName)
    const actions=document.createElement('div')
    actions.className='lifeActions'
    const button=(label,index)=>{
     const b=document.createElement('button');b.textContent=label;b.onclick=()=>visit(r,index);actions.append(b)
    }
    button('Kunjungi rumah',0)
    button('Temui sekarang',-1)
    card.append(actions)
    line('Pratinjau jadwal · pilih waktu')
    for(const i of [1,2,5,6,7,8,9,10]){
     const item=day.entries[i],b=document.createElement('button')
     b.className='dayEntry'
     b.textContent=fmt(Math.floor(item.at/60))+'  ·  '+item.label
     b.onclick=()=>visit(r,i);card.append(b)
    }
   }
   line('Kerja '+fmt(d.start)+'–'+fmt(d.start+480)+' WIB · '+d.shifts+' giliran selesai')
   line('Keahlian tingkat '+d.level+' · '+(d.counts.greeting||0)+' salam')
   const friends=Object.entries(d.friends||{}).sort((a,b)=>b[1]-a[1])
   if(friends.length)line('Kenalan · '+friends.slice(0,4).map(([id,count])=>(residents.get(id)?.data.name||'Warga')+' ('+count+')').join(', '))
   line('Ingatan terbaru')
   if(!d.events.length)line('Belum ada pertemuan.')
   for(const e of d.events)line(stamp(e.time)+' · '+e.text)
   const greet=document.createElement('button')
   greet.textContent='Kirim salam'
   greet.onclick=()=>{
    const known=d.counts.greeting
    const recent=d.events.find(e=>e.kind!=='greeting')
    const response={sale:'Terima kasih sudah belanja di SM Mart.',desk:'Bagaimana urusan di loket kemarin?',ride:'Kapan kita jalan bersama lagi?',crash:'Hati-hati di jalan, ya.',avoid:'Tadi saya harus menepi.',yield:'Tadi saya memberi jalan.',pass:'Tadi kami bergantian lewat.',handover:'Bagaimana kendaraannya?'}[recent?.kind]
    remember(r,'greeting',known?'Bertukar salam lagi dengan pemain':'Berkenalan dengan pemain')
    greet.disabled=true
    line(d.name+' · '+(known?'Senang bertemu lagi!':'Salam kenal!')+' '+(response||(d.activity===d.task?'Saya sedang bekerja.':'Sekarang waktunya '+d.activity.toLowerCase()+'.')))
   }
   card.append(greet);list.append(card)
  }
 }
 input.oninput=render;render()
}
