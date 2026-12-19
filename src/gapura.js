import {T,mesh,group,box,texture} from './kit.js'
import geometry from './materials/gapura.bin'
import batik from './materials/batik-gapura.jpg'

// Quantized Blender positions in Three.js axes. The road stays on the OSM grade.
export function userGate(parent){
 const g=group(parent,0,.12,0)
 g.scale.setScalar(.94)
 const stone=texture(512,512,c=>{
 c.fillStyle='#555653';c.fillRect(0,0,512,512)
 for(let i=0;i<16;i++)for(let j=-1;j<8;j++){
 const x=j*64+(i%2)*32,y=i*32,k=132+Math.round(56*Math.sin(31*i+42*j+16))
 c.fillStyle='rgb('+k+','+k+','+(k+2)+')';c.fillRect(x+1,y+1,62,30)
 c.fillStyle='#fff3';c.fillRect(x+1,y+1,62,2)
 c.fillStyle='#0002';c.fillRect(x+1,y+29,62,2)
 }
 })
 const textile=new T.TextureLoader().load(batik)
 textile.colorSpace=T.SRGBColorSpace; textile.wrapS=textile.wrapT=T.RepeatWrapping
 const palette={
 0:{color:0xfff9ee,emissive:0x82807c},1:{map:stone},2:{color:0x64615d},
 3:{color:0xa43322},7:{color:0xffdc37,emissive:0x75600e},8:{color:0x392524},9:{map:textile}
 }
 const view=new DataView(geometry.buffer,geometry.byteOffset,geometry.byteLength)
 let offset=0
 const read=()=>{const n=view.getUint16(offset,true);offset+=2;return n}
 while(offset<geometry.length){
 const id=read(),count=read(),length=read()+65536*read()
 const pos=new Float32Array(count*3),indices=new Uint16Array(length)
 for(let i=0;i<pos.length;i++){pos[i]=view.getInt16(offset,true)/2000;offset+=2}
 for(let i=0;i<length;i++)indices[i]=read()
 const source=new T.BufferGeometry()
 source.setAttribute('position',new T.BufferAttribute(pos,3))
 source.setIndex(new T.BufferAttribute(indices,1))
 const geo=source.toNonIndexed()
 geo.computeVertexNormals()
 if(id===1||id===9){
 const {position:p,normal:n}=geo.attributes,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){
 const u=Math.abs(n.getX(i))>.6?p.getZ(i):p.getX(i)
 uv[2*i]=u/(id===1?4:1.75)
 uv[2*i+1]=(Math.abs(n.getY(i))>.6?p.getZ(i):p.getY(i))/(id===1?4:1.75)
 }
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
 const material=new T.MeshLambertMaterial({...palette[id],side:T.DoubleSide})
 mesh(g,geo,material)
 }
 // Bases extend to the ground on both sides of the bridge and act as colliders.
 for(const side of [-1,1])box(g,0x69675f,7.04*side,-.66,0,2.91,1.37,5.06)
}
