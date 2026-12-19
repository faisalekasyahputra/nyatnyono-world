import fs from 'node:fs'
const read=p=>JSON.parse(fs.readFileSync(p))
const {checks}=read('src/survey-data.json'),data=read('src/map.json')
const out=[]
for(const [id,type,pts] of data.ways){
 if(['stream','river'].includes(type))continue
 let length=0,best=Infinity,point=null
 for(let i=1;i<pts.length;i++){
  const [x,z]=pts[i-1],[a,b]=pts[i],u=a-x,v=b-z,n=Math.hypot(u,v)
  if(n===0)continue
  for(const p of checks){
   const dx=(p.lon-data.lon)*data.sx-x,dz=(data.lat-p.lat)*data.sz-z
   const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(n*n)))
   best=Math.min(best,Math.hypot(dx-t*u,dz-t*v))
  }
  length+=n
  if(!point||n>point.span)point={span:n,x:x+.5*u,z:z+.5*v,heading:Math.round(Math.atan2(u,-v)*180/Math.PI+360)%360}
 }
 if(best<10)continue
 const {x,z,heading}=point
 const lat=(data.lat-z/data.sz).toFixed(7),lon=(data.lon+x/data.sx).toFixed(7)
 out.push({id,lat,lon,heading,x,length:Math.round(length),type})
}
out.sort((a,b)=>a.x-b.x)
console.log('other ways',out.length)
for(const name of ['west','centre','east']){
 const list=out.splice(0,Math.ceil(out.length/({west:3,centre:2,east:1})[name])).sort((a,b)=>b.length-a.length)
 fs.writeFileSync('qa/roads-'+name+'.csv',['id,lat,lon,heading,metres,type',...list.map(({id,lat,lon,heading,length,type})=>[id,lat,lon,heading,length,type].join(','))].join('\n'))
 console.log(name,list.length)
}
