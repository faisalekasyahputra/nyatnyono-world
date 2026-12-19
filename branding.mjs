import {readFileSync} from 'node:fs'

// Embed the provided artwork byte-for-byte so the standalone HTML also works offline.
export function brandedTemplate(path){
 const png=readFileSync('src/nyatnyono-berseri.png').toString('base64')
 const icon=readFileSync('favicon.svg').toString('base64')
 return readFileSync(path,'utf8')
 .replace('</head>',()=>'<style>'+readFileSync('src/console.css','utf8')+'</style></head>')
 .replace('src="nyatnyono-berseri.png"', 'src="data:image/png;base64,'+png+'"')
 .replace('href="../favicon.svg"', 'href="data:image/svg+xml;base64,'+icon+'"')
}
