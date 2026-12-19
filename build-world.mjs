import {brandedTemplate} from './branding.mjs'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync} from 'node:fs'
const bundle=await build({entryPoints:['src/world.js'],bundle:true,loader:{'.bin':'binary','.glb':'binary','.jpg':'dataurl'},format:'iife',minify:true,write:false,define:{QA:process.argv.includes('--profile')?'true':'false'}})
const fonts=read('src/view.html','utf8').split('<style>')[1].split('*{box-sizing')[0]
const font=name=>read('node_modules/@fontsource/'+name+'/files/'+name+'-latin-600-normal.woff2').toString('base64')
const html=brandedTemplate('src/world.html').replace('/*STYLE*/',()=>fonts.replace('FRAUNCES',font('fraunces')).replace('JAKARTA',font('plus-jakarta-sans'))+read('src/world.css','utf8')+read('src/atlas.css','utf8')).replace('/*SCRIPT*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
writeFileSync('World.html',html)
