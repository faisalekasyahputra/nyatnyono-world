import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomUUID} from 'node:crypto'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {validate} from './registry.mjs'

const root=dirname(fileURLToPath(import.meta.url))
const file=resolve(process.env.NYATNYONO_DB||resolve(root,'data','nyatnyono.sqlite'))
mkdirSync(dirname(file),{recursive:true})
const db=new DatabaseSync(file)
db.exec(`PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS houses(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, created TEXT NOT NULL, alamat TEXT NOT NULL,
 dusun TEXT NOT NULL, rt INTEGER NOT NULL, rw INTEGER NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL,
 warna TEXT NOT NULL, lantai INTEGER NOT NULL,
 status TEXT DEFAULT 'Menunggu' CHECK(status IN ('Menunggu','Disetujui','Ditolak')),
 UNIQUE(owner,lat,lon));
 CREATE INDEX IF NOT EXISTS houses_status ON houses(status);`)
const [action,id]=process.argv.slice(2)
if(action){
 if(action==='daftar')console.table(db.prepare('SELECT id,created,alamat,dusun,rt,rw,lat,lon,warna,lantai,status FROM houses ORDER BY created DESC').all())
 else if(['setujui','tolak'].includes(action)&&id){
 const result=db.prepare('UPDATE houses SET status=? WHERE id=?').run(action==='setujui'?'Disetujui':'Ditolak',id)
 if(!result.changes)throw Error('Nomor pengajuan tidak ditemukan.')
 console.log('Status diperbarui.')
 }else throw Error('Gunakan daftar, setujui <id>, atau tolak <id>.')
 db.close()
}else{
 const host='127.0.0.1',port=Number(process.env.NYATNYONO_PORT||4318),origin='http://'+host+':'+port
 const files=new Set(['World.html','index.html','Ilustrasi.html','Isometrik.html'])
 const sessions=new Map()
 const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
 try{
 if(req.headers.host!==host+':'+port)return send(403,{})
 const path=req.url.split('?')[0]
 const name=path==='/'?'World.html':path.slice(1)
 if(req.method==='GET'&&files.has(name)){
 const html=readFileSync(resolve(root,name),'utf8')
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
 return res.end(name==='World.html'?html.replace('<body data-world','<body data-server data-world'):html)
 }
 if(path!=='/api/houses')return send(404,{})
 if((req.headers.origin&&req.headers.origin!==origin)||req.headers['sec-fetch-site']==='cross-site')return send(403,{})
 let owner=req.headers.cookie?.match(/(?:^|; )nw_house=([a-f0-9]{64})(?:;|$)/)?.[1]
 if(req.method==='GET'){
 if(!owner){
 owner=randomBytes(32).toString('hex')
 res.setHeader('Set-Cookie','nw_house='+owner+'; HttpOnly; SameSite=Strict; Path=/api/; Max-Age=31536000')
 }
 const mine=db.prepare('SELECT id,created,alamat,dusun,rt,rw,lat,lon,warna,lantai,status FROM houses WHERE owner=? ORDER BY created DESC').all(owner)
 const shared=db.prepare("SELECT lat,lon,warna,lantai FROM houses WHERE status='Disetujui' AND owner<>?").all(owner)
 return send(200,{mine,shared})
 }
 if(!owner||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403,{error:'Aktifkan kuki lokal dan muat ulang.'})
 if(!['POST','DELETE'].includes(req.method))return send(405,{})
 let raw=''
 req.setEncoding('utf8')
 for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send(413,{error:'Data terlalu besar.'})}
 let input
 try{input=JSON.parse(raw)}catch{return send(400,{error:'Data tidak valid.'})}
 if(req.method==='DELETE'){
 if(typeof input?.id!=='string'||!db.prepare('DELETE FROM houses WHERE id=? AND owner=?').run(input.id,owner).changes)return send(404,{error:'Pengajuan tidak ditemukan.'})
 return send(200,{ok:true})
 }
 let row
 try{row=validate(input)}catch(e){return send(400,{error:e.message})}
 const now=Date.now()
 if((sessions.get(owner)||0)>now)return send(429,{error:'Tunggu sejenak sebelum mengirim lagi.'})
 const id=randomUUID(),created=new Date().toISOString()
 const {alamat,dusun,rt,rw,lat,lon,warna,lantai}=row
 const result=db.prepare('INSERT INTO houses(id,owner,created,alamat,dusun,rt,rw,lat,lon,warna,lantai) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner,lat,lon) DO NOTHING').run(id,owner,created,alamat,dusun,rt,rw,lat,lon,warna,lantai)
 if(!result.changes)return send(409,{error:'Titik ini sudah ada di Rumah saya.'})
 sessions.set(owner,now+1000)
 return send(201,{id,created,...row,status:'Menunggu'})
 }catch(e){console.error(e.code||'Kesalahan basis data');if(!res.headersSent)send(500,{error:'Database belum dapat diakses.'})}
 })
 server.listen(port,host,()=>console.log('Nyatnyono World  '+origin+'  •  Ctrl+C untuk berhenti'))
}
