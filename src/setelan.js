// Player settings: one saved record, live listeners and the settings screen.
const key='nyatnyono-setelan-v1'
export const defaults={
 grafis:'Otomatis',bayangan:true,rumput:'Sedang',pandang:0,fps:false,
 suara:true,utama:80,alam:100,langkah:100,mesin:100,benturan:100,
 kamera:100,balik:false,ikut:true,goyang:true,
 lalin:'Ramai',warga:'Ramai',petunjuk:true
}
const allowed={grafis:['Hemat','Otomatis','Tinggi'],rumput:['Mati','Sedang','Lebat'],lalin:['Sepi','Sedang','Ramai'],warga:['Sepi','Sedang','Ramai']}
const limits={pandang:[-10,20],utama:[0,100],alam:[0,100],langkah:[0,100],mesin:[0,100],benturan:[0,100],kamera:[30,200]}
function valid(name,value){
 if(allowed[name])return allowed[name].includes(value)
 if(limits[name])return Number.isFinite(value)&&value>=limits[name][0]&&value<=limits[name][1]
 return typeof value==='boolean'
}
function read(){
 const out={...defaults}
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved)for(const name in defaults)if(valid(name,saved[name]))out[name]=saved[name]
  // Players of earlier versions keep the graphics and sound they had chosen.
  if(!saved){
   const old=JSON.parse(localStorage.getItem('nyatnyono-perjalanan-v1'))
   if(valid('grafis',old?.graphics))out.grafis=old.graphics
   if(old?.sound===false)out.suara=false
   if(localStorage.getItem('nyatnyono-benturan')==='0')out.benturan=0
  }
 }catch{}
 return out
}
export const settings=read()
const listeners=new Set()
export function onSetting(fn){listeners.add(fn);fn();return ()=>listeners.delete(fn)}
export function setSetting(name,value){
 if(!valid(name,value)||settings[name]===value)return
 settings[name]=value
 try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
 for(const fn of listeners)fn(name)
}
// 0 to 1, with the master level and the main switch applied.
export const volume=name=>settings.suara?settings.utama/100*settings[name]/100:0
export const level=(name,[low,mid,high])=>({Sepi:low,Mati:low,Sedang:mid,Ramai:high,Lebat:high})[settings[name]]

const tabs=[
 ['Grafis',[
  ['pilih','grafis','Kualitas','Otomatis menyesuaikan ketajaman dengan kemampuan perangkat.'],
  ['saklar','bayangan','Bayangan'],
  ['pilih','rumput','Rumput'],
  ['geser','pandang','Bidang pandang',v=>(v>0?'+':'')+v+'°'],
  ['saklar','fps','Tampilkan FPS']]],
 ['Suara',[
  ['saklar','suara','Suara permainan'],
  ['geser','utama','Volume utama'],
  ['geser','alam','Suara alam'],
  ['geser','langkah','Langkah kaki'],
  ['geser','mesin','Mesin kendaraan'],
  ['geser','benturan','Benturan']]],
 ['Kontrol',[
  ['geser','kamera','Kecepatan kamera'],
  ['saklar','balik','Balik arah atas dan bawah'],
  ['saklar','ikut','Kamera mengikuti arah jalan'],
  ['saklar','goyang','Kamera bergerak saat melangkah dan berkendara']]],
 ['Permainan',[
  ['pilih','lalin','Lalu lintas'],
  ['pilih','warga','Warga di sekitar'],
  ['saklar','petunjuk','Petunjuk tombol di layar']]],
 ['Tombol',null]
]
const keys=[
 ['Berjalan','W A S D / panah'],['Lari','Shift'],['Lompat','Spasi'],['Interaksi, naik, turun','E'],
 ['Motor terdekat','T'],['Garasi','B'],['Ganti kamera','V'],['Putar kamera','Seret atau Q R'],
 ['Kunci mouse','Klik dua kali'],['Peta dan rute','M'],['Perjalanan','J'],['Sapa warga','G'],
 ['Lihat penumpang','C'],['Layar penuh','F'],['Jeda dan pengaturan','Esc']
]
let open=0
export function settingsScreen(show,actions=[]){
 const box=show('Pengaturan')
 box.innerHTML='<div class="setTabs" role="tablist"></div><div class="setRows"></div>'
 const [bar,rows]=box.children
 function row(title,control,note){
  const line=document.createElement('div'),label=document.createElement('span')
  line.className='setRow';label.textContent=title
  if(note){const small=document.createElement('em');small.textContent=note;label.append(small)}
  line.append(label,control);rows.append(line)
  return line
 }
 function draw(){
  bar.replaceChildren()
  tabs.forEach(([title],i)=>{
   const b=document.createElement('button')
   b.type='button';b.textContent=title;b.setAttribute('role','tab');b.setAttribute('aria-selected',i===open)
   b.onclick=()=>{open=i;draw();bar.children[i].focus({preventScroll:true})}
   bar.append(b)
  })
  rows.replaceChildren()
  const [title,items]=tabs[open]
  if(!items){
   for(const [what,press] of keys){const k=document.createElement('kbd');k.textContent=press;row(what,k)}
   return
  }
  for(const [type,name,label,extra] of items){
   if(type==='pilih'){
    const group=document.createElement('div');group.className='setPick'
    for(const v of allowed[name]){
     const b=document.createElement('button');b.type='button';b.textContent=v
     b.setAttribute('aria-pressed',settings[name]===v);b.setAttribute('aria-label',label+' '+v)
     b.onclick=()=>{setSetting(name,v);for(const o of group.children)o.setAttribute('aria-pressed',o===b)}
     group.append(b)
    }
    row(label,group,extra)
   }else if(type==='saklar'){
    const b=document.createElement('button');b.type='button';b.className='setSwitch';b.setAttribute('role','switch')
    const paint=()=>{b.setAttribute('aria-checked',settings[name]);b.setAttribute('aria-label',label);b.textContent=settings[name]?'Aktif':'Mati'}
    b.onclick=()=>{setSetting(name,!settings[name]);paint()};paint();row(label,b)
   }else{
    const wrap=document.createElement('div'),input=document.createElement('input'),out=document.createElement('output')
    wrap.className='setSlide';input.type='range';[input.min,input.max]=limits[name];input.step=name==='pandang'?1:5
    input.value=settings[name];input.setAttribute('aria-label',label)
    const text=extra||(v=>v+'%')
    out.textContent=text(settings[name])
    input.oninput=()=>{setSetting(name,input.valueAsNumber);out.textContent=text(input.valueAsNumber)}
    wrap.append(input,out);row(label,wrap)
   }
  }
  if(title==='Permainan')for(const [text,fn,confirm] of actions){
   const b=document.createElement('button');b.type='button';b.className='choice'+(confirm?' danger':'');b.textContent=text
   b.onclick=()=>{
    if(confirm&&b.textContent===text){b.textContent=confirm;return}
    // Answer on the button itself, the notice bar is behind this window.
    const answer=fn()
    if(typeof answer==='string')b.textContent=answer
   }
   rows.append(b)
  }else{
   const b=document.createElement('button');b.type='button';b.className='choice';b.textContent='Kembalikan bawaan '+title.toLowerCase()
   b.onclick=()=>{for(const [,name] of items)setSetting(name,defaults[name]);draw()}
   rows.append(b)
  }
 }
 draw()
}
