# Peziarah dan warga Nyatnyono World

Untuk keramaian terminal, tim memilih karakter `pilgrim()` yang sudah dipakai di jalur ziarah. Tidak ada aset karakter yang dibeli atau diimpor.

## Bentuk dan busana

Tokoh dibuat dari kode Blender. Setiap bagian (kepala, tangan, koko, sarung, kerudung, gamis, celana, sepatu, caping, helm, dan lainnya) dibentuk di `qa/tokoh_bentuk.py`, lalu ditulis ke `src/tokoh.bin` dan `src/tokoh.json`. Untuk membangunnya ulang:

```powershell
& "C:\Program Files\Blender Foundation\Blender 4.5\blender.exe" -b --factory-startup --python qa/tokoh-blender.py
```

| Berkas | Isi |
| --- | --- |
| `src/busana.js` | Siapa memakai apa. Busana mengikuti pekerjaan, tempat, usia, dan nama warga. Satu rombongan bus memakai warna yang sama. |
| `src/kain.js` | Tenun, lurik, kotak sarung, dan motif batik yang digambar dengan kode. |
| `src/tokoh.js` | Merakit bagian menjadi satu mesh dengan 16 tulang. Rok dan sarung memakai empat tulang kain yang terdorong oleh kaki. |
| `src/psx.js` | Tujuh belas wajah beserta mimiknya. |

`villager()` dipakai warga dan penumpang. `person()` dipakai pemain, sopir, pengendara, dan petugas balai desa. Pengendara motor dan pembonceng selalu memakai helm.

Batas segitiga, termasuk wajah:

| Jarak | Batas | Terberat saat ini |
| --- | ---: | ---: |
| Pemain | 7.000 | 6.884 |
| Warga sampai 10 m | 3.500 | 3.494 |
| Warga 10–25 m | 1.200 | 924 |
| Warga di atas 25 m | 350 | 318 |

Setiap orang digambar dalam dua panggilan (busana dan wajah), atau satu pada jarak jauh. `node qa/psx.mjs` memeriksa batas ini untuk semua busana dan membuat pratinjau. Jalankan juga `node qa/expressions.mjs`, `node qa/fit.mjs`, dan `node qa/ride.mjs` setelah mengubah bentuk.

## Petugas Linmas

Peran `Linmas` memberi seragam abu-abu, pet, sabuk hitam, peluit, dan selempang pantul tipis. Petugas berkerudung memakai pita pantul di tepi kerudung. Lambangnya hanya perisai polos, dan rincian seragamnya belum dicocokkan dengan aturan resmi.

```js
const petugas=villager(induk,x,z,arah)
petugas.actor.life={id:'linmas-1',data:{name:'Raka',role:'Linmas',activity:'Mengatur lalu lintas',events:[]}}
petugas.aba('berhenti')    // atau 'jalan', 'siaga'; aba() kembali ke gerak biasa
petugas.pose(0,0,detik)    // setiap frame; detik adalah waktu yang terus berjalan
```

Perpindahan pose berlangsung 0,45 detik dan dihitung dari argumen `detik`. Peluit pindah ke mulut selama `berhenti`. Seperti warga lain, laki-laki atau perempuan mengikuti nama depan (daftarnya `putri` di `src/busana.js`), misalnya `Sari`. `pilgrim()` dari `src/ziarah.js` bisa dipakai dengan cara yang sama.

## Terminal

Orang yang menunggu di terminal hadir selama jam kerjanya, paling ramai pukul 09.00–14.00. Mereka datang dan pergi hanya saat tidak terlihat pemain. Logikanya ada di `src/daily-world.js`.

## Pijakan dan gerak santai

Avatar dan warga menggunakan `src/footwork.js` untuk mengatur tekukan lutut, arah ujung sepatu dan tinggi telapak. Pada warga yang berjalan di peta, panjang siklus mengikuti jarak tempuh dan skala tubuh. Beban bergeser bergantian saat diam. Tangan yang membawa tas mengayun lebih pendek. Siku penumpang mengikuti posisi lengan bawah saat duduk.

Jalankan `node qa/relax.mjs` untuk memeriksa sudut lutut dan pergeseran kaki diam pada bidang datar. Video `Gerak-PSX.mp4` menampilkan uji pose di tempat dari tiga sudut.

## Hasil audit skill 3D

- `3d-character-controller` dan `animate-3d-characters` membantu menyelaraskan ayunan tangan dan kaki dengan jarak tempuh dan tinggi karakter. Ayunan mereda saat berbalik.
- `3d-scene-batching` membantu mengurangi panggilan render. Di `src/ziarah.js`, badan, kedua lengan, dan kedua tungkai tetap bisa bergerak sendiri. Tiap bagian memakai satu mesh dengan warna per titik.
- `3d-performance-profiler` membantu menemukan mode jalan kaki yang terlewat dalam pengukuran. `src/explorer.js` kini mencatat dunia dan tangan pemain dalam satu frame saat opsi `--profile` aktif.
- `3d-lod-manager` memberi arah untuk model yang lebih ringan pada jarak 10 dan 25 meter. Peziarah masih menghilang langsung pada batas jarak 100–160 meter.

## Hasil uji

Jumlah panggilan render **khusus peziarah** dalam satu frame di setiap lokasi, sebelum penambahan keramaian terminal.

| Lokasi | Sebelum | Sesudah |
| --- | ---: | ---: |
| Masjid Subulussalam | 456 | 96 |
| Jalan menuju gapura | 370 | 78 |
| Tangga makam | 221 | 46 |

Pengujian membandingkan adegan dengan peziarah terlihat dan disembunyikan di Chrome headless, SwiftShader, 768 × 480, tanpa memperbarui bayangan. Angka ini belum menunjukkan perubahan FPS di ponsel atau komputer pemain.

Profil berjalan terekam di delapan titik. Pemeriksaan geometri pada 39 karakter memastikan posisi, arah normal, dan warna 185.724 titik tetap sama setelah penggabungan. Pose diam dan ayunan silang juga lolos uji.

## Kandidat aset lokal

Tiga berkas pertama ada di `D:/kapi/RAPID/3DASSET/`. Metadata ketiganya mencantumkan CC BY 4.0.

| Berkas | Isi |
| --- | --- |
| `character_pack_psx-characters.glb` | Shazly, 5 karakter dalam pose T, 740–806 segitiga per karakter, tanpa rangka atau animasi |
| `character_extras-crowd-pack.glb` | Elbolillo, 24 karakter statis, sekitar 1.600 segitiga per karakter |
| `character_psx-cop.glb` | Wardster, satu rangka dan satu animasi |
| `D:/kapi/RAPID/MOG4/_concept/fans/*.run.glb` | 8 berkas turunan karakter Elbolillo |

## Pilihan tambahan

- [Kotak Town Characters — hda97](https://hda97.itch.io/kotak-town-characters) menawarkan 10 karakter dengan busana Indonesia, termasuk batik, hijab, dan kebaya, serta 6 animasi. Harga yang tercantum USD 9.
- [PSX Villagers — LowPoly Lanka](https://lowpolylanka.itch.io/psx-villagers-free) menyediakan 2 karakter gratis bergaya PSX dengan rangka dan 22 animasi. Busananya perlu disesuaikan untuk latar Nyatnyono.
