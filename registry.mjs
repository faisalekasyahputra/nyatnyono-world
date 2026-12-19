// Shared validation for SQLite and the standalone browser edition.
export const bounds={west:110.369,east:110.399,north:-7.135,south:-7.158}
export function covered(lat,lon){
 return Number.isFinite(lat)&&Number.isFinite(lon)&&(
 (lat>=bounds.south&&lat<=bounds.north&&lon>=bounds.west&&lon<=bounds.east)||
 (lat>=-7.1352&&lat<=-7.13175&&lon>=110.3935&&lon<=110.40035))
}
export const palette={Krem:0xf5dba3,Sage:0x98c1a1,Biru:0x98bfd2,Terakota:0xcc7450}
export function validate(raw){
 const text=(k,min,max)=>{
 const v=raw?.[k]
 if(typeof v!=='string'||v.trim().length<min||v.length>max||/[\x00-\x1f]/.test(v))throw Error('Periksa isian '+k+'.')
 return v.trim()
 }
 const alamat=text('alamat',5,160),dusun=text('dusun',2,50)
 const number=k=>{
 const v=text(k,1,3)
 if(!/^\d{1,3}$/.test(v)||Number(v)<1)throw Error('Periksa nomor '+k.toUpperCase()+'.')
 return Number(v)
 }
 const rt=number('rt'),rw=number('rw')
 const {lat,lon,warna,lantai}=raw
 if(!covered(lat,lon))throw Error('Pilih lokasi dalam cakupan peta.')
 if(Math.hypot((lat+7.1488745)*110591,(lon-110.3856909)*110459)<7)throw Error('Pilih letak rumah di luar Balai Desa.')
 if(typeof warna!=='string'||!Object.hasOwn(palette,warna)||![1,2,3].includes(lantai))throw Error('Periksa warna dan jumlah lantai.')
 if(raw.consent!==true)throw Error('Konfirmasi izin pengajuan terlebih dahulu.')
 return {alamat,dusun,rt,rw,lat:+lat.toFixed(7),lon:+lon.toFixed(7),warna,lantai}
}
