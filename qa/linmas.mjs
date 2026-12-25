// The village guards: they come to a queue, let both directions pass in turn, warn the
// player and move a vehicle that is left on the road. Villagers and low things are solid.
//   node qa/linmas.mjs          also writes qa/linmas-*.jpg
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const hook=`
import {walkers} from './parking.js'
import {mainRoad} from './giliran.mjs'
let fake=0
window.game={T,camera,rides,position,keys,guards,mainRoad,walkers,story,warp,hit,renderer,scene,set yaw(v){yaw=v},
 step(dt){window.HOLD=true;fake=Math.max(fake,last)+dt*1000;frame(fake)}}
`
const result=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:'true'},plugins:[{name:'linmas',setup(b){
 b.onLoad({filter:/src[\\/]world\.js$/},({path})=>{
  let s=readFileSync(path,'utf8').replaceAll('\r\n','\n')
  const sub=(a,c)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>c)}
  sub(' if(QA)meter.frame(now,draw);else draw()',' if(!window.HOLD)draw()')
  sub(' requestAnimationFrame(frame)\n}\nconst meter',' if(!window.HOLD)requestAnimationFrame(frame)\n}\nconst meter')
  return {contents:s+hook,loader:'js'}
 })
}}]})
const html=readFileSync('src/world.html','utf8').replace('/*STYLE*/',()=>readFileSync('src/world.css','utf8')).replace('/*SCRIPT*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
// Every case has a page of its own, so they can run side by side.
async function game(name,play,arg){
 const page=await browser.newPage({viewport:{width:1000,height:640}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('http://linmas.test/',r=>r.fulfill({body:html,contentType:'text/html'}))
 await page.goto('http://linmas.test/#terminal',{timeout:90000})
 await page.waitForSelector('#loading',{state:'detached',timeout:90000})
 await page.evaluate(()=>{
  for(const d of document.querySelectorAll('dialog[open]'))d.close()
  const g=window.game,wait=ms=>new Promise(r=>setTimeout(r,ms));let last=''
  g.wait=wait;g.t=0;g.notes=[]
  // The nearest guard, seen from the road.
  g.photo=()=>{
   const a=g.guards.reduce((a,b)=>Math.hypot(a.x-g.position.x,a.z-g.position.z)<Math.hypot(b.x-g.position.x,b.z-g.position.z)?a:b),{x,y,z}=a.actor.position,p=g.mainRoad.turns.lane(a.s-5,1,a.k*(a.o-3.4))
   g.camera.position.set(p.x,y+2.1,p.z);g.camera.lookAt(x,y+1,z);g.camera.updateMatrixWorld();g.renderer.render(g.scene,g.camera)
   window.shot=g.renderer.domElement.toDataURL('image/jpeg',.9)
  }
  // Simulated seconds, until test() holds.
  g.run=async(seconds,test,pause=0)=>{
   for(let i=0;i<seconds*20;i++){
    g.step(.05);g.t+=.05
    const n=document.getElementById('rideNote'),text=n.hidden?'':n.textContent
    if(text!==last){last=text;if(text)g.notes.push({t:g.t,text})}
    if(test?.())return true
    if(i%20===19||pause)await wait(pause)
   }
   return false
  }
  g.said=q=>g.notes.find(n=>/Linmas/.test(n.text)&&q.test(n.text))
  g.ready=async()=>{for(let i=0;i<400&&!g.guards.length;i++){g.step(.05);await wait(50)}}
  // A spot o metres left of the middle of the road, s metres past the post of guard i.
  g.spot=(i,s,o=0)=>g.mainRoad.turns.lane(g.guards[i].post+s,1,o)
  g.mount=async kind=>{
   g.warp({x:190.4,z:-131.4},0);await g.run(1)
   for(let k=0;k<4&&!g.rides.vehicleBody;k++){g.rides.mount(kind,0,g.camera,false,true);await g.run(30,()=>g.rides.phase==='drive',10)}
   if(g.rides.phase!=='drive')throw Error(kind+' tidak dapat dinaiki')
   return g.rides.vehicleBody
  }
  g.put=async(b,p)=>{const at={x:p.x,z:p.z,yaw:p.yaw};if(!await g.run(90,()=>g.rides.free(b,at)))throw Error('tidak ada tempat');g.rides.shove(b,at);b.speed=0;return at}
 })
 try{
  const out=await page.evaluate(play,arg)
  if(await page.evaluate(()=>window.shot)){
   const data=await page.evaluate(()=>window.shot)
   writeFileSync('qa/linmas-'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  }
  assert.deepEqual(errors,[]);console.log(name,JSON.stringify(out));return out
 }finally{await page.close()}
}
const left=async([kind,i])=>{
 const g=game;await g.ready();const b=await g.mount(kind),at=await g.put(b,g.spot(i,18));g.step(.05);g.rides.end()
 const p=[7,-7,8,-8,9,-9].map(o=>g.spot(i,24,o)).find(p=>!g.hit(p.x,p.z));g.warp({x:p.x,z:p.z},0)
 const t=g.t,done=await g.run(150,()=>g.said(/Sudah di tepi/)),road=g.mainRoad.turns.at(b),q=g.mainRoad.turns.lane(road.s,1,0)
 return {done,seconds:Math.round(g.t-t),warned:!!g.said(/Tolong pindahkan/),moved:Math.hypot(b.x-at.x,b.z-at.z),middle:Math.hypot(b.x-q.x,b.z-q.z)-b.width/2,free:g.rides.free(b,b)}
}
try{
 const cases=await Promise.all([
  game('motor',left,['beat',0]),
  game('truk',left,['truck7',1]),
  game('kabin',async()=>{
   // The player stays at the wheel: more time, and it stays the player's vehicle.
   const g=game;await g.ready();const b=await g.mount('l300');await g.put(b,g.spot(0,18))
   const done=await g.run(150,()=>g.said(/Sudah di tepi/)),ask=g.said(/Tolong pindahkan/)?.t,pull=g.said(/Saya pinggirkan/)?.t
   return {done,patience:pull-ask,still:g.rides.vehicleBody===b&&g.rides.phase==='drive',with:Math.hypot(b.x-g.position.x,b.z-g.position.z)}
  }),
  game('giliran',async()=>{
   // Somebody else's van. In the middle of the road both directions queue, and the guard
   // turns to each of them. Half on the road, only the direction he lets go may enter.
   const g=game,{turns}=(await g.ready(),g.mainRoad),b=await g.mount('l300');await g.put(b,g.spot(0,18));g.step(.05);g.rides.end();b.driven=false
   const p=[7,-7,8,-8,9,-9].map(o=>g.spot(0,24,o)).find(p=>!g.hit(p.x,p.z));g.warp({x:p.x,z:p.z},0)
   const seen=new Set(),said=()=>{const d=g.guards[0].job?.dir;if(d)seen.add(d);return seen.size===2}
   await g.run(150,said);const stays=g.guards[0].tow===null
   await g.run(3);g.photo()
   const o=g.spot(0,18,2.3),passed={1:0,'-1':0};g.rides.shove(b,{x:o.x,z:o.z,yaw:o.yaw})
   let wrong=0
   for(const dir of [1,-1]){
    const s=turns.at(b).s;turns.order('uji',{from:s-1,to:s+1,dir})
    let inside=new Set(turns.zones.filter(z=>z.from<=s&&z.to>=s).flatMap(z=>[...z.inside.keys()]))
    await g.run(45,()=>{for(const z of turns.zones)if(z.from<=s&&z.to>=s&&z.jams.length)for(const [u,q] of z.inside)if(q.clear&&!inside.has(u)&&u.turn){inside.add(u);passed[u.turn.dir]++;if(u.turn.dir!==dir&&g.guards.every(q=>!q.job))wrong++}})
   }
   turns.order('uji',null)
   return {dirs:seen.size,stays,passed,wrong}
  }),
  game('kaki',async()=>{
   const g=game;await g.ready();const p=g.spot(0,14);g.warp({x:p.x,z:p.z},0)
   const asked=await g.run(90,()=>g.said(/tolong minggir/));await g.run(1);g.photo()
   // Walk straight at the villagers nearby. Nobody may be walked through.
   let close=9,tries=0;const v=new g.T.Vector3();g.story.state.minutes=1110;g.warp({x:-1.6,z:-131.2},0);await g.run(3)
   for(let k=0;k<8;k++){
    const list=g.walkers.filter(w=>w.actor.visible&&w.actor.parent?.visible).map(w=>({w,p:w.actor.getWorldPosition(new g.T.Vector3())})).filter(q=>Math.hypot(q.p.x-g.position.x,q.p.z-g.position.z)<40)
    const {w,p}=list[k*5%list.length]
    const from=Array.from({length:16},(_,i)=>i*Math.PI/8).find(a=>[0,.5,1].every(f=>!g.hit(p.x+2*f*Math.sin(a),p.z+2*f*Math.cos(a))))
    if(from===undefined)continue
    g.warp({x:p.x+2*Math.sin(from),z:p.z+2*Math.cos(from)},from);g.keys.add('KeyW');tries++
    for(let i=0;i<40;i++){w.actor.getWorldPosition(v);g.yaw=Math.atan2(g.position.x-v.x,g.position.z-v.z);g.step(.05);w.actor.getWorldPosition(v);close=Math.min(close,Math.hypot(v.x-g.position.x,v.z-g.position.z))}
    g.keys.clear()
   }
   return {asked,tries,close}
  })
 ])
 const [motor,truk,kabin,giliran,kaki]=cases
 for(const c of [motor,truk]){assert(c.done&&c.warned&&c.free,'tidak dipinggirkan');assert(c.middle>=3.6,'masih di jalur truk');assert(c.moved>1)}
 assert(kabin.done&&kabin.still&&kabin.with<.1&&kabin.patience>24)
 assert(giliran.dirs===2&&giliran.stays&&!giliran.wrong)
 assert(giliran.passed[1]&&giliran.passed[-1],'satu arah tidak lewat')
 assert(kaki.asked&&kaki.tries>3&&kaki.close>.25)
}finally{await browser.close()}
