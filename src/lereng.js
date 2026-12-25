// Smooth profile for a road over noisy survey heights. Weighted least squares:
// stay near the measured height, bend as little as possible, and lean back
// from gradients steeper than the limit. The matrix has five diagonals, so one
// solution costs a few operations per point.
// height and weight per point, step in metres. wave: bumps shorter than this
// many metres are survey noise. steepest: rise per metre to stay below.
export function profile(height,weight,{step=2,wave=80,steepest=.2}={}){
 const n=height.length
 if(n<3)return Float64Array.from(height)
 const bend=(wave/(2*Math.PI*step))**4,push=bend*.12,limit=steepest*step
 const a=new Float64Array(n),b=new Float64Array(n),c=new Float64Array(n)
 for(let i=0;i<n;i++)a[i]=weight[i]
 for(let i=0;i<n-2;i++){
  a[i]+=bend;a[i+1]+=4*bend;a[i+2]+=bend
  b[i]-=2*bend;b[i+1]-=2*bend;c[i]+=bend
 }
 let x=Float64Array.from(height),slope=new Float64Array(n)
 const solve=steep=>{
  const d=a.slice(),e=b.slice(),r=new Float64Array(n)
  for(let i=0;i<n;i++)r[i]=weight[i]*height[i]
  // Where the last answer was too steep, pull the gradient to the limit.
  for(let i=0;i<n-1;i++)if(steep[i]){
   d[i]+=push;d[i+1]+=push;e[i]-=push
   r[i]-=push*slope[i];r[i+1]+=push*slope[i]
  }
  const D=new Float64Array(n),l=new Float64Array(n),m=new Float64Array(n)
  for(let i=0;i<n;i++){
   D[i]=d[i]-(i?l[i-1]**2*D[i-1]:0)-(i>1?m[i-2]**2*D[i-2]:0)
   l[i]=(e[i]-(i?l[i-1]*m[i-1]*D[i-1]:0))/D[i];m[i]=c[i]/D[i]
   r[i]-=(i?l[i-1]*r[i-1]:0)+(i>1?m[i-2]*r[i-2]:0)
  }
  for(let i=n-1;i>=0;i--)r[i]=r[i]/D[i]-(i<n-1?l[i]*r[i+1]:0)-(i<n-2?m[i]*r[i+2]:0)
  return r
 }
 const steep=new Uint8Array(n)
 x=solve(steep)
 for(let pass=0;pass<24;pass++){
  let more=false
  for(let i=0;i<n-1;i++){
   const g=x[i+1]-x[i]
   if(Math.abs(g)>limit*1.01){if(!steep[i])more=true;steep[i]=1;slope[i]=Math.sign(g)*limit}
  }
  if(!more)break
  x=solve(steep)
 }
 return x
}
