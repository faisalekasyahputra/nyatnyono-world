import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Pages uses hashed URLs. The offline build embeds the same GLBs as bytes.
export function loadModel(source){
 const loader=new GLTFLoader()
 return typeof source==='string'?loader.loadAsync(source):loader.parseAsync(source.slice().buffer,'')
}
