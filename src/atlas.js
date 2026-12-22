import {waymarks} from './waymarks.js'
import {icon,el} from './controls.js'
import {sites,places,coastalSites} from './pintasan.js'
import {gatePoint} from './lintasan.js'
import {route} from './navigator.js'
import {paint} from './cartography.js'
import {onLand,coastContour} from './coast.js'
const {hypot,min,max,atan2,PI}=Math
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const meters=n=>n>=1000?(n/1000).toFixed(2).replace('.',',')+' km':Math.round(n)+' m'
const lengthOf=line=>line.reduce((n,p,i)=>i?n+distance(line[i-1],p):0,0)
const destinations=[...sites.map(p=>p.gate?{...p,x:gatePoint[0],z:gatePoint[1]}:{...p}),...places,...coastalSites]
const main=destinations.filter(p=>p.group||p.gate||p.id||p.shop===0||[0,3,4].includes(p.site))
for(const p of main)p.short=p.id==='office'?'Balai Desa':p.id==='bus'?'Terminal Bus':p.site===3?'Makam':p.site===4?'Sendang':p.title
const key=(id,label,symbol)=>'<button id="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(symbol)+'</button>'
export function atlas({position,clear,rides,hit,records,faceRoute}){
 const marks=waymarks()
 const dock=el('dock')
 dock.insertAdjacentHTML('beforeend',key('mapKey','Peta dan rute (M)','Peta Desa')+key('camKey','Ganti kamera (V)','camera')+key('fullKey','Layar penuh (F)','full')+key('setKey','Jeda dan pengaturan (Esc)','gear'))
 document.body.insertAdjacentHTML('beforeend',`
 <button id="guidance" hidden title="Lihat rute"><i><b class="chev up"></b></i><span><strong></strong><small></small></span></button>
 <dialog id="atlas" aria-label="Peta dan rute">
  <div class="atlasTop">${icon('Peta Desa')}<h2>Peta Nyatnyono</h2><span>JELAJAH DESA</span><button id="atlasClose"><i class="cap circle"></i>Tutup</button></div>
  <section class="routeShelf">
   <label>${icon('search')}<input type="search" id="findPlace" placeholder="Cari tempat atau dusun" aria-label="Cari tujuan"></label>
   <div id="routeTabs"><button>Situs</button><button>Dusun</button><button>Sekitar</button><button>Parkir</button></div>
   <div id="routeList"></div>
  </section>
  <section id="mapField">
   <canvas id="villagePlan" aria-label="Geser peta atau ketuk untuk menandai tujuan"></canvas>
   <div class="atlasZoom">${key('planPlus','Perbesar','plus')}${key('planMinus','Perkecil','minus')}${key('planCenter','Posisi saya','locate')}${key('planAll','Seluruh wilayah','full')}</div>
   <div id="planScale"></div><span id="atlasNorth">U</span>
   <span id="atlasCredit">© OpenStreetMap</span>
  </section>
  <div class="routeFoot"><div><strong id="targetName"></strong><span id="targetDistance"></span></div>
   <button id="stopRoute">Akhiri rute</button><button id="startRoute">Mulai rute <i class="chev"></i></button>
  </div>
 </dialog>`)
 const modal=el('atlas'),canvas=el('villagePlan'),guide=el('guidance'),input=el('findPlace')
 let goal=null,trail=[],drive=false,preview=null,draft=[],tab=0,heading=0,pins=[],zoom=1,origin={...position},pointer
 const radar=el('radar')
 function redraw(){
  if(!modal.open)return
  pins=paint({canvas,center:origin,scale:zoom,position,yaw:heading,points:tab===3?[...rides.parked(),...main]:[...main,...rides.parked()],trail:draft,goal:preview,records:records()})
  const unit=[10,20,50,100,200,500,1000,2000].find(n=>n*zoom>=48)||2000
  el('planScale').textContent=meters(unit);el('planScale').style.width=unit*zoom+'px'
 }
 function fit(points){
  const x=points.map(p=>p.x),z=points.map(p=>p.z)
  origin={x:(min(...x)+max(...x))/2,z:(min(...z)+max(...z))/2}
  zoom=min(2.9,(canvas.clientWidth-156)/max(100,max(...x)-min(...x)),(canvas.clientHeight-98)/max(100,max(...z)-min(...z)))
  zoom=max(.025,zoom);origin.x+=12/zoom;redraw()
 }
 function center(){origin={...position};zoom=1.5;redraw()}
 function scale(k,x=0,y=0){
  const next=max(.025,min(9,zoom*k))
  origin.x+=x*(1/zoom-1/next);origin.z+=y*(1/zoom-1/next);zoom=next;redraw()
 }
 function showList(){
  const search=input.value.trim().toLowerCase(),list=el('routeList')
  list.replaceChildren()
  Array.from(el('routeTabs').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===tab&&!search))
  const subset=[...destinations,...rides.parked()].filter(p=>search?p.title.toLowerCase().includes(search):(p.group||0)===tab)
  if(!subset.length)list.textContent='Tempat tidak ditemukan'
  for(const p of subset){
   const b=document.createElement('button')
   b.innerHTML=icon(p.symbol)+'<span></span><small>'+meters(distance(position,p))+'</small>'
   b.querySelector('span').textContent=p.title
   b.locationPoint=p
   b.setAttribute('aria-pressed',p===preview||!!preview&&p.title===preview.title&&distance(p,preview)<.1)
   b.onclick=()=>{input.blur();select(p,true)}
   list.append(b)
  }
 }
 function select(p,frame=false){
  preview=p
  draft=p?route(position,p,{drive:rides.active}):[]
  const length=lengthOf(draft)
  el('targetName').textContent=p?p.title:'Pilih tujuan'
  el('targetDistance').textContent=!p?'Pilih tempat atau ketuk peta':length<6?'Sudah di lokasi':meters(length)+(draft.at(-1)?.lastWalk?' · Lanjut jalan kaki':rides.active?' · '+rides.name:' · Jalan kaki')
  el('startRoute').hidden=!p||length<6||p===goal
  el('stopRoute').hidden=!goal
  if(frame&&p)fit(draft);else redraw()
  for(const b of el('routeList').children)b.setAttribute('aria-pressed',!!p&&b.locationPoint?.title===p.title&&distance(b.locationPoint,p)<.1)
 }
 function open(){
  if(modal.open){modal.close();return}
  if(document.querySelector('dialog[open]'))return
  clear();modal.showModal();input.value='';showList()
  if(!goal)fit([position,...main.filter(p=>!p.group&&!p.gate&&!coastalSites.includes(p))])
  select(goal,!!goal);el('atlasClose').focus({preventScroll:true})
 }
 el('atlasClose').onclick=()=>modal.close()
 modal.onclose=()=>{pointer=null}
 modal.onclick=e=>{if(e.target===modal)modal.close()}
 input.oninput=showList
 Array.from(el('routeTabs').children).forEach((b,i)=>b.onclick=()=>{input.value='';tab=i;showList();if(tab===3)fit([position,...rides.parked()]);else redraw()})
 el('planCenter').onclick=center
 el('planAll').onclick=()=>fit(coastContour.map(([x,z])=>({x,z})))
 el('planPlus').onclick=()=>scale(1.6);el('planMinus').onclick=()=>scale(1/1.6)
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0015),e.offsetX-canvas.clientWidth/2,e.offsetY-canvas.clientHeight/2)}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:origin}
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==pointer?.id)return
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y
  if(hypot(x,y)<5&&!pointer.moved)return
  pointer.moved=true;origin={x:pointer.start.x-x/zoom,z:pointer.start.z-y/zoom};redraw()
 }
 canvas.onpointercancel=()=>pointer=null
 canvas.onpointerup=e=>{
  if(e.pointerId!==pointer?.id)return
  const {moved}=pointer;pointer=null
  if(moved)return
  const pin=pins.find(q=>hypot(q.x-e.offsetX,q.y-e.offsetY)<14)
  if(pin)return select(pin.p,true)
  const x=origin.x+(e.offsetX-canvas.clientWidth/2)/zoom,z=origin.z+(e.offsetY-canvas.clientHeight/2)/zoom
  if(!onLand(x,z)){select(null);el('targetDistance').textContent='Pilih titik di daratan';return}
  select({x,z,title:'Penanda saya'})
  if(hit(x,z))el('targetDistance').textContent+=' · Dekati dari luar'
 }
 new ResizeObserver(redraw).observe(canvas)
 function finish(){
  goal=null;trail=[];guide.hidden=true;marks([],0)
 }
 el('stopRoute').onclick=()=>{finish();select(null)}
 el('startRoute').onclick=()=>{
  if(!preview)return
  goal=preview;trail=draft;drive=rides.active;modal.close();update(heading)
  if(goal&&!drive)faceRoute(trail.find(p=>distance(position,p)>8)||goal)
 }
 guide.onclick=radar.onclick=el('mapKey').onclick=open
 radar.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();open()}}
 el('camKey').onclick=()=>el('camera').click()
 const full=el('fullKey')
 // The Android app already fills the screen, and iPhones offer no such mode.
 full.hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled)
 function fullState(){
  const enabled=!!(document.fullscreenElement||document.webkitFullscreenElement)
  full.innerHTML=icon(enabled?'exit':'full');full.setAttribute('aria-pressed',enabled)
  full.title=enabled?'Keluar layar penuh (F)':'Layar penuh (F)';full.setAttribute('aria-label',full.title)
 }
 full.onclick=async()=>{
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else{
    const root=document.documentElement
    await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
   }
  }catch{rides.notice('Layar penuh tidak tersedia di peramban ini')}
 }
 document.addEventListener('fullscreenchange',fullState);document.addEventListener('webkitfullscreenchange',fullState)
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.target===input)return
  if(e.code==='KeyM'&&!document.body.classList.contains('atHome')){e.preventDefault();open()}
  if(e.code==='KeyF'&&!document.querySelector('dialog[open]')){e.preventDefault();full.click()}
 })
 function update(yaw){
  heading=yaw
  if(goal&&distance(position,goal)<6){rides.notice('Tiba di '+goal.title);finish()}
  if(goal){
   // Match only the next section of the polyline to avoid skipping nearby hairpins.
   let best=Infinity,index=1,point,scanned=0
   for(let i=1;i<trail.length&&scanned<40;i++){
    const a=trail[i-1],b=trail[i],dx=b.x-a.x,dz=b.z-a.z
    const t=min(1,max(0,((position.x-a.x)*dx+(position.z-a.z)*dz)/(dx*dx+dz*dz||1)))
    const q={x:a.x+dx*t,z:a.z+dz*t},d=distance(position,q)
    if(d<=best){best=d;index=i;point=q}
    scanned+=distance(a,b)
   }
   if(best>12||drive!==rides.active){
    drive=rides.active;trail=route(position,goal,{drive})
   }else{
    trail[0]=point
    if(index>1)trail.splice(1,index-1)
   }
   const next=trail.find(p=>distance(position,p)>10)||goal
   const dir=atan2(next.x-position.x,position.z-next.z)+heading
   guide.hidden=false
   guide.querySelector('i').style.transform='rotate('+dir+'rad)'
   guide.querySelector('strong').textContent=goal.title
   const length=lengthOf(trail)
   marks(trail,length,drive,position)
   guide.querySelector('small').textContent=meters(length+distance(position,trail[0]))+(drive&&next.lastWalk?' · Jalan kaki':drive&&Math.cos(dir-heading+rides.heading)<-.75?' · Putar balik':' · Sisa rute')
  }
  paint({canvas:radar,center:position,scale:rides.active?.92:1.58,position,yaw,points:[...rides.parked(),...main],trail,goal,records:records(),mini:true})
 }
 return {update,get open(){return modal.open},get goal(){return goal},
  navigate(p){
   if(!p)return finish()
   goal=p;drive=rides.active;trail=route(position,p,{drive});update(heading)
  }
 }
}
