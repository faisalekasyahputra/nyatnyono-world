import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Pages uses hashed URLs. The offline build embeds the same files instead.
// Models report to a manager of their own, so the default one counts pictures only.
const models=new T.LoadingManager(),manager=T.DefaultLoadingManager
// A wall is black until its picture arrives. The page asks for every picture while
// it starts, so one turn later the list is complete. The limit covers a stuck request.
const pictures=new Promise(done=>{
 setTimeout(()=>{
  manager.onLoad=done
  manager.itemStart('desa');manager.itemEnd('desa')
 })
 setTimeout(done,60000)
})

// Keeps the loading screen up, with a percentage, until the village has its colours.
export function whenPainted(note){
 const text=note.textContent
 manager.onProgress=(url,loaded,total)=>{note.textContent=text+' '+Math.round(loaded/total*100)+'%'}
 return pictures
}

// On the web the vehicles let the pictures go first, and a dropped connection gets
// two more tries. Compressed meshes need a decoder.
export function loadModel(source,decoder=null){
 const loader=new GLTFLoader(models).setMeshoptDecoder(decoder)
 if(typeof source!=='string')return loader.parseAsync(source.slice().buffer,'')
 const attempt=tries=>loader.loadAsync(source).catch(error=>{
  if(!tries)throw error
  return new Promise(done=>setTimeout(done,1500)).then(()=>attempt(tries-1))
 })
 return pictures.then(()=>attempt(2))
}
