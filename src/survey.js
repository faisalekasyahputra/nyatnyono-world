import data from './map.json'
import {checks,names,near,direct,along,missing,elsewhere} from './survey-data.json'
import {onLand} from './coast.js'
const base='https://www.google.com/maps/@?api=1&map_action=pano&'
export function streetURL({x,z},yaw){
 const lat=(data.lat-z/data.sz).toFixed(7),lon=(data.lon+x/data.sx).toFixed(7)
 return base+'viewpoint='+lat+','+lon+'&heading='+Math.round((-yaw*180/Math.PI+720)%360)
}
const types={tertiary:'Jalan utama',residential:'Permukiman',living_street:'Gang',footway:'Jalur kaki',path:'Setapak',service:'Akses',unclassified:'Jalan lokal'}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function vicinity(p){
 if(Math.hypot(p.x-1017.5,p.z+1091.55)<31)return "SM Mart · Sendangrejo"
 let best=Infinity,name=''
 for(const [label,x,z] of data.places){
  const d=dist(p,{x,z});if(d<best){best=d;name=label}
 }
 return name
}
function roads(){
 return data.ways.filter(w=>types[w[1]]).map(([id,type,points,tags])=>{
  const line=[]
  let length=0
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],d=Math.hypot(u-x,v-z),n=Math.ceil(d/25)
   for(let j=0;j<n;j++){
    const t=(j+.5)/n
    line.push({x:x+(u-x)*t,z:z+(v-z)*t,yaw:Math.atan2(x-u,z-v),metres:Math.round(length+t*d)})
   }
   length+=d
  }
  return {id,line,length,name:(names[id]||tags?.name||types[type])+' · '+vicinity(line[Math.floor(line.length/2)])}
 })
}
export function survey({show,position,visit,hit}){
 let list
 const views=checks.map(q=>({...q,x:(q.lon-data.lon)*data.sx,z:(data.lat-q.lat)*data.sz,yaw:-q.heading*Math.PI/180}))
 return ()=>{
  list??=roads()
  const box=show('Survei jalan')
  box.innerHTML='<p class="micro"></p><div class="row surveyTabs"><button data-mode="0">Semua ruas</button><button data-mode="1">Panorama</button><button data-mode="2">Perlu foto</button></div><label>Pilih ruas atau panorama<select></select></label><div class="surveyInfo"><canvas width="800" height="280"></canvas><p></p><div><button aria-label="Sebelumnya"><i class="chev left"></i></button><b></b><button aria-label="Selanjutnya"><i class="chev"></i></button></div><a target="_blank" rel="noopener">Google Street View <i class="chev"></i></a><a target="_blank" rel="noopener">OSM <i class="chev"></i></a><button class="primary">Kunjungi di World</button></div>'
  const intro=list.length+' ruas · '+(list.reduce((sum,r)=>sum+r.length,0)/1000).toLocaleString('id-ID',{maximumFractionDigits:1})+' km · '+views.length+' panorama diperiksa. Ketuk titik hijau untuk melihat catatan atau pilih jalan di peta.'
  const [all,seen,gaps,prev,next,jump]=box.querySelectorAll('button'),[sv,osm]=box.querySelectorAll('a')
  const select=box.querySelector('select'),canvas=box.querySelector('canvas'),ctx=canvas.getContext('2d')
  const pending=list.filter(r=>near[r.id]==null)
  gaps.disabled=!pending.length
  let current,idx=0,review=false,unseen=false,points=[],overview=false,sorted=[],center,scale
  const toggle=document.createElement('button')
  toggle.className='surveyZoom'
  toggle.onclick=()=>{overview=!overview;render()}
  canvas.before(toggle)
  canvas.setAttribute('aria-label','Peta ruas dan titik panorama. Ketuk titik hijau untuk membuka catatannya.')
  canvas.onclick=e=>{
   const r=canvas.getBoundingClientRect()
   const x=center.x+((e.clientX-r.left)*canvas.width/r.width-canvas.width/2)/scale
   const z=center.z+((e.clientY-r.top)*canvas.height/r.height-canvas.height/2)/scale
   const p={x,z},i=views.reduce((a,v,j)=>dist(p,v)<dist(p,views[a])?j:a,0)
   const isView=!unseen&&dist(p,views[i])*scale<22
   overview=false
   if(isView){
    if(!review)tab(true)
    idx=i
   }else{
    if(review)tab(false)
    let best=Infinity
    for(const [id,road] of sorted.entries())road.line.forEach((v,k)=>{
     const d=dist(p,v)
     if(d>=best)return
     best=d;current=road;points=road.line;idx=k;select.selectedIndex=id
    })
   }
   render()
  }
  function plot(p){
   toggle.textContent=overview?'Perbesar sekitar titik':'Lihat seluruh desa'
   canvas.height=overview?640:280
   const mid=canvas.height/2
   center=p;scale=2
   if(overview){
    const xs=[p.x,...views.map(q=>q.x)],zs=[p.z,...views.map(q=>q.z)]
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs)
    center={x:(minX+maxX)/2,z:(minZ+maxZ)/2}
    scale=Math.min(720/(maxX-minX),565/(maxZ-minZ))
   }
   ctx.fillStyle='#e0e6cc';ctx.fillRect(0,0,800,canvas.height)
   ctx.save();ctx.translate(400,mid);ctx.scale(scale,scale);ctx.translate(-center.x,-center.z)
   ctx.lineJoin=ctx.lineCap='round'
   for(const [id,type,pts] of data.ways){
    if(!overview&&!pts.some(([x,z])=>Math.abs(x-p.x)<265&&Math.abs(z-p.z)<135))continue
    const chosen=!review&&id===current.id
    ctx.strokeStyle=chosen?'#15765f':unseen&&types[type]&&near[id]==null?'#be692d':types[type]?'#fffdf5':'#89bfb4';ctx.lineWidth=(chosen?10:overview?2.6:6)/scale
    ctx.beginPath();for(const [x,z] of pts)ctx.lineTo(x,z);ctx.stroke()
   }
   if(!unseen)for(const v of views){
    ctx.fillStyle='#15765f';ctx.beginPath();ctx.arc(v.x,v.z,(overview?4.4:7)/scale,0,7);ctx.fill()
   }
   ctx.restore()
   if(overview){
    ctx.fillStyle='#153c32';ctx.strokeStyle='#fffdf5';ctx.lineWidth=6;ctx.font='bold 19px sans-serif'
    for(const [name,x,z] of data.places){
     if(['Nyatnyono','Pabatan','Dampyak','Indrakila'].includes(name))continue
     const px=400+(x-center.x)*scale,pz=mid+(z-center.z)*scale
     ctx.strokeText(name,px-35,pz-9);ctx.fillText(name,px-35,pz-9)
    }
   }
   ctx.save();ctx.translate(400+(p.x-center.x)*scale,mid+(p.z-center.z)*scale)
   if(overview)ctx.scale(.73,.73)
   ctx.rotate(-p.yaw)
   ctx.lineWidth=7;ctx.strokeStyle='#10382f';ctx.fillStyle='#ffdb42'
   ctx.beginPath();ctx.arc(0,0,24,0,7);ctx.fill();ctx.stroke()
   ctx.beginPath();ctx.moveTo(-11,5);ctx.lineTo(0,-8);ctx.lineTo(11,5);ctx.stroke();ctx.restore()
   ctx.fillStyle='#173d32';ctx.font='bold 19px sans-serif';ctx.fillText('© OpenStreetMap',12,canvas.height-13)
  }
  function render(){
   const p=points[idx]
   plot(p)
   if(review)select.value=idx
   box.querySelector('b').textContent=(idx+1)+' / '+points.length+(review?'':' · '+p.metres+' m')
   const info=box.querySelector('.surveyInfo p')
   if(review)info.textContent=p.note
   else{
    const index=along[current.id]?.reduce((a,b)=>dist(p,views[a])<dist(p,views[b])?a:b)??near[current.id]??direct[current.id]
    const offset=index==null?0:Math.round(dist(p,views[index]))
    info.textContent=Math.round(current.length)+' m · '+(near[current.id]!=null?'Panorama dekat ruas, '+offset+' m dari titik terpilih. ':missing.includes(current.id)?'Panorama tidak muncul saat dicek.':elsewhere.includes(current.id)?'Kamera bergeser ke luar ruas. ':'Belum diperiksa di Street View.')
    if(index!=null){
     const link=document.createElement('button')
     link.textContent=elsewhere.includes(current.id)?'Lihat posisi kamera':'Lihat catatan'
     link.onclick=()=>{tab(true);idx=index;render()}
     info.append(link)
    }
   }
   sv.href=review?base+'pano='+encodeURIComponent(p.pano)+'&heading='+p.heading:streetURL(p,p.yaw)
   osm.href=review?'https://www.openstreetmap.org/#map=19/'+p.lat+'/'+p.lon:'https://www.openstreetmap.org/way/'+current.id
   prev.disabled=idx===0;next.disabled=idx===points.length-1
   jump.disabled=!onLand(p.x,p.z)||hit(p.x,p.z)
   jump.textContent=jump.disabled?'Di luar area atau terhalang':'Kunjungi di World'
   jump.onclick=()=>visit({...p,street:sv.href,title:review?vicinity(p):current.name})
  }
  function tab(checked,needsPhoto=false){
   unseen=needsPhoto
   box.firstChild.textContent=unseen?pending.length+' ruas tanpa panorama dalam 12 m. Ketuk garis jingga untuk memilih ruas dan membuka pencarian Street View.':intro
   gaps.setAttribute('aria-pressed',unseen)
   review=checked;select.replaceChildren()
   all.setAttribute('aria-pressed',!review&&!unseen);seen.setAttribute('aria-pressed',review)
   sorted=review?views:(unseen?pending:list).map(road=>({...road,d:Math.min(...road.line.map(v=>dist(v,position)))})).sort((a,b)=>a.d-b.d)
   sorted.forEach((v,i)=>select.add(new Option(review?(i+1)+' · '+vicinity(v)+' · '+v.note.slice(0,50):v.name+' · '+v.id,i)))
   select.onchange=()=>{
    if(review){points=views;idx=select.selectedIndex}
    else{
     current=sorted[select.selectedIndex];points=current.line
     idx=points.reduce((k,q,j)=>dist(q,position)<dist(points[k],position)?j:k,0)
    }
    render()
   }
   select.onchange()
  }
  all.onclick=()=>tab(false);seen.onclick=()=>tab(true);gaps.onclick=()=>tab(false,true)
  prev.onclick=()=>{idx--;render()};next.onclick=()=>{idx++;render()}
  tab(false)
 }
}
