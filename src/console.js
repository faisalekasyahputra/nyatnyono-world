import {icon,el} from './controls.js'
const tabs=['Situs','Dusun','Sekitar']
const cap=shape=>'<i class="cap '+shape+'" aria-hidden="true"></i>'
const chevron='<i class="chev" aria-hidden="true"></i>'
const visitKey='nyatnyono-masuk-v1'
export function firstVisit(){
 if(location.hash)return location.hash==='#selamat-datang'
 if(document.body.hasAttribute('data-iso'))return false
 try{return !localStorage.getItem(visitKey)}catch{return true}
}

// The same picker and console navigation work in the map, walking mode and World.
export function setupConsole({world=false,art=false,sites,places,arrive,start,gate,pause=()=>{},groups}){
 window.addEventListener('hashchange',()=>location.reload())
 const dock=document.createElement('div'),welcome=document.createElement('dialog'),menu=document.createElement('dialog')
 dock.id='dock';welcome.id='welcome';menu.id='shortcuts'
 welcome.setAttribute('aria-label','Selamat datang di Desa Nyatnyono')
 menu.setAttribute('aria-labelledby','category')
 document.body.append(dock,welcome,menu)
 const actions=['Tujuan',...groups.map(g=>g[0])]
 dock.innerHTML=actions.map((name,i)=>'<button aria-haspopup="dialog" id="'+['jump','explore','options'][i]+'">'+cap(['cross','triangle','square'][i])+name+'</button>').join('')
 el('jump').title=world?'Pindah langsung ke lokasi':'Pintasan lokasi (M)'
 welcome.innerHTML='<div class="splashBrand"><div id="brandArt"></div><div class="region">UNGARAN BARAT　/　SEMARANG</div></div>'+
 '<div class="startPanel"><div class="region">GAPURA UTAMA</div><div class="startRow">'+
 '<button id="begin">'+cap('cross')+(world?'Mulai jelajah':'Mulai jalan')+chevron+'</button>'+
 '<button id="choose">'+cap('triangle')+'Pilih tujuan</button>'+
 '<button id="skip">'+cap('square')+(world?'Balai Desa':'Peta desa')+'</button></div>'+
 '<div class="keyHints"><kbd>Enter</kbd> Pilih <kbd>Esc</kbd> Lewati</div></div>'
 el('brandArt').append(document.querySelector('header img').cloneNode())
 menu.innerHTML='<div class="consoleHead"><div><div class="subhead">NYATNYONO　/　'+(world?'WORLD':art?'ILUSTRASI':'PETA 3D')+'</div><h2 id="category"></h2></div><button id="backMenu" aria-label="Tutup">'+cap('circle')+'Kembali</button></div>'+
 '<div id="destinations"><div id="kinds"></div><div id="destList"></div><div id="placeNote"></div></div><div id="tools"></div>'
 const tools=el('tools')
 // Keep existing control nodes and their handlers when moving them into groups.
 for(const [,ids] of groups){
 const pane=document.createElement('div')
 pane.className='toolGrid';pane.hidden=true;tools.append(pane)
 for(const id of ids){
 const control=el(id)
 if(!control)throw Error('Kontrol tidak ada: '+id)
 pane.append(control)
 if(!control.textContent.trim()&&control.title)control.append(control.title)
 if(!['time','sound','full','menu'].includes(id))control.addEventListener('click',()=>menu.close(),true)
 }
 }
 function finish(){
 if(!welcome.open)return
 welcome.close();document.body.classList.remove('arriving')
 try{localStorage.setItem(visitKey,'1')}catch{}
 if(location.hash==='#selamat-datang')try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 }
 function intro(){
 pause();gate();document.body.classList.add('arriving');welcome.showModal();el('begin').focus()
 }
 function pick(place){
 menu.close();finish();arrive(place)
 }
 let kind=0
 const list=el('destList'),kinds=el('kinds')
 function showKind(i){
 kind=i
 Array.from(kinds.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 const choices=i===0?sites:places.filter(p=>p.group===i).sort((a,b)=>a.title.localeCompare(b.title,'id'))
 list.replaceChildren()
 for(const p of choices){
 const b=document.createElement('button')
 b.className='choice'
 b.innerHTML=icon(p.symbol)+'<span></span>'+chevron
 b.querySelector('span').textContent=p.title
 b.onclick=()=>pick(p);list.append(b)
 }
 el('placeNote').textContent=i?choices.length+' '+(i===1?'dusun':'lokasi sekitar')+' · Titik perkiraan OpenStreetMap':world?'Pilih lokasi awal avatar.':'Pilih lokasi untuk melihatnya di peta 3D.'
 }
 if(art){kinds.hidden=true;el('placeNote').hidden=true}
 else tabs.forEach((title,i)=>{
 const b=document.createElement('button')
 b.textContent=title;b.onclick=()=>showKind(i);kinds.append(b)
 })
 function open(index=0){
 pause()
 el('category').textContent=actions[index]
 el('destinations').hidden=index!==0
 Array.from(tools.children).forEach((pane,i)=>pane.hidden=index!==i+1)
 if(!index)showKind(kind)
 menu.showModal();menu.scrollTop=0
 const focus=index?tools.querySelector('.toolGrid:not([hidden]) button:not([hidden])'):art?list.firstElementChild:kinds.children[kind]
 focus?.focus({preventScroll:true})
 }
 Array.from(dock.children).forEach((b,i)=>b.onclick=()=>open(i))
 el('backMenu').onclick=()=>menu.close()
 menu.onclick=e=>{if(e.target===menu){
 const r=menu.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
 }}
 el('begin').onclick=()=>{finish();start()}
 el('skip').onclick=()=>{finish();arrive(world?sites.find(p=>p.id==='office'):{site:5})}
 welcome.oncancel=e=>{e.preventDefault();el('skip').click()}
 el('choose').onclick=()=>open()
 const replay=document.createElement('button')
 replay.textContent='Layar pembuka';replay.onclick=()=>{menu.close();intro()}
 if(!art)tools.firstElementChild.append(replay)
 // D-pad style navigation across rows and differently sized buttons.
 document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 const modal=menu.open?menu:welcome.open?welcome:null
 if(modal){
 e.stopImmediatePropagation()
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 const current=document.activeElement,r=current.getBoundingClientRect()
 const horizontal=['ArrowLeft','ArrowRight'].includes(e.key),dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1
 let nearest,score=Infinity
 for(const b of modal.querySelectorAll('button:not(:disabled),a')){
 if(!b.getClientRects().length||b===current)continue
 const t=b.getBoundingClientRect(),dx=(t.left+t.right-r.left-r.right)/2,dy=(t.top+t.bottom-r.top-r.bottom)/2
 const ahead=dir*(horizontal?dx:dy),cost=ahead+Math.abs(horizontal?dy:dx)*2
 if(ahead>4&&cost<score){score=cost;nearest=b}
 }
 nearest?.focus()
 }else if(!world&&e.code==='KeyM'&&!e.repeat&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('indoors')){
 e.preventDefault();e.stopImmediatePropagation();open()
 }
 },true)
 if(!art&&(!world||location.hash)&&firstVisit())intro()
 return {open,intro,arrive}
}
