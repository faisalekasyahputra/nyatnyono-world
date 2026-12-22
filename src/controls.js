const paths={
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 locate:'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M12 2v5m0 10v5M2 12h5m10 0h5M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 search:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0M14.5 14.5 21 21',
 Motor:'M9 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M22 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M18.5 17l-3-11h-3M5 17l4-7h6.5l-4 7H5m4-7-2-2H3',
 Bus:'M5 18h14a1 1 0 0 0 1-1V6q0-3-8-3T4 6v11a1 1 0 0 0 1 1M4 7h16M4 13h16M7 16h1m8 0h1M6 18v3m12-3v3',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 Jalan:'M3 21 8 3m8 0 5 18M12 4v2m0 4v3m0 4v4',
 Gapura:'M2 20h20M5 20V9m14 0v11M2 9h20l-4-5H6ZM8 20v-7h8v7',
 Makam:'M2 20h20M4 20v-9h16v9M2 11l10-7 10 7M12 4V2M8 20v-6h8v6',
 'Peta Desa':'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15m8-12v15',
 Panorama:'M2 19 10 5l5 8 3-4 5 10ZM7 11l3 1 2-2M19 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 Masjid:'M2 21h20M4 21V10h3v11M17 21V10h3v11M7 13h10M8 10Q6 7 12 4q6 3 4 6ZM12 4V2M10 21v-3a2 2 0 0 1 4 0v3M4 7l1.5-3L7 7M17 7l1.5-3L20 7',
 Kampung:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7M15 5V3h3v5',
 Sendang:'M12 2Q7 8 7 11a5 5 0 0 0 10 0Q17 8 12 2ZM3 19q2 2 5 0t5 0 5 0 4 0',
 Sawah:'M3 21 20 4M14 10Q13 3 21 3q0 7-7 7ZM9 14Q2 12 5 6q6 2 4 8ZM10 15q5 7 10 1-5-5-10-1ZM4 18Q0 16 2 12M6 20q3 3 7 1',
 Pagi:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 Sore:'M2 17h20M6 17a6 6 0 0 1 12 0M9 3l3 3 3-3M3 9l2 2m16-2-2 2M5 21h14',
 Malam:'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12ZM18 3v6m-3-3h6',
 gear:'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M10.3 3h3.4l.5 2.6 2 1.1 2.5-.9 1.7 3-2 1.7v2.9l2 1.7-1.7 3-2.5-.9-2 1.1-.5 2.7h-3.4l-.5-2.7-2-1.1-2.5.9-1.7-3 2-1.7v-2.9l-2-1.7 1.7-3 2.5.9 2-1.1Z',
 sound:'M11 4 5 9H2v6h3l6 5ZM16 9q3 3 0 6m3-9q6 6 0 12',
 mute:'M11 4 5 9H2v6h3l6 5ZM16 10l5 5m0-5-5 5',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 exit:'M9 4v5H4m11-5v5h5m-5 11v-5h5M9 20v-5H4',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',down:'M6 9l6 6 6-6',
 play:'M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1Z',stop:'M5 5h14v14H5Z'
}
export const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[id]||paths.pin)+'"/></svg>'
export const el=id=>document.getElementById(id)
let sound,cycle
function startAudio(){
 const ac=new AudioContext(),gain=ac.createGain(),buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),data=buf.getChannelData(0)
 let v=0
 for(let i=0;i<data.length;i++){v=v*.976+.024*(Math.random()*2-1);data[i]=v}
 const noise=ac.createBufferSource()
 noise.buffer=buf;noise.loop=true;noise.connect(gain);gain.gain.value=.3;gain.connect(ac.destination);noise.start()
 function sing(){
 const f=1700+Math.random()*1100
 for(let i=0;i<4;i++){
 const osc=ac.createOscillator(),amp=ac.createGain(),t=ac.currentTime+i*.176
 osc.frequency.setValueAtTime(f-i*114,t);osc.frequency.exponentialRampToValueAtTime(f*1.35-i*81,t+.085)
 amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(.017,t+.045);amp.gain.exponentialRampToValueAtTime(.0001,t+.135)
 osc.connect(amp);amp.connect(ac.destination);osc.start(t);osc.stop(t+.14)
 }
 cycle=setTimeout(sing,2300+Math.random()*4700)
 }
 sing();return ac
}
export function controls(names,go,zoom,lighting,geo=false){
 const nav=document.querySelector('nav')
 names.forEach((name,i)=>{
 const btn=document.createElement('button');btn.innerHTML=icon(name)+name;nav.append(btn)
 btn.onclick=()=>select(i)
 })
 const tour=el('tour'),menu=el('menu'),time=el('time')
 let active=0,running=false,timer,tipTimer
 function notify(text){
 const tip=el('tip');tip.textContent=text;tip.style.opacity=1;clearTimeout(tipTimer);tipTimer=setTimeout(()=>tip.style.opacity=0,2400)
 }
 function select(i,auto=false){
 if(!auto)stop()
 active=i
 Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 go(i)
 if(i&&!geo)notify(['','Masjid Subulussalam','Kampung Nyatnyono','Sendang Kalimah Toyyibah','Teras sawah'][i])
 else el('tip').style.opacity=0
 }
 function stop(){clearInterval(timer);running=false;tour.innerHTML=icon('play')+(geo?'Tur Religi':'Tur Desa');tour.setAttribute('aria-pressed',false)}
 function next(){select((active+1)%names.length,true)}
 tour.onclick=()=>{
 if(running)return stop()
 running=true;tour.innerHTML=icon('stop')+'Hentikan Tur';tour.setAttribute('aria-pressed',true);next();timer=setInterval(next,8500)
 }
 const show=open=>{menu.hidden=!open;time.setAttribute('aria-expanded',open)}
 function setTime(i){
 const name=['Pagi','Sore','Malam'][i]
 time.innerHTML=icon(name)+name+icon('down');show(false)
 Array.from(menu.children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j));lighting(i)
 }
 for(const [i,name] of ['Pagi','Sore','Malam'].entries()){
 const b=document.createElement('button');b.innerHTML=icon(name)+name;b.onclick=()=>setTime(i);menu.append(b)
 }
 time.onclick=()=>show(menu.hidden)
 document.addEventListener('pointerdown',e=>{if(!time.contains(e.target)&&!menu.contains(e.target))show(false)})
 document.addEventListener('keydown',e=>{if(document.body.classList.contains('walking')||document.body.classList.contains('indoors')||e.target.tagName==='INPUT')return;if(e.key==='Escape'){show(false);stop()}if(e.key==='+'||e.key==='=')zoom(.85);if(e.key==='-')zoom(1.18)})
 const full=el('full'),audio=el('sound')
 audio.innerHTML=icon('mute')
 audio.onclick=async()=>{
 if(!sound)sound=startAudio()
 else{clearTimeout(cycle);await sound.close();sound=null}
 audio.title=sound?'Matikan suara':'Nyalakan suara alam';audio.innerHTML=icon(sound?'sound':'mute')+audio.title
 }
 full.innerHTML=icon('full')
 if(!document.fullscreenEnabled)full.hidden=true
 full.onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{notify('Mode layar penuh tidak tersedia')}}
 document.onfullscreenchange=()=>{full.innerHTML=icon(document.fullscreenElement?'exit':'full');full.title=document.fullscreenElement?'Keluar layar penuh':'Layar penuh';full.append(full.title)}
 for(const id of ['plus','minus','pin'])el(id).innerHTML=icon(id)
 el('plus').onclick=()=>{stop();zoom(.8)};el('minus').onclick=()=>{stop();zoom(1.25)}
 el('reset').onclick=()=>select(active)
 select(0);setTime(0)
 return {stop,notify,select,isTour:()=>running}
}
