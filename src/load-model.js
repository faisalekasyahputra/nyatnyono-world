import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Pages uses hashed URLs. The offline build embeds the same GLBs as bytes.
// Compressed meshes need their decoder; only the village fleet uses one.
export function loadModel(source,decoder=null){
 const loader=new GLTFLoader().setMeshoptDecoder(decoder)
 return typeof source==='string'?loader.loadAsync(source):loader.parseAsync(source.slice().buffer,'')
}
