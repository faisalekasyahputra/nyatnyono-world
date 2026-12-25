import * as T from 'three'
import bank from './tokoh.bin'
import bagian from './tokoh.json'
import {bahanKain,corak,ulangan} from './kain.js'
// People are dressed from parts built by qa/tokoh-blender.py. Parts of one outfit are merged
// into one skinned mesh per level of detail, so a person costs one draw plus the face.
const buf=bank.slice().buffer
export const bahan=bahanKain()
// Joints of villager.js at rest; every garment is modelled around them.
const RUAS=[['Pelvis',0,.87],['Spine',0,.915],['Neck',0,1.435],['Head',0,1.566],
 ['UpperArm',.218,1.295],['Forearm',.218,1.018],['Hand',.218,.753],['Thigh',.105,.85],['Shin',.105,.46],['Foot',.105,.07]]
const PANGKAL=[0,1,2,3,-4,-5,-6,4,5,6,-7,-8,-9,7,8,9].map(i=>{const [,x,y]=RUAS[Math.abs(i)];return [i<0?-x:x,y]})
const LUTUT=.46,KAIN=[[10,.85],[11,LUTUT],[13,.85],[14,LUTUT]]
const {smoothstep:halus,clamp,lerp}=T.MathUtils
export function potong(name,q){
 const p=bagian[name];if(!p)throw Error('Bagian tokoh tidak ada: '+name)
 const l=p.lod[q]??(q===0?p.lod[1]:null);if(!l)return null
 const [n,m,pos,nor,uv,joint,weight,shade,index]=l
 return {n,pos:new Int16Array(buf,pos,n*3),nor:new Int8Array(buf,nor,n*3),uv:new Int16Array(buf,uv,n*2),joint:new Uint8Array(buf,joint,n*4),
  weight:new Uint8Array(buf,weight,n*4),shade:new Uint8Array(buf,shade,n),index:new Uint16Array(buf,index,m)}
}
const KE=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,10,11,13,14]
const sandi=(c,out,i)=>{c=new T.Color(c);out[i]=Math.sqrt(c.r)*255;out[i+1]=Math.sqrt(c.g)*255;out[i+2]=Math.sqrt(c.b)*255}
// A look is {kunci,rok,muka,isi:[[part,colour,pattern,second colour,{skala,naik,besar,tint,pantul}]]}.
function rakit(look,q){
 const isi=look.isi.map(r=>[potong(r[0],q),r]).filter(r=>r[0])
 const n=isi.reduce((s,[p])=>s+p.n,0),m=isi.reduce((s,[p])=>s+p.index.length,0)
 const pos=new Float32Array(n*3),nor=new Int8Array(n*4),joint=new Uint8Array(n*4),weight=new Uint8Array(n*4)
 const warna=new Uint8Array(n*4),motif=new Uint8Array(n*4),kain=new Int16Array(n*4),index=new Uint16Array(m)
 let v=0,k=0
 const kerudung=look.isi.some(r=>r[0]==='kerudung')
 for(const [p,[nama,colour,pola,kedua,opsi={}]] of isi){
  // Under a skirt the shins are cloth: the ankle of a shoe follows its foot instead.
  const sepatu=look.rok&&nama==='sepatu',longgar=kerudung&&/^(gamis|tunik|kebaya)$/.test(nama)
  const a=[0,0,0],b=[0,0,0],layer=corak[pola??'polos'],skala=16*ulangan[layer]*(opsi.skala??1),naik=opsi.naik||0,besar=opsi.besar||1
  sandi(colour,a,0);sandi(kedua??colour,b,0)
  for(let i=0;i<p.n;i++){
   const e=v+i,o=e*4,y=p.pos[i*3+1]/16384,z=p.pos[i*3+2]/16384
   pos[e*3]=p.pos[i*3]/16384*besar;pos[e*3+1]=(besar===1?y:1.58+(y-1.58)*besar)+naik;pos[e*3+2]=z*besar
   // The chest hidden under a veil gives way, so a bowed head never pushes the blouse through it.
   if(longgar)pos[e*3+2]*=1-.3*halus(y,1.19,1.30)*(1-halus(Math.abs(pos[e*3]),.10,.18))
   for(let h=0;h<3;h++){nor[o+h]=p.nor[i*3+h];warna[o+h]=a[h];motif[o+h]=b[h]}
   warna[o+3]=p.shade[i];motif[o+3]=opsi.tint?255:opsi.pantul?100:0
   kain[o]=p.uv[i*2];kain[o+1]=p.uv[i*2+1];kain[o+2]=layer;kain[o+3]=skala
   let paha=false
   for(let h=0;h<4;h++){let t=p.joint[i*4+h];if(sepatu&&(t===11||t===14))t++;joint[o+h]=t;weight[o+h]=p.weight[i*4+h];if(t>9&&t<16&&t!==12&&t!==15&&weight[o+h])paha=true}
   if(!look.rok){for(let h=0;h<4;h++)if(joint[o+h]>15)joint[o+h]=0;continue}
   // Four cloth bones stand in for the thighs and shins. Garments over a skirt move with it.
   if(paha){
    const atas=halus(y,.72,.90),depan=halus(z,-.085,.085)
    joint[o]=0;joint[o+1]=10;joint[o+2]=13;joint[o+3]=0
    weight[o+1]=(1-atas)*depan*255;weight[o+2]=(1-atas)*(1-depan)*255;weight[o+3]=0;weight[o]=255-weight[o+1]-weight[o+2]
   }else for(let h=0;h<4;h++)joint[o+h]=KE[joint[o+h]]
  }
  for(let i=0;i<p.index.length;i++)index[k+i]=p.index[i]+v
  v+=p.n;k+=p.index.length
 }
 const g=new T.BufferGeometry()
 g.setIndex(new T.BufferAttribute(index,1))
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,4,true))
 g.setAttribute('skinIndex',new T.BufferAttribute(joint,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true))
 g.setAttribute('warna',new T.BufferAttribute(warna,4,true));g.setAttribute('motif',new T.BufferAttribute(motif,4,true));g.setAttribute('corak',new T.BufferAttribute(kain,4))
 g.name=look.kunci+' '+q
 return g
}
const lemari=new Map()
export function geometri(look,q){
 let row=lemari.get(look.kunci);if(!row)lemari.set(look.kunci,row=[])
 return row[q]??=rakit(look,q)
}
// Sending bones to the graphics card is most of what a person costs there. They are kept
// relative to the body, so a driver sitting still sends nothing while the car moves, and
// they are sent again only once a change would show, about half a pixel. Whoever hides the
// pelvis freezes the pose, and nothing below it is computed any more.
const satu=new T.Matrix4(),kembali=new T.Matrix4(),TAMPAK=[1e-4,1e-3,5e-3,.012]
class Rangka extends T.Skeleton{
 baru=new Float32Array(this.boneMatrices.length);tampak=TAMPAK[0];kirim=-1
 update(){
  const {baru,boneMatrices:lama,tampak}=this,kini=performance.now();let berubah=false
  if(this.kirim>=0&&(!this.bones[0].visible||tampak===TAMPAK[3]&&kini-this.kirim<30))return
  if(!this.bones[0].visible)this.bones[0].updateWorldMatrix(true,true)
  kembali.copy(this.badan.matrixWorld).invert()
  for(let i=0;i<this.bones.length;i++)satu.multiplyMatrices(kembali,this.bones[i].matrixWorld).multiply(this.boneInverses[i]).toArray(baru,i*16)
  for(let k=0;k<baru.length&&!berubah;k++)berubah=Math.abs(baru[k]-lama[k])>tampak
  if(!berubah)return
  lama.set(baru);this.kirim=kini
  if(this.boneTexture)this.boneTexture.needsUpdate=true
 }
}
const pusat=new T.Vector3(),mata=new T.Vector3(),BOLA=new T.Sphere(new T.Vector3(0,.88,0),1.25)
const lebarLayar=new T.Vector2()
// rig: {hips,torso,neck,head,arms,forearms,hands,legs}. `dekat` is 0 for the player, 1 for everyone else.
export function badan(root,rig,look,{material=bahan,dekat=1}={}){
 const {hips,torso,neck,head,arms,forearms,hands,legs}=rig
 const tulang=[hips,torso,neck,head,...[0,1].flatMap(i=>[arms[i],forearms[i],hands[i]])],kaki=legs.flat()
 const kain=KAIN.map(()=>new T.Bone())
 kain.forEach((b,i)=>{b.name=['KainDepan','KainDepan2','KainBelakang','KainBelakang2'][i]})
 // A cloth bone hangs from the pelvis; the lower one hangs from the upper.
 kain[0].add(kain[1]);kain[2].add(kain[3])
 const paha=legs[0][0],betis=legs[0][1],telapak=legs[0][2]
 const L1=-betis.position.y,L2=-telapak.position.y,H=paha.position.y
 kain[0].position.set(0,H,0);kain[2].position.set(0,H,0);kain[1].position.set(0,-L1,0);kain[3].position.set(0,-L1,0)
 // The player's skeleton has longer legs and a shorter back than the garments were cut for.
 // Each inverse carries the cloth from the villager's build to the one it is put on.
 const y0=hips.position.y,yt=y0+torso.position.y,yn=yt+neck.position.y,yb=(arms[0].parent===torso?yt:y0)+arms[0].position.y
 const geser=(x,y)=>new T.Matrix4().makeTranslation(x,y,0),ulur=(k,x,y)=>new T.Matrix4().makeScale(1,k,1).multiply(geser(-x,-y))
 const badanK=(yb-y0-H)/.445,ruas=[,,,,.277,.265,,.277,.265,,.39,.39,,.39,.39]
 const nyata=[,,,,forearms[0],hands[0],,forearms[1],hands[1],,legs[0][1],legs[0][2],,legs[1][1],legs[1][2]]
 const balik=PANGKAL.map(([x,y],i)=>i<3?geser(0,y0+H-[y0,yt,yn][i]).multiply(ulur(badanK,0,.85)):ulur(ruas[i]?-nyata[i].position.y/ruas[i]:1,x,y))
 const rangka=new Rangka([...tulang,...kaki],balik)
 const rokBalik=balik.slice()
 for(const [i,y] of KAIN)rokBalik[i]=new T.Matrix4().makeScale(1,y===LUTUT?L2/.39:L1/.39,1).multiply(new T.Matrix4().makeTranslation(0,-y,0))
 const rangkaRok=new Rangka([...tulang,kain[0],kain[1],legs[0][2],kain[2],kain[3],legs[1][2]],rokBalik)
 const mesh=new T.SkinnedMesh(geometri(look,dekat),material)
 mesh.name='Busana';mesh.castShadow=mesh.receiveShadow=true
 mesh.boundingSphere=BOLA;root.add(mesh)
 mesh.bindMode=T.DetachedBindMode;rangka.badan=rangkaRok.badan=mesh
 const satuan=new T.Matrix4()
 let busana,tingkat=dekat
 function ganti(baru){
  busana=baru;mesh.geometry=geometri(baru,tingkat);mesh.bind(baru.rok?rangkaRok:rangka,satuan)
  if(baru.rok)hips.add(kain[0],kain[2]);else hips.remove(kain[0],kain[2])
 }
 ganti(look)
 // Detail follows apparent size, with some slack so nobody flickers between two levels.
 mesh.onBeforeRender=(renderer,scene,camera)=>{
  if(!camera.isPerspectiveCamera||renderer.getRenderTarget())return
  const d=pusat.setFromMatrixPosition(mesh.matrixWorld).distanceTo(mata.setFromMatrixPosition(camera.matrixWorld))*Math.tan(camera.fov*Math.PI/360)/.5317
  const q=d<(tingkat>1?9.4:10.4)?dekat:d<(tingkat>2?23.8:25.8)?2:3
  if(q===tingkat)return
  tingkat=q;mesh.geometry=geometri(busana,q);rangka.tampak=rangkaRok.tampak=TAMPAK[q]
  if(api.muka){api.muka.visible=q<3;api.muka.jarak(q)}
  // The soft patch under the feet is a draw of its own, two pixels high from here on.
  for(const m of root.children)if(m.geometry?.type==='PlaneGeometry')m.visible=q<3
 }
 const TUMIT=new T.Vector3(),lutut=new T.Vector3(),mataKaki=new T.Vector3(),q=new T.Quaternion()
 // The skirt is pushed by whichever leg is furthest forward or back and otherwise hangs.
 function rok(){
  if(!busana.rok)return
  let maju=-9,mundur=9,depan=-9,belakang=9
  for(const [a,b,c] of legs){
   lutut.copy(b.position).applyQuaternion(a.quaternion)
   mataKaki.copy(c.position).applyQuaternion(q.copy(a.quaternion).multiply(b.quaternion)).add(lutut)
   const s=Math.atan2(lutut.z,-lutut.y);maju=Math.max(maju,s);mundur=Math.min(mundur,s)
   depan=Math.max(depan,mataKaki.z)
   // The heel cord tips back when the toes push off.
   belakang=Math.min(belakang,mataKaki.z,mataKaki.add(TUMIT.set(0,.12,-.05).applyQuaternion(q.multiply(c.quaternion))).z+.045)
  }
  const longgar=.13
  const a=Math.max(0,maju-longgar),b=mundur<0?Math.min(0,mundur+longgar):(mundur+longgar)*halus(mundur,.5,1.1)
  kain[0].rotation.x=-a;kain[2].rotation.x=-b
  // Below the knee it falls straight down unless a shin is in the way.
  const jatuh=hips.rotation.x
  const c=Math.asin(clamp((depan-.07-L1*Math.sin(a))/L2,-1,1)),d=Math.asin(clamp((belakang+.06-L1*Math.sin(b))/L2,-1,1))
  kain[1].rotation.x=a-Math.max(c,jatuh);kain[3].rotation.x=b-Math.min(d,jatuh)
 }
 const api={mesh,ganti,rok,muka:null,get look(){return busana},get tingkat(){return tingkat}}
 return api
}
