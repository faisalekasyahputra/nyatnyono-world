// Puts the web edition into an Android app that installs and plays without a connection.
//   npm run build:apk              Nyatnyono-World.apk
//   npm run build:apk -- --debug   the same app, open to Chrome's inspector for testing
// Uses the tools of an installed Android SDK directly, so there is no Gradle and nothing to download.
import {execFileSync} from 'node:child_process'
import {existsSync,readdirSync,mkdirSync,mkdtempSync,rmSync,cpSync,statSync} from 'node:fs'
import {homedir,tmpdir} from 'node:os'
import {join,delimiter} from 'node:path'

const {env,platform}=process,windows=platform==='win32',exe=name=>windows?name+'.exe':name
const debug=process.argv.includes('--debug')
const version='1.0.0',oldest=24,target=36
const first=(what,list)=>list.find(path=>path&&existsSync(path))||fail(what)
function fail(what){
 console.error(what+' tidak ditemukan. Pasang Android Studio, atau atur ANDROID_HOME dan JAVA_HOME.')
 process.exit(1)
}
const newest=(folder,has)=>readdirSync(folder).filter(name=>existsSync(join(folder,name,has)))
 .sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(name=>join(folder,name)).at(-1)

const sdk=first('Android SDK',[env.ANDROID_HOME,env.ANDROID_SDK_ROOT,env.LOCALAPPDATA&&join(env.LOCALAPPDATA,'Android','Sdk'),
 join(homedir(),'Library','Android','sdk'),join(homedir(),'Android','Sdk')])
const tools=newest(join(sdk,'build-tools'),join('lib','apksigner.jar'))||fail('Android build-tools')
const library=join(newest(join(sdk,'platforms'),'android.jar')||fail('Android platform'),'android.jar')
const jdk=join(first('Java (JDK)',[env.JAVA_HOME,
 ...[env.ProgramFiles&&join(env.ProgramFiles,'Android','Android Studio','jbr'),'/Applications/Android Studio.app/Contents/jbr/Contents/Home','/opt/android-studio/jbr'],
 ...(env.PATH||'').split(delimiter).map(bin=>join(bin,'..'))].filter(home=>home&&existsSync(join(home,'bin',exe('javac'))))),'bin')
const run=(tool,args)=>execFileSync(tool,args,{stdio:['ignore','pipe','inherit'],encoding:'utf8',maxBuffer:1<<26})
const java=(...args)=>run(join(jdk,exe('java')),args)

await import('./build-pages.mjs')
const work=mkdtempSync(join(tmpdir(),'nyatnyono-apk-')),at=(...path)=>join(work,...path)
try{
 // Everything the pages load. Cloudflare's own files stay behind. Pictures and models are
 // compressed already, so they go in as they are and open faster.
 for(const folder of ['tight/assets/www/assets','plain/assets/www/assets','gen','classes'])mkdirSync(at(folder),{recursive:true})
 for(const name of readdirSync('dist',{recursive:true}))if(statSync(join('dist',name)).isFile()&&!/^(_headers|404\.html)$/.test(name))
  cpSync(join('dist',name),at(/\.(html|js|svg|txt)$/.test(name)?'tight':'plain','assets','www',name))
 run(join(tools,exe('aapt2')),['compile','--dir',join('android','res'),'-o',at('res.zip')])
 // Later builds get a higher number, so Android accepts them as an update.
 const code=new Date().toISOString().replace(/\D/g,'').slice(2,10)
 run(join(tools,exe('aapt2')),['link','-o',at('base.apk'),'-I',library,'--manifest',join('android','AndroidManifest.xml'),
  '--java',at('gen'),'--min-sdk-version',String(oldest),'--target-sdk-version',String(target),
  '--version-code',code,'--version-name',version,...(debug?['--debug-mode']:[]),at('res.zip')])
 const sources=folder=>readdirSync(folder,{recursive:true}).filter(name=>name.endsWith('.java')).map(name=>join(folder,name))
 run(join(jdk,exe('javac')),['-source','11','-target','11','-Xlint:-options','-encoding','UTF-8','-classpath',library,'-d',at('classes'),
  ...sources(join('android','java')),...sources(at('gen'))])
 java('-cp',join(tools,'lib','d8.jar'),'com.android.tools.r8.D8',debug?'--debug':'--release','--min-api',String(oldest),'--lib',library,'--output',at('tight'),
  ...readdirSync(at('classes'),{recursive:true}).filter(name=>name.endsWith('.class')).map(name=>at('classes',name)))
 // Not aapt2: on Windows it writes backslashes into the names, which Android cannot find.
 run(join(jdk,exe('jar')),['--update','--file',at('base.apk'),'-C',at('tight'),'.'])
 run(join(jdk,exe('jar')),['--update','--no-compress','--file',at('base.apk'),'-C',at('plain'),'.'])
 run(join(tools,exe('zipalign')),['-f','-p','4',at('base.apk'),at('aligned.apk')])
 // Android only accepts updates signed with the same key. Without a key of its own the
 // app gets this computer's test key, which Android Studio also uses.
 const own=env.NYATNYONO_KEYSTORE,keys=own||join(homedir(),'.android','debug.keystore')
 if(!existsSync(keys)){
  if(own)fail('Kunci '+own)
  mkdirSync(join(homedir(),'.android'),{recursive:true})
  run(join(jdk,exe('keytool')),['-genkeypair','-keystore',keys,'-storepass','android','-keypass','android','-alias','androiddebugkey',
   '-dname','CN=Android Debug,O=Android,C=US','-keyalg','RSA','-keysize','2048','-validity','10950'])
 }
 const signer=join(tools,'lib','apksigner.jar'),out='Nyatnyono-World'+(debug?'-uji':'')+'.apk'
 java('-jar',signer,'sign','--ks',keys,...(own?['--ks-pass','env:NYATNYONO_KEYSTORE_PASS']:['--ks-pass','pass:android','--ks-key-alias','androiddebugkey']),
  '--v4-signing-enabled','false','--out',out,at('aligned.apk'))
 java('-jar',signer,'verify',out)
 console.log(out+' · '+(statSync(out).size/1e6).toFixed(1)+' MB · versi '+version+' ('+code+')')
}finally{rmSync(work,{recursive:true,force:true})}
