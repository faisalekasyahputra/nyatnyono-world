import {T} from './kit.js'
import {warm} from './geo.js'

// Linear-light interpolation, with a long warm dawn and a shorter dusk.
const stops=[
 [0,0x263753,0x09172e,0xb3cfff,.28,.75,.0046],
 [270,0x334059,0x172444,0xebccd7,.33,.78,.0053],
 [340,0xf4d8ae,0x799ec9,0xffbb79,1.43,1.54,.0067],
 [453,0xe4e8d7,0x6cb6ef,0xffdfac,1.94,1.76,.0045],
 [690,0xeaf2e9,0x48abea,0xffe5bd,2.03,1.78,.0038],
 [945,0xf4e8ce,0x69ace0,0xffd9a1,1.91,1.71,.004],
 [1060,0xffba82,0x8074a1,0xff9860,1.46,1.37,.0047],
 [1120,0x674e69,0x172340,0xfdb999,.49,.93,.0045],
 [1180,0x263753,0x09172e,0xb3cfff,.28,.75,.0046],
 [1440,0x263753,0x09172e,0xb3cfff,.28,.75,.0046]
].map(([t,h,z,c,...rest])=>[t,new T.Color(h),new T.Color(z),new T.Color(c),...rest])

export function cycle(scene,sun,sky,dome){
 const top=new T.Color(),uniforms=dome.material.uniforms
 uniforms.horizon={value:scene.fog.color};uniforms.zenith={value:top}
 let previous=-1,light=1
 return function update(minutes,x,y,z){
  if(previous!==Math.floor(minutes*4)){
   previous=Math.floor(minutes*4)
   const i=stops.findIndex(s=>s[0]>minutes)
   const a=stops[i-1],b=stops[i],t=T.MathUtils.smoothstep(minutes,a[0],b[0])
   const mix=k=>T.MathUtils.lerp(a[k],b[k],t)
   scene.fog.color.lerpColors(a[1],b[1],t)
   top.lerpColors(a[2],b[2],t);sun.color.lerpColors(a[3],b[3],t)
   sun.intensity=mix(4);sky.intensity=mix(5);scene.fog.density=mix(6)
   light=T.MathUtils.smoothstep(sun.intensity,.26,1.84)
   sky.color.set(0x93b6ef).lerp(new T.Color(0xe8f8ff),light)
   sky.groundColor.set(0x778aae).lerp(new T.Color(0xffdeb9),light)
   warm.value=1-light
  }
  const phase=(minutes-360)*Math.PI/720
  sun.target.position.set(x,y,z)
  sun.position.set(x+36*Math.cos(phase),y+16+28*Math.max(0,Math.sin(phase)),z-17)
  return light
 }
}

// Adapt in small steps only after a sustained change in frame time. A slow device
// first redraws its shadows every second or third frame, which nobody notices, and
// only then gives up sharpness.
export function quality(renderer,shadows=()=>{}){
 let mode='Otomatis',factor=1,count=0,total=0,pace=1,beat=0
 renderer.shadowMap.autoUpdate=false
 function resize(){
  const ratio=Math.min(devicePixelRatio,1.55,Math.sqrt(2150000/(innerWidth*innerHeight)))
  renderer.setPixelRatio(ratio*factor)
  renderer.setSize(innerWidth,innerHeight,false)
 }
 function set(next){
  mode=next;count=total=0;pace=1
  factor=mode==='Hemat'?.69:1
  shadows(mode!=='Hemat')
  resize()
 }
 function sample(dt){
  if(beat++%pace===0)renderer.shadowMap.needsUpdate=true
  if(mode!=='Otomatis')return
  count++;total+=dt
  if(total<2.5)return
  const fps=count/total
  const next=T.MathUtils.clamp(factor+(fps<32&&pace===3?-.1:fps>54?.05:0),.65,1)
  if(fps<50)pace=Math.min(3,pace+1)
  else if(fps>75)pace=Math.max(1,pace-1)
  if(Math.abs(next-factor)>.01){factor=next;resize()}
  count=total=0
 }
 return {resize,sample,set,get mode(){return mode}}
}
