import {brandedTemplate} from './branding.mjs'
import { build } from 'esbuild'
import { readFileSync as read, writeFileSync } from 'node:fs'
const map = !process.argv.includes('--art')
const bundle = await build({entryPoints:[map?'src/explorer.js':'src/main.js'],loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},bundle:true,minify:true,write:false,format:'iife',legalComments:'inline',define:{QA:process.argv.includes('--profile')?'true':'false'}})
const font = (name)=> read('node_modules/@fontsource/'+name+'/files/'+name+'-latin-600-normal.woff2').toString('base64')
writeFileSync(map?'index.html':'Ilustrasi.html',brandedTemplate('src/view.html').replace('</style>', map?read('src/map.css','utf8')+read('src/jalur.css','utf8')+'</style>':'</style>').replace('FRAUNCES',font('fraunces')).replace('JAKARTA',font('plus-jakarta-sans')).replace('/*SCRIPT*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script')))

if(map)writeFileSync('Isometrik.html',read('index.html','utf8').replace('<body>','<body data-iso>').replace('Nyatnyono · Jelajah 3D','Nyatnyono · Isometrik'))
