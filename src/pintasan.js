import {shopSite} from './mart.js'
import {density} from './terminal.js'
import {garage} from './garasi.js'
import {setupConsole} from './console.js'
import {gatePoint,gateYaw,terminalPoint} from './lintasan.js'
import {hall,outside} from './warga.js'
import data from './map.json'

// Data Kependudukan Desa Nyatnyono 2025, as cited in
// https://eprints2.undip.ac.id/id/eprint/33264/3/Bab%202%20%2852%29.pdf#page=4
const hamlets=['Blanten','Brangkah','Dampyak','Gelap','Gondang','Nyatnyono','Ngaglik','Sendang Putri','Sendangrejo','Sigade','Sipol','Siroto','Sogo']
const aliases={Brangkah:'Branggah / Brangkah',Nyatnyono:'Krajan / Nyatnyono',Sendangrejo:'Sendang Rejo',candirejo:'Candirejo'}
export const placeName=name=>aliases[name]||name
export const places=data.places.map(([name,x,z])=>({title:placeName(name),symbol:'Kampung',x,z,group:hamlets.includes(name)?1:2}))
export function gateway(){
 const d=Math.max(17.5,12.7*innerHeight/innerWidth)
 return {x:gatePoint[0]+Math.sin(gateYaw)*d,z:gatePoint[1]+Math.cos(gateYaw)*d,yaw:gateYaw,distance:d}
}
export const shops=[
 ['Toko Umi',{x:186.64,z:-133.31},2.06],['Teras Toko Umi',{x:183.54,z:-131.53},2.125],
 ['Samping Toko Umi',{x:169.02,z:-137.21},3.036],['Gang musala',{x:180.89,z:-111.81},1.121]
]
export const sites=[
 {title:'Gapura utama',symbol:'Gapura',gate:true},
 {title:'Masjid Subulussalam',symbol:'Masjid',site:0,x:-36,z:-94,yaw:Math.PI},
 {title:'Makam Syekh Hasan Munadi',symbol:'Makam',site:3,x:-131,z:-73,yaw:1.57},
 {title:'Sendang Kalimah Toyyibah',symbol:'Sendang',site:4,x:-229,z:-152,yaw:1.94},
 {title:'Jalan menuju gapura',symbol:'Jalan',site:1,x:-44,z:-91,yaw:2.06},
 {title:'Gapura peziarah',symbol:'Gapura',site:2,x:-60,z:-81,yaw:2.11},
 {title:'Tangga makam',symbol:'Jalan',x:-131,z:-33,yaw:0},
 // A little to the right: the player's BeAT is parked on the straight line to the door.
 {title:'Kantor Desa / Balai Desa',id:'office',symbol:'Kampung',...outside(.9,14.8),yaw:hall.yaw+.064},
 {title:'Terminal Bus Nyatnyono',symbol:'Bus',id:'bus',x:terminalPoint[0],z:terminalPoint[1],yaw:1.015},
 shopSite,
 ...shops.map(([title,p,yaw],shop)=>({title,...p,yaw,shop,symbol:'Kampung'}))
]
export const coastalSites=[
 {title:'Hutan pesisir',symbol:'Panorama',id:'forest',x:1812,z:-1780,yaw:-Math.PI/2},
 {title:'Tebing laut',symbol:'Sendang',id:'coast',x:1902,z:-1780,yaw:-Math.PI/2}
]
export function consoleUI(options){
 garage(options.ride)
 const busy=document.createElement('button')
 busy.id='busCrowd'
 const styles=['Sepi','Foto 2025','Ramai']
 busy.textContent='Suasana terminal · '+styles[density]
 busy.title='Ganti ke '+styles[(density+1)%3]+' dan buka terminal'
 busy.onclick=()=>{
 const dest=new URL(location.href)
 dest.searchParams.set('suasana',['sepi','foto','ramai'][(density+1)%3])
 dest.hash='terminal'
 location.assign(dest)
 }
 document.body.append(busy)
 options.groups[0][1].push('viewCars','busCrowd')
 return setupConsole({...options,sites:options.world?[...sites,...coastalSites]:sites,places})
}
