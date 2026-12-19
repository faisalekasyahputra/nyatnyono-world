import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Dimensions are in metres. The model faces +Z, its tyres touch Y=0.
export function convert(source){
 const van=new T.Group()
 van.name='Mitsubishi L300 Starwagon 2004 - Omprengan Nyatnyono'
 van.userData={
   author:'kekis69 (https://sketchfab.com/kekis69)',
   source:'https://sketchfab.com/3d-models/mitsubishi-l300-1993-lowpoly-238d45dfd1db4fb6bf5af6e53106875b',
   title:'Mitsubishi l300 1993 Lowpoly',
   license:'CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/)',
   changes:'Nyatnyono World adaptation. Restyled roof, front, interior, lights, trim and local shuttle livery. The 2004 model year is an artistic approximation.'
 }
 const mat=(name,color,metalness=.02,roughness=.68,extra={})=>new T.MeshStandardMaterial({name,color,metalness,roughness,side:T.DoubleSide,...extra})
 const paint=mat('Putih mutiara',0xfff9ef,.08,.43)
 const black=mat('Karet',0x222326)
 const bumper=mat('Bumper',0x2a3034)
 const dark=mat('Kisi',0x101517)
 const silver=mat('Lis krom',0xb3b9b7,.32,.38)
 const wheel=mat('Baja',0x46464b,.26)
 const tinted=mat('Kaca',0x294150,.08,.28,{transparent:true,opacity:.58,depthWrite:false,side:T.FrontSide})
 const upholstery=mat('Jok',0x64584a)
 const green=mat('Hijau',0x006741)
 const amber=mat('Sein',0xff8b18,0,.32,{emissive:0x6f2704})
 const tail=mat('Lampu rem',0xbf171e,.02,.38,{emissive:0x420606})
 const diamond=mat('Lambang',0xe52320,0,.45,{emissive:0x430100})
 const lamp=mat('Lampu',0xebe9d7,0,.3,{emissive:0x534f40})
 const rim=mat('Tutup roda',0x83898c,.21,.45)
 const all=new Map()
 function put(geometry,material){
   const g=geometry.clone()
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
   for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal'&&!(material.map&&key==='uv'))g.deleteAttribute(key)
   if(!all.has(material))all.set(material,[])
   all.get(material).push(g)
 }
 function box(material,x,y,z,w,h,d,pitch=0,bearing=0){
   put(new T.BoxGeometry(w,h,d).rotateX(pitch).rotateY(bearing).translate(x,y,z),material)
 }
 function axle(material,x,y,z,r,length,segments=12){
   put(new T.CylinderGeometry(r,r,length,segments).rotateZ(Math.PI/2).translate(x,y,z),material)
 }
 function sign(name,w,h,draw){
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   const c=canvas.getContext('2d')
   c.textAlign='center';c.textBaseline='middle'
   draw(c,w,h)
   const map=new T.CanvasTexture(canvas)
   map.name=name;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return mat(name,0xffffff,0,.75,{map,alphaTest:.5})
 }
 function decal(material,x,y,z,w,h,turn=0,pitch=0){
   put(new T.PlaneGeometry(w,h).rotateX(pitch).rotateY(turn).translate(x,y,z),material)
 }
 const skins={material:black,BLACK:bumper,'Material.005':tail,'Material.006':lamp,
   MIRROR:silver,ORANGE:amber,BODY:paint,INTER:upholstery,GLASS:tinted,RIMS:wheel,
   lIGHT:lamp,LOGO:diamond,material_0:silver}
 source.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
   const p=g.attributes.position
   // Raise the roofline, reduce the rake and widen the pillars as a unit.
   for(let i=0;i<p.count;i++){
     let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     const upper=Math.max(0,(y-1.22)/.642)
     x*=1+.155*upper
     z+=upper*(.23*Math.min(1,Math.max(0,z))-.069*Math.min(1,Math.max(0,-z)))
     y+=upper*.114
     if(o.name==='Object_61'){
       x*=1.58;y=.974+(y-1.005)*1.58;z+=.088
     }
     if(o.name==='Object_65')z+=.014
     p.setXYZ(i,x,y,z)
   }
   if(o.matrixWorld.determinant()<0){
     const ix=g.index.array
     for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]]
   }
   g.computeVertexNormals()
   put(g,o.name==='Object_65'?dark:skins[o.material.name])
 })
 const board=sign('Tujuan',512,72,(c,w,h)=>{
   c.fillStyle='#083c29';c.fillRect(0,0,w,h)
   c.fillStyle='#ffdb39';c.fillRect(0,0,78,h)
   c.fillStyle='#153529';c.font='bold 47px Arial';c.fillText('01',39,h*.52)
   c.fillStyle='#fff8d8';c.font='bold 55px Arial';c.fillText('NYATNYONO',292,h*.52,405)
 })
 const plate=sign('Pelat simulasi',256,80,(c,w,h)=>{
   c.fillStyle='#151719';c.fillRect(0,0,w,h)
   c.fillStyle=c.strokeStyle='#f7f7ed';c.lineWidth=2;c.strokeRect(3,3,w-6,h-6)
   c.font='bold 51px Arial';c.fillText('H 300 NY',128,43,239)
 })
 const mark=sign('Starwagon',256,48,(c,w,h)=>{
   c.fillStyle='#27332f';c.font='italic bold 37px Arial';c.fillText('STARWAGON',w/2,h/2,248)
 })
 const stripe=sign('Lereng Ungaran',1024,128,(c,w,h)=>{
   const path=(color,coords)=>{
     c.beginPath();coords.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
     c.fillStyle=color;c.fill()
   }
   path('#07523e',[[0,87],[203,87],[338,18],[369,18],[257,88],[1024,88],[1024,111],[0,111]])
   path('#02a45f',[[260,83],[351,30],[352,49],[319,69],[1024,69],[1024,83]])
   path('#ffc629',[[147,82],[330,9],[374,9],[349,5],[249,40]])
   path('#f5bb1c',[[330,64],[359,52],[1024,54],[1024,64]])
   c.fillStyle='#08352c';c.fillRect(0,117,w,6)
 })
 const service=sign('Angkutan peziarah',512,96,(c,w,h)=>{
   c.fillStyle='#07523e';c.font='italic bold 62px Arial';c.fillText('NYATNYONO',w/2,34,w-12)
   c.fillStyle='#242928';c.font='bold 31px Arial';c.fillText('A N G K U T A N   W I S A T A',w/2,79,w-12)
 })
 // Rectangular front light cluster, black grille and thin stainless strips.
 box(dark,0,.947,2.067,.945,.172,.075,.22)
 for(let i=0;i<4;i++)box(i===3?silver:wheel,0,.881+.045*i,2.126-.010*i,.91,.014,.012,.22)
 box(black,0,.964,2.121,.159,.13,.018,.22)
 box(dark,0,.641,2.159,1.02,.122,.045)
 for(const y of [.615,.654])box(bumper,0,y,2.184,1.01,.011,.01)
 for(const s of [-1,1]){
   box(black,s*.61,.934,2.03,.286,.16,.063,.19,s*.13)
   box(silver,s*.60,.934,2.068,.236,.138,.023,.19,s*.13)
   box(lamp,s*.60,.934,2.081,.211,.112,.016,.19,s*.13)
   for(let k=-4;k<=4;k++)box(silver,s*(.6+k*.022),.931,2.09-k*.0029,.0025,.102,.004,.19,s*.13)
   box(amber,s*.764,.93,2.034,.093,.127,.028,.2,s*.52)
   box(silver,s*.521,.788,2.168,.448,.013,.018,0,s*.053)
   box(amber,s*.687,.564,2.134,.131,.046,.027,0,s*.19)
   box(tail,s*.702,.681,-2.127,.101,.044,.014)
   box(black,s*.829,.409,-.119,.101,.068,1.374)
   box(silver,s*.873,.427,-.119,.021,.031,1.318)
   for(const z of [-1.259,1.009]){
     axle(black,s*.781,.35,z,.151,.021,24)
     put(new T.TorusGeometry(.167,.009,6,24).rotateY(Math.PI/2).translate(s*.793,.35,z),rim)
     axle(wheel,s*.795,.35,z,.113,.023)
     axle(silver,s*.81,.35,z,.049,.028)
     for(let k=0;k<6;k++){
       const a=k*Math.PI/3
       axle(rim,s*.81,.35+.078*Math.cos(a),z+.078*Math.sin(a),.011,.018,6)
     }
   }
   const turn=s*Math.PI/2
   const stripes=new T.PlaneGeometry(3.688,.394)
   if(s<0)for(let i=0;i<4;i++)stripes.attributes.uv.setX(i,1-stripes.attributes.uv.getX(i))
   put(stripes.rotateY(turn).translate(s*.833,.944,-.119),stripe)
   decal(service,s*.835,1.06,-.236,.82,.145,turn)
   for(const z of [.468,-.697])box(black,s*.834,.854,z,.004,.63,.007)
   for(const z of [-1.258,.151]){
     const bar=new T.BoxGeometry(.021,.645,.023).rotateZ(s*.085).translate(s*.782,1.544,z)
     put(bar,black)
   }
   // Roof gutters, steel stretchers and passenger restraints.
   box(silver,s*.707,1.917,-.283,.037,.035,3.354)
   for(const z of [-1.56,-.82,-.08,.78])box(upholstery,s*.394,1.426,z,.3,.173,.103,.09)
 }
 box(dark,0,1.8,1.63,1.021,.16,.024,-.55)
 decal(board,0,1.8,1.648,1.015,.143,0,-.55)
 decal(board,0,1.825,-2.035,1.04,.146,Math.PI,-.1)
 decal(plate,0,.635,2.19,.395,.122)
 decal(plate,0,.987,-2.094,.395,.122,Math.PI)
 decal(mark,-.421,1.032,-2.096,.373,.071,Math.PI)
 box(black,0,1.123,-2.095,.315,.032,.022)
 box(green,0,.892,-2.093,1.302,.04,.012)
 box(tail,0,1.927,-2.023,.332,.048,.023)
 for(const [material,parts] of all){
   const geometry=mergeGeometries(parts)
   const m=new T.Mesh(geometry,material);m.name=material.name
   m.castShadow=m.receiveShadow=true
   van.add(m)
 }
 return van
}
