// Match the actual ground mesh, including its high-resolution village patches.
// The extreme heights of a plane clipped to a polygon occur at its vertices.
// Testing just the four corners misses ridges passing through the floor.
export function terrainUnder(geometry){
 const pos=geometry.attributes.position.array,idx=geometry.index.array
 const cells=new Map(),cell=n=>Math.floor(n/32),key=(x,z)=>x*10000+z
 for(let i=0;i<idx.length;i+=3){
  const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
  const x=cell(Math.min(pos[a],pos[b],pos[c])),z=cell(Math.min(pos[a+2],pos[b+2],pos[c+2]))
  const k=key(x,z)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(i)
 }
 return function bounds(p){
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs)
  let low=Infinity,high=-Infinity
  // Each cell indexes triangle minima. The largest terrain grid step is 30 m.
  for(let x=cell(l)-1;x<=cell(r);x++)for(let z=cell(t)-1;z<=cell(b);z++){
   for(const i of cells.get(key(x,z))||[]){
    const A=3*idx[i],B=3*idx[i+1],C=3*idx[i+2]
    const X=pos[A],Z=pos[A+2],U=pos[B],V=pos[B+2],S=pos[C],T=pos[C+2]
    if(Math.max(X,U,S)<l||Math.min(X,U,S)>r||Math.max(Z,V,T)<t||Math.min(Z,V,T)>b)continue
    const det=(U-X)*(T-Z)-(V-Z)*(S-X)
    if(!det)continue
    let poly=p
    for(let j=0;j<3&&poly.length;j++){
     const a=3*idx[i+j],d=3*idx[i+(j+1)%3]
     const u=pos[d]-pos[a],v=pos[d+2]-pos[a+2]
     const side=q=>((q[1]-pos[a+2])*u-(q[0]-pos[a])*v)*Math.sign(det)
     const clipped=[]
     let prev=poly.at(-1),f=side(prev)
     for(const q of poly){
      const g=side(q)
      if(f*g<0){
       const k=f/(f-g)
       clipped.push([prev[0]+k*(q[0]-prev[0]),prev[1]+k*(q[1]-prev[1])])
      }
      if(g>=0)clipped.push(q)
      prev=q;f=g
     }
     poly=clipped
    }
    for(const [px,pz] of poly){
     const u=((px-X)*(T-Z)-(pz-Z)*(S-X))/det
     const v=((pz-Z)*(U-X)-(px-X)*(V-Z))/det
     const h=pos[A+1]*(1-u-v)+pos[B+1]*u+pos[C+1]*v
     low=Math.min(low,h);high=Math.max(high,h)
    }
   }
  }
  if(!Number.isFinite(high))throw Error('Tapak di luar permukaan medan')
  return {bottom:low-.25,floor:high+.24}
 }
}
