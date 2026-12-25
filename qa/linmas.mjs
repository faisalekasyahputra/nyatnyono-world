// The village guards: they come to a queue, let both directions pass in turn, warn the
// player and move a vehicle that is left on the road. Villagers and low things are solid.
// The player's vehicle brakes for them.
//   node qa/linmas.mjs          also writes qa/linmas-*.jpg
//   node qa/linmas.mjs warga 24 only the vehicles against villagers, 24 attempts each
//   node qa/linmas.mjs warga 24 l300
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const hook=`
import {walkers} from './parking.js'
import {touches} from './contact.mjs'
import {mainRoad} from './giliran.mjs'
let fake=0
window.game={T,camera,rides,position,keys,guards,mainRoad,walkers,touches,story,warp,hit,renderer,scene,set yaw(v){yaw=v},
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
// Full throttle at villagers from 13 m away. Nobody may end up inside the vehicle, and
// they may not hold it up for good either.
const ram=async([kind,most])=>{
 const g=game;await g.ready();g.story.state.minutes=1110;const b=await g.mount(kind)
 const out={tries:0,through:0,longest:0,stuck:0,braked:0,where:[]},length=g.mainRoad.turns.length
 const people=()=>g.walkers.filter(w=>w.actor.visible&&w.actor.parent?.visible).map(w=>{const p=w.actor.getWorldPosition(new g.T.Vector3());return {w,x:p.x,z:p.z}})
 for(let s=g.guards[0].post-90;s<g.guards[0].post+260&&s<length&&out.tries<most;s+=6){
  const c=g.mainRoad.turns.lane(s,1,0);Object.assign(b,{x:c.x,z:c.z,speed:0});Object.assign(g.position,{x:c.x,z:c.z});for(let i=0;i<3;i++)g.step(.05)
  const p=people().filter(p=>Math.hypot(p.x-c.x,p.z-c.z)<18)[s/6%3|0];if(!p)continue
  const open=q=>{for(let d=0;d<=16;d+=.8)if(!g.rides.free(b,{x:q.x+d*Math.sin(q.yaw),z:q.z+d*Math.cos(q.yaw),yaw:q.yaw}))return false;return true}
  const start=Array.from({length:24},(_,i)=>i*Math.PI/12).map(a=>({x:p.x-13*Math.sin(a),z:p.z-13*Math.cos(a),yaw:a})).find(q=>open(q)&&!people().some(o=>g.touches(o,{...q,width:b.width,length:b.length},1)))
  if(!start)continue
  // Every third attempt in reverse.
  const back=out.tries++%3===2
  Object.assign(b,{...start,yaw:start.yaw+(back?Math.PI:0),speed:back?-3:9,steer:0,lean:0});g.keys.clear();g.keys.add(back?'KeyS':'KeyW')
  let inside=0,slow=99
  for(let i=0;i<(back?160:120)&&g.rides.phase==='drive';i++){
   g.step(.05);if(people().some(q=>g.touches(q,b,.02)))inside+=.05
   slow=Math.min(slow,b.speed)
   if(Math.hypot(b.x-start.x,b.z-start.z)>16)break
  }
  // Held up by somebody at the end: they get twelve more seconds to step aside.
  if(Math.abs(b.speed)<.1&&g.rides.fleet.inWay(b,back?-1:1)){
   const o={x:b.x,z:b.z}
   if(!await g.run(12,()=>Math.hypot(b.x-o.x,b.z-o.z)>.6)&&g.rides.fleet.inWay(b,back?-1:1)){
    out.stuck++
    out.where.push([s|0,back,...people().filter(q=>g.touches(q,b,.8)).map(q=>[(q.x-b.x)*Math.cos(b.yaw)-(q.z-b.z)*Math.sin(b.yaw),(q.x-b.x)*Math.sin(b.yaw)+(q.z-b.z)*Math.cos(b.yaw),q.w.x,q.w.z].map(n=>+n.toFixed(2)))])
   }
  }
  g.keys.clear()
  if(!back&&slow<8)out.braked++
  if(inside){out.through++;out.longest=Math.max(out.longest,+inside.toFixed(2));out.where.push([s|0,p.w.daily?'harian':'tetap',+inside.toFixed(2)])}
  if(g.rides.phase!=='drive'){for(let k=0;k<200&&g.rides.phase;k++)g.step(.05);await g.wait(0);if(await g.mount(kind)!==b)break}
  await g.wait(0)
 }
 return out
}
try{
 const rams=await Promise.all((process.argv[4]?[process.argv[4]]:['beat','l300','truck7']).map(k=>game('warga-'+k,ram,[k,Number(process.argv[3])||10])))
 for(const r of rams)assert(r.tries>7&&!r.through&&!r.stuck,'menembus atau tertahan warga')
 if(process.argv[2]==='warga')process.exit()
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
