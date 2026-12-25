// Run the independent checks side by side and print one summary.
//   node qa/semua.mjs                 every check
//   node qa/semua.mjs pintu armada    only the named checks
//   node qa/semua.mjs --jobs 3        fewer browsers at once
// A check that fails while others compete for the processor is repeated on its own.
// It then counts as passed, but the summary names it.
import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {availableParallelism} from 'node:os'

const args=process.argv.slice(2)
const flag=args.indexOf('--jobs')
const jobs=flag<0?Math.max(2,Math.min(6,Math.floor(availableParallelism()/3))):Number(args.splice(flag,2)[1])
// Longest first, so a slow check never starts last.
const all=['contact','world','macet','routine','rumah','tengara','perjalanan','armada','bangun','impact','takeover','check','mainroute','jalan','umi','pintu','fit',
 'evacuation','garage-cars','cars','ride','ride-bike','life','atlas','pages','pintasan','crowd','foot','psx','expressions','linmas','relax','destinasi',
 'akhir','slopes','tangga','streets','distances','terminal-metrics','bugangan','mart','garage','rooms','panel','motor','push',
 'branding','navigator','locomotion','giliran','tumble','dunia']
const flags={routine:['--check']}
const {existsSync}=await import('node:fs')
const queue=(args.length?args:all).filter(n=>existsSync('qa/'+n+'.mjs'))
const out='qa/tmp-route/log'
mkdirSync(out,{recursive:true})
const results=[],began=Date.now()
function run(name,again=false){
 return new Promise(done=>{
  const start=Date.now(),child=spawn(process.execPath,['qa/'+name+'.mjs',...(flags[name]||[])],{stdio:['ignore','pipe','pipe']})
  let log='',late=false
  child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d)
  const timer=setTimeout(()=>{late=true;child.kill()},210000)
  child.on('close',code=>{
   clearTimeout(timer)
   writeFileSync(out+'/'+name+'.log',log)
   const before=results.findIndex(r=>r.name===name)
   if(before>=0)results.splice(before,1)
   results.push({name,again,ok:code===0,seconds:Math.round((Date.now()-start)/1000),why:code===0?'':late?'waktu habis':(log.match(/(AssertionError[^\n]*|\w*Error: [^\n]*|page\.[^\n]*Timeout[^\n]*)/)||[''])[0].slice(0,150)})
   console.log((again?'ulang · ':'')+(code===0?'lulus ':'GAGAL ')+name+' '+results.at(-1).seconds+'s '+results.at(-1).why)
   done()
  })
 })
}
await Promise.all(Array.from({length:jobs},async()=>{while(queue.length)await run(queue.shift())}))
if(jobs>1)for(const {name} of results.filter(r=>!r.ok))await run(name,true)
const bad=results.filter(r=>!r.ok),second=results.filter(r=>r.ok&&r.again)
writeFileSync(out+'/ringkasan.json',JSON.stringify(results,null,1))
console.log('\n'+(results.length-bad.length)+' dari '+results.length+' lulus · '+Math.round((Date.now()-began)/1000)+' detik'+(second.length?' · lulus setelah diulang sendirian: '+second.map(b=>b.name).join(', '):'')+(bad.length?' · gagal: '+bad.map(b=>b.name).join(', '):''))
process.exitCode=bad.length?1:0
