// Clip the side panels along a shared sill and two sloping pillars. Cutting
// through triangles keeps the open door edge straight even on the long quads.
// Each corner carries xyz, a split normal, UV and linear vertex colour.
export function splitPanel(parts,part,data,i,m,rz){
 const x0=data[i],x1=data[i+11],x2=data[i+22]
 if(Math.max(Math.abs(x0),Math.abs(x1),Math.abs(x2))<.56)return false
 const sign=x0+x1+x2<0?-1:1
 const door=(sign<0?'driver':'exit')+(part==='glass'?'Glass':'')
 const edge=rz?.804:.84
 const planes=[
  [0,1,0,-.236],[0,-1,0,rz?1.162:1.122],
  [0,0,1,-m.post],[0,0,-1,m.hinge],
  [0,-1.26,-1,m.hinge+1.26*edge],
  [0,-.21,1,-m.post+.21*edge],
  [sign,0,0,-.56],[sign,-.17,0,-.54]
 ]
 function emit(key,poly){
  if(poly.length<3)return
  const out=parts[key]??=[]
  for(let k=2;k<poly.length;k++)out.push(...poly[0],...poly[k-1],...poly[k])
 }
 let poly
 for(const [a,b,c,d] of planes){
  const distance=(p,j=0)=>a*p[j]+b*p[j+1]+c*p[j+2]+d
  if(!poly){
   const p=distance(data,i),q=distance(data,i+11),r=distance(data,i+22)
   if(Math.max(p,q,r)<=0)return false
   if(Math.min(p,q,r)>=0)continue
   poly=[0,11,22].map(j=>data.subarray(i+j,i+j+11))
  }
  const inside=[],outside=[]
  let prev=poly.at(-1),u=distance(prev)
  for(const point of poly){
   const v=distance(point)
   if((v<0)!==(u<0)){
    const t=u/(u-v),cut=prev.map((x,j)=>x+t*(point[j]-x))
    const scale=Math.hypot(...cut.subarray(3,6))||1
    for(let j=3;j<6;j++)cut[j]/=scale
    inside.push(cut);outside.push(cut)
   }
   ;(v<0?outside:inside).push(point)
   prev=point;u=v
  }
  emit(part,outside)
  if(inside.length<3)return true
  poly=inside
 }
 if(poly)emit(door,poly)
 else (parts[door]??=[]).push(...data.subarray(i,i+33))
 return true
}
