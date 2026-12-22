import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'

const read=file=>readFileSync(file,'utf8')
const out='dist'
rmSync(out,{recursive:true,force:true})
mkdirSync(out+'/assets',{recursive:true})
function put(name,data){writeFileSync(out+'/'+name,data)}
function asset(name,ext,data){
 const hash=createHash('sha256').update(data).digest('hex').slice(0,12)
 const file='assets/'+name+'-'+hash+'.'+ext
 put(file,data)
 return '/'+file
}
const routes=s=>s.replaceAll('index.html#','/peta#').replaceAll('World.html#','/#').replaceAll('Ilustrasi.html','/ilustrasi')
const {metafile}=await build({
 entryPoints:['src/world.js','src/explorer.js','src/main.js'],
 bundle:true,splitting:true,format:'esm',minify:true,metafile:true,
 outdir:out,publicPath:'/',entryNames:'assets/[name]-[hash]',
 chunkNames:'assets/shared-[hash]',assetNames:'assets/[name]-[hash]',
 loader:{'.bin':'binary','.glb':'file','.jpg':'file'},define:{QA:'false'},
 plugins:[{name:'pages-links',setup(api){
  api.onLoad({filter:/[\\/]src[\\/](explorer|garasi|main)\.js$/},({path})=>({contents:routes(read(path))}))
 }}]
})
const logo=asset('logo','png',readFileSync('src/nyatnyono-berseri.png'))
const icon=asset('favicon','svg',readFileSync('favicon.svg'))
function font(name){
 return asset(name,'woff2',readFileSync('node_modules/@fontsource/'+name+'/files/'+name+'-latin-600-normal.woff2'))
}
const view=read('src/view.html')
const fonts=view.split('<style>')[1].split('*{box-sizing')[0]
const fraunces=font('fraunces'),jakarta=font('plus-jakarta-sans')
// Every picture a page draws starts downloading with the page, not after its scripts have run.
function pictures(file,seen=new Set()){
 for(const {path} of metafile.outputs[file]?.imports||[])if(!seen.has(path)){seen.add(path);pictures(path,seen)}
 return [...seen].filter(path=>path.endsWith('.jpg'))
}
const early=path=>'<link rel="preload" as="image" crossorigin href="/'+path.slice(out.length+1)+'">'
function page(entry,template,extra=''){
 const file=Object.keys(metafile.outputs).find(key=>metafile.outputs[key].entryPoint==='src/'+entry+'.js')
 if(!file)throw Error('Missing entry '+entry)
 return routes(template)
  .replace('</title>',()=>'</title>'+pictures(file).map(early).join(''))
  .replace('/*STYLE*/',()=>fonts+read('src/world.css')+read('src/atlas.css'))
  .replace('</style>',()=>extra+read('src/console.css')+'</style>')
  .replace('data:font/woff2;base64,FRAUNCES',fraunces)
  .replace('data:font/woff2;base64,JAKARTA',jakarta)
  .replaceAll('nyatnyono-berseri.png',logo).replace('../favicon.svg',icon)
  .replace('<script>/*SCRIPT*/</script>','<script type="module" src="/'+file.slice(out.length+1)+'"></script>')
}
const map=page('explorer',view,read('src/map.css')+read('src/jalur.css'))
put('index.html',page('world',read('src/world.html')))
put('peta.html',map)
put('isometrik.html',map.replace('<body>','<body data-iso>').replace('Jelajah 3D','Isometrik'))
put('ilustrasi.html',page('main',view))
put('404.html','<!doctype html><html lang="id"><title>404</title><p>Halaman tidak ditemukan. <a href="/">Kembali ke Nyatnyono World</a></p></html>')
put('_headers','/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n')
put('LICENSES.txt',read('LICENSES.txt'))
let total=0,largest=0
for(const file of readdirSync(out,{recursive:true})){
 const st=statSync(out+'/'+file)
 if(!st.isFile())continue
 if(st.size>25*1024*1024)throw Error('Above Pages limit: '+file)
 total+=st.size;largest=Math.max(largest,st.size)
}
console.log({total,largest})
