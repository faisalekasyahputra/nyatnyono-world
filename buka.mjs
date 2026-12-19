import {spawn} from 'node:child_process'
const url='http://127.0.0.1:4318/'
async function running(){
 try{const res=await fetch(url,{signal:AbortSignal.timeout(2500)});return res.ok&&(await res.text()).includes('<body data-server data-world')}catch{return false}
}
if(!await running()){
 await import('./server.mjs')
 if(!await running())throw Error('Server tidak dapat dibuka.')
}
spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'})
