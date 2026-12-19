export function emitter(T,listener,anchor,buffer,{near=1,far=30,rolloff=1,volume=.5,loop=true}={}){
 if(!(near>0&&far>=near&&rolloff>=0&&volume>=0))throw Error('Invalid sound settings')
 const node=new T.PositionalAudio(listener)
 node.setBuffer(buffer)
 node.setDistanceModel('inverse')
 node.setRefDistance(near)
 node.setMaxDistance(far)
 node.setRolloffFactor(rolloff)
 node.setLoop(loop)
 node.setVolume(volume)
 anchor.add(node)
 let disposed=false
 return {node,async start(){
  if(disposed)return
  await listener.context.resume()
  if(!disposed&&!node.isPlaying)node.play()
 },dispose(){
  if(disposed)return
  disposed=true
  if(node.isPlaying)node.stop()
  node.removeFromParent()
  node.disconnect()
  node.panner.disconnect()
  node.gain.disconnect()
 }}
}
