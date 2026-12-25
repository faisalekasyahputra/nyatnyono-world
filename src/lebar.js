import data from './map.json'
import {approachRoute} from './lintasan.js'

// How wide every street is, and what stands along the main road.
// Metres along the main road (s) count from the start of approachRoute(), just
// outside the gate. Side 1 is the right hand when walking up to the mosque.
// Class averages in metres, only for streets that nobody has measured.
export const widths={tertiary:4.5,unclassified:5.3,residential:4.4,living_street:3.1,path:1.55,footway:1.65,service:3.2}

// Read from KartaView photos (CC BY-SA 4.0, © Grab and KartaView Contributors):
// camera height, trucks and the 3 m dashes give the scale, within about 15%.
// [from, to, width, basis, range seen, photo numbers]
const observed=[
 [-400,-65,4.5,'perkiraan'],
 // The kerbs of the gate model stand 6.58 m apart. OSM has 4 m from s 25 on.
 [-65,43,6.6,'foto',[5.4,7],[891302722]],
 [464,909,4.2,'foto',[3.4,5.8],[2625540148,2625540104,838504558,765471578,780355790,2625539805]],
 [1503,1750,4.4,'foto',[4.2,4.6],[838231994]],
 [1750,2350,4,'foto',[3.4,4.2],[838232226,838232554,812629758]],
 [2350,2640,3.5,'foto',[3,3.6],[2625108631]],
 [2640,2720,4,'perkiraan'],
 [2720,2866,3.8,'foto',[3.6,3.9],[838234882]],
 [2866,2920,widths.residential,'perkiraan']
]
// The access to the coach park is too narrow to see in any open photo.
export const branch=[[623697089,'perkiraan'],[623697088,'perkiraan']]

const route=approachRoute(()=>0)
const vertex=new Map(route.points.map(([x,z],i)=>[x+','+z,route.nodes[i]]))
// Distance along the main road at each vertex of a mapped way, or null beside it.
const chains=new Map(),outer=1167760083,west=1166531011
for(const [id,type,points] of data.ways){
 if(type!=='tertiary')continue
 const at=points.map(p=>vertex.get(p.join())??null)
 if(at.filter(s=>s!==null).length>1||id===outer)chains.set(id,at)
}
// Two ways carry on where the route begins and where it turns off to the mosque.
for(const [id,step] of [[outer,-1],[west,1]]){
 const at=chains.get(id),points=data.ways.find(w=>w[0]===id)[2]
 for(let i=1;i<at.length;i++)if(at[i-1]!==null&&(at[i]??null)===null)at[i]=at[i-1]+step*Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
}

// Stretches of the main road in order: {from,to,width,basis,range,photos}.
export const stretches=observed.map(([from,to,width,basis,range,photos])=>({from,to,width,basis,range,photos}))
for(const [id,,,tags] of data.ways){
 if(!chains.has(id)||!tags?.width)continue
 const on=chains.get(id).filter(s=>s!==null)
 let list=[[Math.min(...on),Math.max(...on)]]
 for(const [a,b] of observed)list=list.flatMap(([l,r])=>[[l,Math.min(r,a)],[Math.max(l,b),r]].filter(([u,v])=>v-u>.5))
 for(const [from,to] of list)stretches.push({from,to,width:tags.width,basis:'OSM',way:id})
}
stretches.sort((a,b)=>a.from-b.from)
// Join OSM ways of one width and close gaps of a few metres at the seams.
for(let i=1;i<stretches.length;i++){
 const a=stretches[i-1],b=stretches[i]
 if(b.from-a.to>12)throw Error('Lebar jalan utama belum tercatat di '+Math.round(a.to))
 if(a.basis==='OSM'&&b.basis==='OSM'&&a.width===b.width){a.to=b.to;stretches.splice(i--,1)}
 else a.to=b.from
}
// Each change of width is spread over twice this distance.
export const taper=6
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export function widthAt(s){
 let w=stretches[0].width
 for(let i=1;i<stretches.length&&s>stretches[i].from-taper;i++)w+=(stretches[i].width-w)*ease((s-stretches[i].from+taper)/taper/2)
 return w
}

// Every mapped line cut into parts of one width: [id, type, points, width, chain].
// Only main road parts have a chain, the distance along the road of each point.
export const ruas=[]
for(const [id,type,points,tags] of data.ways){
 const chain=chains.get(id)
 if(!chain){ruas.push([id,type,points,tags?.width||widths[type]]);continue}
 // West of the mosque the road goes on while the route turns off.
 const wide=s=>widthAt(id===west?Math.min(s,2850):s)
 let last=null
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],a=chain[i-1],b=chain[i],l=Math.min(a,b),r=Math.max(a,b)
  if(a===null||b===null){ruas.push([id,type,[points[i-1],points[i]],tags?.width||widths[type]]);last=null;continue}
  const n=stretches.some(p=>p.from>l-taper&&p.from<r+taper)?Math.max(1,Math.ceil((r-l)/2)):1
  for(let k=0;k<n;k++){
   const at=t=>t===0?points[i-1]:t===n?points[i]:[x+(u-x)*t/n,z+(v-z)*t/n]
   const w=wide(a+(b-a)*(k+.5)/n),s=a+(b-a)*(k+1)/n
   if(last&&Math.abs(last[3]-w)<1e-6){last[2].push(at(k+1));last[4].push(s)}
   else ruas.push(last=[id,type,[at(k),at(k+1)],w,[a+(b-a)*k/n,s]])
  }
 }
}

// Corners of the main road with their distance, from the outer end to the mosque.
const axis=[...route.points.map((p,i)=>[route.nodes[i],p])]
{
 const start=route.nodes[1],points=data.ways.find(w=>w[0]===outer)[2]
 axis.push(...chains.get(outer).map((s,i)=>[s,points[i]]).filter(([s])=>s<start-.01))
 axis.splice(axis.findIndex(([s])=>s===0),1)
 axis.sort((a,b)=>a[0]-b[0])
}
// Point and direction at a distance along the main road, also outside the gate.
export function centre(s){
 let i=1
 while(i<axis.length-1&&axis[i][0]<s)i++
 const [a,[x,z]]=axis[i-1],[b,[u,v]]=axis[i],l=b-a,t=(s-a)/l
 return {x:x+(u-x)*t,z:z+(v-z)*t,dx:(u-x)/l,dz:(v-z)/l}
}
export const outset=axis[0][0]
// The mapped line has corners where the road has bends. The mean over 6 m to
// either side cuts them, and the asphalt covers both lines: it is a little wider
// on the inside of a bend, never narrower than recorded.
export function curve(s){
 let x=0,z=0
 for(let i=-6;i<=6;i++){const p=centre(s+i);x+=p.x/13;z+=p.z/13}
 return {x,z}
}
// Extra asphalt on the inside of the bends as [middle, points].
export const inner=[]
for(let s=outset+7,run=null;s<2860;s++){
 const c=centre(s),p=curve(s)
 if(Math.hypot(p.x-c.x,p.z-c.z)<.03){run=null;continue}
 if(!run)inner.push([s,run=[]])
 run.push([p.x,p.z]);inner.at(-1)[0]=s-run.length/2
}
export function centreLine(from,to){
 const a=centre(from),b=centre(to)
 return [[a.x,a.z],...axis.filter(([s])=>s>from&&s<to).map(([,p])=>p),[b.x,b.z]]
}

// Painted centre line, only where a photo shows one. The newest photo decides:
// those of 2025 at 585, 854 and 1,240 m have a line which those of 2020 lack.
export const marking=[[-400,318,'putus'],[318,352,'utuh'],[352,464,'putus'],[560,1260,'putus']]
// Open concrete drains, 20 to 25 m to either side of the photo that shows them.
export const drains=[[832,876,-1,2625539805],[922,966,1,759944194],[1034,1072,1,797919534],[1288,1332,1,812633122],[1434,1460,1,812632950]]
// Nearest place for the channel, from the middle of the road.
export const drainAt=s=>Math.max(widthAt(s)/2+.95,2.95)
export const drainWide=.7
// Black and white kerbs with a pavement, on both sides.
export const pavement={from:-65,to:43,width:1.6}
// Ground beside the asphalt which is built over, so nothing grows there.
export function built(s,side){
 if(s>pavement.from&&s<pavement.to)return pavement.width
 for(const [from,to,k] of drains)if(k===side&&s>from-1&&s<to+1)return drainAt(s)+drainWide-widthAt(s)/2
 return 0
}
// Stone wall behind the drain: [from, to, side, height, photo].
export const walls=[[1288,1332,1,1.15,812633122]]
// Steep green bank behind the mossy wall of 2,793 to 2,829 m, photo 838234882.
// The survey shows falling ground here. Metres from the middle of the road, and
// height above it. The photo hides the top, so rise is an estimate.
export const bank={from:2768,to:2834,side:1,foot:6.1,rise:2.7,crest:8,back:25}
// Trucks pass each other with their outer wheels on the shoulder.
export const shoulder=1.1
// Nothing solid may stand nearer to the middle of the main road than this: a bus
// that passes another one in a bend needs 3.6 m on its own side.
export const clearanceAt=width=>Math.max(width/2+1.2,3.6)
