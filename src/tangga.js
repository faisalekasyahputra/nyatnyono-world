// Right-hand stair beside the pilgrimage arch. Grade and tread spacing
// interpolate the two landings. They are model dimensions, not a survey.
const c=Math.cos(2.11),s=Math.sin(2.11)
export const archHeight=d=>9.45+.168*Math.min(d,6)+.064*Math.max(0,d-6)-.03*Math.max(0,d-20)
export const treads=Array.from({length:24},(_,i)=>{
 const run=i<16?.75:1.6,start=i<16?-6+i*run:6+(i-16)*run
 return {start,run,y:archHeight(start+run)+.074}
})
export function stairFloor(x,z,base){
 if(x< -92||x> -63||z< -87||z> -67)return base
 const u=(x+69)*c-(z+76)*s,d=-(x+69)*s-(z+76)*c
 if(Math.abs(u-5.1)>1.05||d< -6||d>=18.8)return base
 return Math.max(base,treads[Math.min(23,d<6?Math.floor((d+6)/.75):16+Math.floor((d-6)/1.6))].y)
}
