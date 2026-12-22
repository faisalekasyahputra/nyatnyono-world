// Puts the web edition into one Windows program that plays at once or installs itself.
//   npm run build:pc     Nyatnyono-World-Setup.exe
// The C# compiler comes with Windows, so there is nothing to download.
import {execFileSync} from 'node:child_process'
import {existsSync,readdirSync,mkdtempSync,writeFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const compiler=join(process.env.WINDIR||'','Microsoft.NET','Framework64','v4.0.30319','csc.exe')
if(!existsSync(compiler)){
 console.error('Versi PC hanya bisa dibuat di Windows 10 atau 11.')
 process.exit(1)
}
await import('./build-pages.mjs')
const out='Nyatnyono-World-Setup.exe'
// Everything the pages load, under the address they ask for. Cloudflare's own files stay behind.
const files=readdirSync('dist',{recursive:true}).filter(name=>statSync(join('dist',name)).isFile()&&!/^(_headers|404\.html)$/.test(name))
const order=['/nologo','/target:winexe','/optimize+','/unsafe+','/platform:anycpu','/codepage:65001',
 '/win32icon:"desktop\\nyatnyono.ico"','/win32manifest:"desktop\\app.manifest"','/out:"'+out+'"',
 ...['System','System.Core','System.Drawing','System.Windows.Forms','Microsoft.CSharp'].map(name=>'/reference:'+name+'.dll'),
 '/resource:"desktop\\nyatnyono.ico",nyatnyono.ico',
 ...files.map(name=>'/resource:"dist\\'+name+'",'+name.replaceAll('\\','/')),'"desktop\\NyatnyonoWorld.cs"']
const work=mkdtempSync(join(tmpdir(),'nyatnyono-pc-'))
try{
 writeFileSync(join(work,'order.rsp'),order.join('\r\n'))
 execFileSync(compiler,['@'+join(work,'order.rsp')],{stdio:'inherit'})
}finally{rmSync(work,{recursive:true,force:true})}
console.log(out+' · '+(statSync(out).size/1e6).toFixed(1)+' MB')
