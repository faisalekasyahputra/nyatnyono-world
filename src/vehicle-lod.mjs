export function diameter(THREE,camera,sphere,height){
  const r=sphere.radius
  if(!Number.isFinite(height) || height<=0 || !Number.isFinite(r) || r<0) throw Error("Invalid bounds")
  const yScale=Math.abs(camera.projectionMatrix.elements[5])
  if(camera.isOrthographicCamera) return height*r*yScale
  if(!camera.isPerspectiveCamera) throw Error("Unsupported projection")
  const center=new THREE.Vector3().copy(sphere.center).applyMatrix4(camera.matrixWorldInverse)
  const z=-center.z
  if(z+r<=0) return 0
  return z<=r ? Infinity : height*yScale*r/Math.sqrt(z*z-r*r)
}
export function chooseLOD(px,cuts,previous,h=.15){
  if(!(px>=0) || !(h>=0 && h<1) || cuts.some((v,i)=>!Number.isFinite(v)||v<=0||(i && v>=cuts[i-1])))
    throw Error("Expected decreasing positive thresholds")
  if(previous==null) return cuts.filter(c=>px<c).length
  if(!Number.isInteger(previous)||previous<0||previous>cuts.length) throw Error("Invalid prior level")
  let level=previous
  while(level<cuts.length && px<cuts[level]*(1-h)) level++
  while(level>0 && px>=cuts[level-1]*(1+h)) level--
  return level
}
