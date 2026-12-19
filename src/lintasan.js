import data from './map.json'
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const way=id=>data.ways.find(w=>w[0]===id)[2]
// The same OSM junction is used on the outward and return journeys.
const lane=way(746832773),main=way(1166531011),fork=main.findIndex(([x,z])=>x===lane[0][0]&&z===lane[0][1])
const fromMosque=[[-35,-90.35],[-38.6,-93.85],...lane.slice(3,10),[-131,-32.35],[-131,-36],[-131,-60],[-131,-70],[-131.75,-76.36],[-133.35,-75.42]]
const back=fromMosque.slice(1,-1).reverse()
const boulevard=main.slice(fork,main.findIndex(([x])=>x<=-126)+1)
const towardsSpring=[...back,lane[1],...boulevard,...way(646186075).slice(0,-1).reverse(),[-225.69,-153.02],[-244.76,-145.64],[-247.71,-144.5]]
const bridge=way(1167760084)
export const gatePoint=bridge[0].map((n,i)=>(n+bridge[1][i])/2)
export const gateYaw=Math.atan2(bridge[1][0]-bridge[0][0],bridge[1][1]-bridge[0][1])
export const stairBase=13.55
export const stairRise=(21-stairBase)/45
export const flights=[36,44,52]
export function stepsAt(z){
 return flights.reduce((total,start)=>total+clamp((-z-start)/.38,0,15),0)
}

export function trace(path,height){
 const samples=[],nodes=[0]
 let length=0
 for(let i=0;i<path.length-1;i++){
 const [x,z]=path[i],[a,b]=path[i+1],d=Math.hypot(a-x,b-z)
 if(!d)continue
 samples.push({x,z,dx:(a-x)/d,dz:(b-z)/d,start:length,end:length+d})
 length+=d;nodes.push(length)
 }
 function at(s,side=0){
 s=clamp(s,0,length)
 const seg=samples.find(l=>l.end>=s),u=s-seg.start
 const x=seg.x+u*seg.dx-side*seg.dz,z=seg.z+u*seg.dz+side*seg.dx
 let y=height(x,z)
 if(Math.abs(x+131)<2&&z<=-36&&z>=-60)y=stairBase+stairRise*stepsAt(z)
 if(x<-130&&x>-136.6&&z<-74&&z>-79)y=21+.416*clamp((-x-131.75)/1.4,0,1)
 if(x<-243&&z<-141&&z>-149)y=11+1.48*clamp((4.543-(x+249)*Math.sin(1.94)-(z+144)*Math.cos(1.94))/3.213,0,1)
 return {x,y,z}
 }
 return {samples,length,at,nodes}
}
export function journey(height){
 const out=trace(fromMosque,height)
 const trail=trace([...fromMosque,...towardsSpring],height)
 const shrine=out.length,ends=trail.length
 const marks=[0,shrine,ends]
 const stops=[0,3,4]
 const landmarks=[[0,'Masjid Subulussalam'],[11,'Jalan menuju gapura'],[41,'Gapura peziarah'],[69,'Menuju Gg. Kamboja'],[out.nodes[8],'Jl. Buntu'],[out.nodes[10],'Tangga makam'],[shrine-8,'Pelataran makam'],[shrine+2,'Turun ke Jl. Buntu'],[2*shrine-out.nodes[9],'Kembali ke masjid'],[2*shrine-44,'Gapura peziarah'],[2*shrine-14,'Simpang masjid'],[2*shrine+31,'Jl. Hasan Munadi'],[ends-141,'Belokan ke sendang'],[ends-109,'Gang Mawar'],[ends-38,'Deretan warung'],[ends-6,'Tangga sendang']]
 return {...trail,marks,stops,landmarks}
}

const reverse=id=>way(id).slice().reverse()
const cut=(p,node)=>p.findIndex(q=>q[0]===node[0]&&q[1]===node[1])
const bend=way(554771251),last=way(1411214497),east=way(1167760083)
const trunk=[gatePoint,...reverse(1396452928),...reverse(1396452929),...bend.slice(cut(bend,way(1166530993)[0])).reverse(),...way(1166530993)]
const south=[1186538629,1186538628,1167760100,1167760099,1186538613,1186538612,1212659682].flatMap(way)
// Stay on Hasan Munadi past the eastern alley. The mosque junction is also
// used in reverse on the return leg from the shrine toward the spring.
const eastFork=cut(main,last.at(-1))
if(eastFork<0||fork<=eastFork)throw Error('Simpang Jl. Hasan Munadi tidak ditemukan')
const west=main.slice(0,eastFork+1)
const mainClimb=main.slice(eastFork+1,fork+1)
const mosqueAccess=[lane[1],fromMosque[1],fromMosque[0]]
const eastAlley=last.slice(cut(last,way(1427098879).at(-1))).reverse()
export const approach=[eastAlley.at(-1),[80,-85],[51,-87.5],[35,-86],[18,-85],[6,-85],[-6,-87],[-13,-88],[-19,-88.5],[-26,-88.3],...fromMosque.slice(0,1)]
// The alley remains paved, with its houses and trees independent of tour distances.
export const eastStreet=height=>trace([...eastAlley.slice(0,-1),...approach],height)
export const preview=[east[0][0]+10,east[0][1]-6.66]
const join=(...parts)=>parts.flat().filter((p,i,all)=>!i||Math.hypot(p[0]-all[i-1][0],p[1]-all[i-1][1])>.05)
export function approachRoute(height){
 const parts=[[preview,east[0],...trunk],south,west,mainClimb,mosqueAccess]
 const points=join(...parts)
 const distances=parts.map((_,i)=>trace(join(...parts.slice(0,i+1)),height).length)
 return {...trace(points,height),points,distances}
}

// Front of the office on Hasan Munadi, followed by the turn into the terminal.
// The parking entrance is on OSM 623697089. The last few metres cross the lot.
export const terminalPoint=[(110.3857457-data.lon)*data.sx,(data.lat+7.1479999)*data.sz]
const access=way(623697089),aisle=way(623697088)
const officeNode=main.findIndex(([x,z])=>x===187.1&&z===-134.5)
const terminalTurn=cut(main,access[0])
const lotEntry=cut(access,aisle[0])
if(terminalTurn<0||officeNode<=terminalTurn||officeNode>=fork||lotEntry<0)throw Error('Sambungan terminal tidak ditemukan')
export function itinerary(height){
 const approach=approachRoute(height),trail=journey(height)
 const out=approach.points.findIndex(p=>p===main[officeNode])
 if(out<0)throw Error('Simpang kantor tidak ditemukan')
 const office=approach.nodes[out]-approach.length
 const direct=main.slice(officeNode,fork+1).reverse()
 const reverseSpring=towardsSpring.slice(towardsSpring.indexOf(main[fork])).reverse()
 const toOffice=join(reverseSpring,direct)
 const reverseMain=main.slice(terminalTurn,officeNode+1).reverse()
 const toLot=join(reverseMain,access.slice(0,lotEntry+1))
 const inside=aisle[0].map((n,i)=>n+(aisle[1][i]-n)*.085)
 const branch=join(toLot,[inside,terminalPoint])
 const back=trace(join(toOffice,branch),height)
 const spring=trail.length,returnOffice=spring+trace(toOffice,height).length
 const final=spring+back.length
 const stops=[-approach.length,office,trail.marks[1],spring,returnOffice,final]
 const names=['Gapura utama','Kantor Desa','Makam','Sendang','Kantor Desa','Terminal bus']
 const legs=stops.slice(1).map((end,i)=>({start:stops[i],end,from:names[i],to:names[i+1]}))
 const at=(s,side=0)=>s<0?approach.at(approach.length+s,side):s<=spring?trail.at(s,side):back.at(s-spring,side)
 const forkBack=spring+trace(reverseSpring,height).length
 const turn=returnOffice+trace(reverseMain,height).length
 const entry=returnOffice+trace(toLot,height).length
 const landmarks=[[spring,'Kembali lewat Gang Mawar'],[spring+118,'Jl. Hasan Munadi · arah kantor'],[forkBack-20,'Simpang masjid · arah Kantor Desa'],[forkBack+12,'Jl. Hasan Munadi · arah kantor'],[returnOffice-12,'Kantor Desa Nyatnyono'],[returnOffice+5,'Jl. Hasan Munadi · arah terminal'],[turn-18,'Belok kiri menuju terminal'],[turn+4,'Jalan akses terminal'],[entry-12,'Masuk area parkir bus'],[final-9,'Terminal Bus Nyatnyono']]
 return {approach,trail,back,at,legs,stops,office,returnOffice,spring,final,turn,entry,forkBack,landmarks}
}
