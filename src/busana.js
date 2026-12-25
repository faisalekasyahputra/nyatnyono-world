import {kulit,rupa} from './psx.js'
// Who wears what. A look is a list of parts from tokoh.json: [part, colour, cloth, second colour, options].
// Trade, place, age and sex come from the resident's record, so a farmer looks like a farmer.
const putri=new Set('Sari Nuri Ratih Sekar Rini Dewi Rani Tia Intan Ayu Laras Rina Bu'.split(' '))
export const perempuan=life=>putri.has(life?.data?.name?.split(' ')[0])
const sidik=id=>{let n=2166136261;for(const c of String(id))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n}
const PRIA=rupa.map((r,i)=>r.p?-1:i).filter(i=>i>=0),WANITA=rupa.map((r,i)=>r.p?i:-1).filter(i=>i>=0)
const umur=(list,...u)=>list.filter(i=>u.includes(rupa[i].u))
const HITAM=0x1b1a1f,PUTIH=0xf1ece0,CELANA=[0x2b3140,0x3b3a3c,0x4a4238,0x5a5344],ALAS=[0x3a241b,0x2a2426,0x5b3a26]
const RAMBUT=u=>u===2?0x8b8580:0x1f1816
// Palettes: natural dyes, indigo and sogan, the clothes one sees around the mosque and the terminal.
const KOKO=[0xf2ead8,0xe6e4dd,0x7f9f8b,0x6f8798,0xb9a27c,0x4b5f55]
const SARUNG=[[0x2f4a5c,0xc9b58c],[0x5e2530,0xd9c7a3],[0x23382f,0xb7bd9a],[0x2a2a38,0xa9a7b8],[0x6a4a2c,0xe2d0a6],[0x36304e,0xc4a978]]
const BATIK=[['kawung',0x4a2c1c,0xd8b57e],['parang',0x2c2430,0xcfb48a],['bunga',0x1f3350,0xd9c49a],['kawung',0x22423f,0xd6c795],['bunga',0x6b2a2c,0xe3c58f],['parang',0x5a3a22,0xead8ae]]
const GAMIS=[0x7a3f4e,0x37566b,0x5f6b4a,0x8a6f8f,0xa86f4f,0x2f5f5b,0x9a8468,0x4b4458]
const JILBAB=[0xe9dcc8,0xc9b2a6,0x8fa39a,0x2e3a46,0xb98d72,0xd9c9a5,0x6d5a72,0xf0ebe2]
const KAOS=[0x5c7285,0x8a5a3c,0x6f7a52,0xa3896a,0x4f5b63,0x93564c]
const JAKET=[0x3b676b,0x1d5464,0x6a4a3a,0x55624a,0x7c6a4e,0x7a3b35,0x40506a]
const kepala=(s,tutup,u)=>[['kepala_jauh',s,'kulit'],['leher',s,'kulit'],...tutup]
const tanganKaki=(s,alas)=>[['tangan',s,'kulit'],['kaki_kulit',s,'kulit'],['pergelangan',s,'kulit'],['kaki_sandal',alas]]
const bersandal=(s,alas)=>tanganKaki(s,alas).filter(r=>r[0]!=='pergelangan')
const bersepatu=(s,c,sol=0x1d1a1a)=>[['tangan',s,'kulit'],['sepatu',c],['sol',sol]]
const peci=(c=0x17161b,r=0x1f1816)=>[['rambut_topi',r,'rambut'],['peci',c,c===0x17161b?'beludru':'bordir',0xffffff]]
const cepak=r=>[['rambut_pendek',r,'rambut']]
const kemeja=(c,pola,dua,lengan='lengan_pendek',o)=>[['kemeja',c,pola,dua,o],[lengan,c,pola,dua,o],...(lengan==='lengan_panjang'?[['lengan_panjang_manset',c,pola,dua,o]]:[])]
const kerah=(c,pola,dua,o)=>[['kerah_kemeja',c,pola,dua,o],['plaket_kemeja',c,pola,dua,o],['plaket_kemeja_kancing',0xe9e2d2]]
const kerudung=(s,c,pola,dua)=>[['kepala_jauh',s,'kulit'],['kerudung',c,pola,dua]]
const gamis=(c,pola,dua,b=c)=>[['gamis',c,pola,dua],['lengan_gamis',c,pola,dua],['lengan_gamis_manset',b]]
const tunik=(c,pola,dua,bawah,pb,db)=>[['tunik',c,pola,dua],['lengan_gamis',c,pola,dua],['lengan_gamis_manset',c],['rok',bawah,pb,db]]
const lengan=s=>['lengan_bawah',s,'kulit']
const ABU=0x8d9297,ABU2=0x474b51,EMAS=0xd8a83a,KUNING=0xc6d838
const linmas=[['saku_tutup',0x7b8086,'kepar'],['emblem',EMAS],['sabuk',HITAM,'beludru'],['gesper',0xc9a24a],['peluit_tali',PUTIH],['peluit',0xd9d9d6],['selempang',KUNING,'kulit',undefined,{pantul:1}]]
const A=(list,n)=>list[n%list.length]
// Each outfit: (skin, seed bits a/b/c, hair, main colour) => {rok, isi}.
export const pakaian={
 santri:(s,a,b,c,r,w)=>{const k=w??A(KOKO,a),q=A(SARUNG,b);return {rok:1,isi:[...kepala(s,peci(c%3?0x17161b:0xe9e4d6,r)),['koko',k],['lengan_koko',k],['lengan_koko_manset',k,'bordir',0xfff8e6],['kerah_koko',k,'bordir',0xfff8e6],['plaket_koko',k,'bordir',0xfff8e6],['plaket_koko_kancing',0xe9e2d2],['sarung',q[0],c%4?'sarung':'lurik',q[1]],...tanganKaki(s,A(ALAS,c))]}},
 kokoCelana:(s,a,b,c,r,w)=>{const k=w??A(KOKO,a);return {isi:[...kepala(s,peci(b%2?0x17161b:0xe9e4d6,r)),['koko',k],['lengan_koko',k],['lengan_koko_manset',k,'bordir',0xc9a866],['kerah_koko',k,'bordir',0xc9a866],['plaket_koko',k,'bordir',0xc9a866],['celana',A(CELANA,c),'kepar'],...bersepatu(s,A(ALAS,b))]}},
 batik:(s,a,b,c,r)=>{const [p,x,y]=A(BATIK,a);return {isi:[...kepala(s,b%3===0?peci(undefined,r):cepak(r)),...kemeja(x,p,y,b%2?'lengan_panjang':'lengan_pendek'),...kerah(x,p,y),['saku',x,p,y],...(b%2?[]:[lengan(s)]),['celana',A(CELANA,c),'kepar'],...bersepatu(s,0x241c1a)]}},
 petani:(s,a,b,c,r)=>{const l=[[0x3a4048,0xb9b09a],[0x4c3a2c,0xc7b48c],[0x2f4550,0xa9b7b2]][a%3];return {isi:[...kepala(s,[['rambut_topi',r,'rambut'],['caping',0xc7a263,'anyam',0xe0c48a]]),...(b%2?kemeja(l[0],'lurik',l[1]):kemeja(A(KAOS,c))),lengan(s),['celana_gulung',A(CELANA,b+1),'kepar'],['betis',s,'kulit'],...bersandal(s,A(ALAS,c))]}},
 kebun:(s,a,b,c,r)=>{const k=A(KAOS,a);return {isi:[...kepala(s,b%2?[['rambut_topi',r,'rambut'],['topi',A(CELANA,b),'kepar']]:cepak(r)),...kemeja(k),lengan(s),['celana',A(CELANA,c),'kepar'],...tanganKaki(s,A(ALAS,b))]}},
 sopir:(s,a,b,c,r,w)=>{const k=w??A(JAKET,a);return {isi:[...kepala(s,b%4>1?[['rambut_topi',r,'rambut'],['topi',[0x24303f,0x5a2a26,0x3a3f35][a%3],'kepar']]:b%4?peci(undefined,r):cepak(r)),...kemeja(k),...kerah(k),['saku',k],lengan(s),['celana',A(CELANA,c),'kepar'],...bersepatu(s,0x241c1a)]}},
 petugas:(s,a,b,c,r)=>({isi:[...kepala(s,peci(undefined,r)),...kemeja(0xa8987a,'kepar'),...kerah(0xa8987a,'kepar'),['saku',0x9c8c6e,'kepar'],['lencana',0xe6dcc0],lengan(s),['celana',0x8a7857,'kepar'],...bersepatu(s,0x1d1a1a)]}),
 pelajar:(s,a,b,c,r)=>({isi:[...kepala(s,b%2?peci(undefined,r):cepak(r)),...kemeja(PUTIH),...kerah(PUTIH),['dasi',a%2?0x26365a:0x6b6f78],['saku',PUTIH],lengan(s),['celana',a%2?0x26365a:0x6b6f78,'kepar'],...bersepatu(s,HITAM,0xe8e4da),['ransel',A(KAOS,c),'kepar'],['ransel_saku',A(KAOS,c),'kepar'],['ransel_tali',0x2a2a2e]]}),
 peziarah:(s,a,b,c,r)=>{const q=A(SARUNG,b);return {rok:1,isi:[...kepala(s,peci(0xefeadd,r)),['koko',0xf2ecdf],['lengan_koko',0xf2ecdf],['kerah_koko',0xf2ecdf,'bordir',0xd8c89c],['sorban',a%2?0xefe9da:0x2f6450,'bunga',a%2?0x2f6450:0xe9e0c2],['sarung',q[0],'sarung',q[1]],...tanganKaki(s,A(ALAS,c))]}},
 // Village guard on duty at a jam. Grey since 2023; the badge is a plain shape, not the real one.
 linmas:(s,a,b,c,r)=>({isi:[...kepala(s,[['rambut_topi',r,'rambut'],['topi',ABU2,'kepar'],['emblem_topi',EMAS]]),...kemeja(ABU,'kepar'),...kerah(ABU,'kepar'),...linmas,lengan(s),['celana',ABU2,'kepar'],...bersepatu(s,0x17161a)]}),
 linmasPutri:(s,a,b,c)=>({isi:[...kerudung(s,ABU2),['topi',ABU2,'kepar',undefined,{besar:1.09}],['emblem_topi',EMAS,'polos',undefined,{besar:1.09}],...kemeja(ABU,'kepar',undefined,'lengan_panjang'),...linmas.filter(r=>r[0]!=='saku_tutup').map(r=>r[0]==='selempang'?['selempang_kerudung',...r.slice(1)]:r),['celana',ABU2,'kepar'],...bersepatu(s,0x17161a)]}),
 sesepuh:(s,a,b,c)=>{const l=[[0x3b2a20,0xb99a6a],[0x26303c,0xaeb1a6]][a%2],[p,x,y]=A(BATIK,b);return {rok:1,isi:[...kepala(s,[['rambut_topi',0x9a948e,'rambut'],['blangkon',0x3a2418,'parang',0xcaa772]]),['koko',l[0],'lurik',l[1]],['lengan_koko',l[0],'lurik',l[1]],['kerah_koko',l[0]],['plaket_koko',l[0]],['plaket_koko_kancing',0xc9a866],['sarung',x,p,y],...tanganKaki(s,A(ALAS,c))]}},
 gamis:(s,a,b,c,r,w)=>{const k=w??A(GAMIS,a),pola=b%3===0?'bunga':'polos';return {rok:1,isi:[...kerudung(s,A(JILBAB,c)),...gamis(k,pola,A(JILBAB,b+2)),...bersepatu(s,A(ALAS,a))]}},
 tunik:(s,a,b,c)=>{const [p,x,y]=A(BATIK,a);return {rok:1,isi:[...kerudung(s,A(JILBAB,c)),...tunik(x,p,y,A(GAMIS,b+4)),...bersepatu(s,A(ALAS,b))]}},
 pedagang:(s,a,b,c)=>{const k=A(GAMIS,a);return {rok:1,isi:[...kerudung(s,A(JILBAB,c)),...gamis(k,b%2?'bunga':'polos',A(JILBAB,b)),['celemek',[0xd9c7a0,0x7a2f2b,0x2f5148,0x3b4f6b][b%4],b%2?'kepar':'sarung',0xf0e6cf],...bersepatu(s,A(ALAS,b))]}},
 pedagangPria:(s,a,b,c,r)=>{const k=A(KAOS,a);return {isi:[...kepala(s,b%2?peci(undefined,r):cepak(r)),...kemeja(k,b%3?'polos':'lurik',0xd9cbb0),...kerah(k),lengan(s),['celemek',[0x2f4a5c,0x7a2f2b,0xc9b58c][c%3],'kepar'],['celana',A(CELANA,b),'kepar'],...tanganKaki(s,A(ALAS,c))]}},
 petaniPutri:(s,a,b,c)=>{const l=[[0x4c3a2c,0xc7b48c],[0x2f4550,0xa9b7b2]][a%2];return {rok:1,isi:[...kerudung(s,A(JILBAB,c+2)),['caping',0xc7a263,'anyam',0xe0c48a,{naik:.052}],...tunik(l[0],'lurik',l[1],...A(BATIK,b).slice(1,2),A(BATIK,b)[0],A(BATIK,b)[2]),...tanganKaki(s,A(ALAS,c))]}},
 petugasPutri:(s,a,b,c)=>({rok:1,isi:[...kerudung(s,0x3d3428),...tunik(0xa8987a,'kepar',undefined,0x8a7857,'kepar'),...bersepatu(s,0x1d1a1a)]}),
 pelajarPutri:(s,a,b,c)=>{const k=a%2?0x26365a:0x6b6f78;return {rok:1,isi:[...kerudung(s,0xf3efe6),...tunik(PUTIH,'polos',undefined,k,'kepar'),...bersepatu(s,HITAM,0xe8e4da),['ransel',A(GAMIS,c),'kepar'],['ransel_saku',A(GAMIS,c),'kepar']]}},
 peziarahPutri:(s,a,b,c)=>{const k=[0xf0ebe0,0x2c2a30,0x3f5f55][a%3];return {rok:1,isi:[...kerudung(s,k,b%2?'bordir':'polos',a%3?0xc9b58c:0xffffff),...gamis(k),...bersepatu(s,A(ALAS,b))]}},
 sesepuhPutri:(s,a,b,c)=>{const [p,x,y]=A(BATIK,b),k=[0x6d4a5c,0x4f6a5c,0x8c6a4a,0x44546b,0x9a6b62,0x5b4a3a][a%6];return {rok:1,isi:[...kepala(s,[['sanggul',0x9a948e,'rambut']]),['kebaya',k,'bunga',0xe6d3b8],['lengan_gamis',k,'bunga',0xe6d3b8],['plaket_wanita',0xe6d3b8],['rok',x,p,y],...tanganKaki(s,A(ALAS,c))]}}
}
// People built by person(): the player, the clerk, and everyone who drives.
const tint={tint:true}
Object.assign(pakaian,{
 pemain:(s,a,b,c,r)=>({isi:[...kepala(s,peci(undefined,r)),...kemeja(0x187968,'kepar',undefined,'lengan_pendek',tint),...kerah(0x187968,'kepar',undefined,tint),['saku',0x187968,'kepar',undefined,tint],lengan(s),['celana',0x2b3445,'kepar'],...bersepatu(s,0x8a4a2c,0xefe6d2),...(a?[]:[['ransel',0xb5652f,'kepar'],['ransel_saku',0xd18442,'kepar'],['ransel_tali',0x4c3224]])]}),
 tidur:(s,a,b,c,r)=>({isi:[...kepala(s,cepak(r)),...kemeja(0x187968,'polos',undefined,'lengan_pendek',tint),lengan(s),['celana',0x4a5568,'lurik',0x8b97a8],...tanganKaki(s,0).filter(q=>q[0]!=='kaki_sandal')]}),
 pengendara:(s,a,b,c,r,w)=>({isi:[...kepala(s,b%3?[['rambut_topi',r,'rambut'],['topi',[0x24303f,0x5a2a26,0x3a3f35][b%3],'kepar']]:cepak(r)),...kemeja(w??0,'polos',undefined,'lengan_pendek',w==null?tint:undefined),...kerah(w??0,'polos',undefined,w==null?tint:undefined),['saku',w??0,'polos',undefined,w==null?tint:undefined],lengan(s),['celana',A(CELANA,c),'kepar'],...bersepatu(s,0x241c1a)]}),
 pengendaraPutri:(s,a,b,c,r,w=0x3b676b)=>({isi:[...kerudung(s,A(JILBAB,c)),['kebaya',w],['lengan_gamis',w],['lengan_gamis_manset',w],['celana',A(CELANA,b),'kepar'],...bersepatu(s,0x241c1a)]})
})
const ANGGOTA=/^(tangan|genggam|lengan|celana|sepatu|sol|betis|kaki|pergelangan|rok|gamis|sarung)/,TUTUP=/^(peci|topi|caping|blangkon|rambut|sanggul)/
// ragam: h helmet, g closed fists, p first person (limbs only), d on a seat indoors, wide hat off, w whistle in the mouth.
export function orang(jenis,life,ragam=''){
 const n=life?.data?sidik(life.id):7,p=perempuan(life)
 const dasar=jenis==='petugas'?susun(p||!life?.data?'petugasPutri':'petugas',p||!life?.data?9:1,0,0,0):
  jenis==='pengendara'?susun(p?'pengendaraPutri':'pengendara',A(umur(p?WANITA:PRIA,0,1),n>>>5),0,(n>>>9)%3,(n>>>15)%4,life?.data?A(p?GAMIS:JAKET,n>>>19):undefined):susun(jenis,6,0,0,0)
 return ragam?ubah(dasar,ragam):dasar
}
export function ubah(dasar,ragam){
 const kunci=dasar.kunci+'+'+ragam
 if(simpan.has(kunci))return simpan.get(kunci)
 let isi=dasar.isi
 if(ragam.includes('h')){
  const jilbab=isi.some(r=>r[0]==='kerudung'),o={besar:jilbab?1.07:1},warna=[0xe9c783,0x20303f,0x8c2f2b,0xe8e4da][sidik(dasar.kunci)%4]
  isi=[...isi.filter(r=>!TUTUP.test(r[0])),['helm',warna,'kulit',undefined,o],['helm_kaca',0x1c2630,'kulit',undefined,o]]
 }
 if(ragam.includes('d'))isi=isi.filter(r=>r[0]!=='caping').map(r=>r[0]==='rambut_topi'&&!isi.some(q=>/^(peci|topi|blangkon)$/.test(q[0]))?['rambut_pendek',...r.slice(1)]:r)
 if(ragam.includes('w'))isi=isi.map(r=>r[0].startsWith('peluit')?[r[0].replace('peluit','peluit_mulut'),...r.slice(1)]:r)
 if(ragam.includes('g'))isi=isi.map(r=>r[0]==='tangan'?['genggam',...r.slice(1)]:r)
 if(ragam.includes('p'))isi=isi.filter(r=>ANGGOTA.test(r[0]))
 const look={...dasar,kunci,isi};simpan.set(kunci,look);return look
}
const wargaPria={Petani:'petani',Pekebun:'kebun',Penjahit:'batik',Guru:'batik',Perajin:'santri',Pedagang:'pedagangPria',Kernet:'sopir','Sopir truk':'sopir',Pengemudi:'sopir',Kasir:'sopir','Petugas desa':'petugas',Linmas:'linmas'}
const wargaPutri={Petani:'petaniPutri',Pekebun:'petaniPutri',Penjahit:'tunik',Guru:'tunik',Perajin:'gamis',Pedagang:'pedagang',Kasir:'tunik','Petugas desa':'petugasPutri',Linmas:'linmasPutri'}
const simpan=new Map()
function susun(nama,muka,a,b,c,warna){
 const kunci=[nama,muka,a,b,c,warna].join()
 if(simpan.has(kunci))return simpan.get(kunci)
 const r=rupa[muka],p=pakaian[nama](kulit[r.k],a,b,c,RAMBUT(r.u),warna)
 const look={kunci,nama,muka,rok:!!p.rok,isi:p.isi}
 simpan.set(kunci,look);return look
}
export function busana(life,{outfit,woman=false,style=0}={}){
 const d=life?.data
 // Without a record only the caller's colours are known.
 if(!d)return woman?susun('gamis',A(WANITA,style),0,1+style,style,outfit):susun('santri',A(PRIA,style),0,style,style,outfit)
 // A coach party travels in one colour: everyone waiting in the same ring shares the seed of the clothes.
 const n=sidik(life.id),kain=life.id.startsWith('lot-')?sidik(life.id.replace(/-\d+$/,'')):n
 const p=perempuan(life),a=kain>>>3&15,b=kain>>>9&15,c=n>>>15&15,pilih=(kain>>>21)%100
 let nama=(p?wargaPutri:wargaPria)[d.role]??(p?'gamis':'kokoCelana'),usia=[0,1]
 const di=d.location||''
 if(/ziarah|Teras masjid/i.test(di)&&pilih<70||di==='Parkir bus'&&pilih<45)nama=p?'peziarahPutri':'peziarah'
 else if(/masjid/i.test(di)&&pilih<50)nama=p?'gamis':'santri'
 else if(!/Linmas|Petugas|Sopir|Kernet|Kasir|Pengemudi/.test(d.role)&&d.name!=='Bu Umi'){
  if(pilih>=88){nama=p?'sesepuhPutri':'sesepuh';usia=[2]}
  else if(pilih>=80){nama=p?'pelajarPutri':'pelajar';usia=[0]}
 }
 if(usia[0]!==2&&pilih%5===0&&nama!=='pelajar'&&nama!=='pelajarPutri')usia=[2]
 // Small numbers of variants keep the number of distinct meshes, and so the memory, low.
 return susun(nama,A(umur(p?WANITA:PRIA,...usia),n>>>5),a%6,b%4,c%4)
}
