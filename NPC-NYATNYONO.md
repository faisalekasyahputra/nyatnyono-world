# Peziarah dan warga Nyatnyono World

Untuk keramaian terminal, tim memilih karakter `pilgrim()` yang sudah dipakai di jalur ziarah. Karakter ini dibuat langsung di Three.js. Tidak ada aset karakter tambahan yang dibeli atau diimpor dalam pembaruan ini.

## Karakter PSX

Gaya karakter Nyatnyono World memakai bidang sederhana, warna kain lokal, dan wajah 32 × 32 piksel dengan delapan variasi. Sumber tekstur serta geometri ada di `src/psx.js`. Pertahankan peci, hijab, seragam, dan aksesori ketika mengganti warna.

Avatar dan warga berjalan menggunakan 16 tulang Three.js per karakter dengan bagian tubuh kaku. Rangka avatar tetap mengikuti solusi posisi telapak dan pegangan kendaraan. Rangka warga di `src/villager.js` menggerakkan siku, tangan, lutut, kepala, dan pinggang. Penumpang duduk menggunakan bagian tubuh yang digabung per bentuk dengan titik putar kepala dan tangan pengemudi. Wajah memakai atlas 32 × 32 piksel per bingkai. Kedipan, empat bentuk mulut, dan enam suasana hati dikendalikan per karakter. Klip Idle (3,8 detik), Talk (1,07 detik), Nod (0,72 detik) dan Startle (0,68 detik) diterapkan sebagai tambahan rotasi lokal kepala. Perpindahan tubuh dan gerakan tangan tetap diatur rig lama. Jalankan `node qa/expressions.mjs` untuk menguji dua karakter yang memakai tekstur sama dan menghasilkan video uji tanpa audio.

Jalankan `node qa/psx.mjs` untuk memeriksa transformasi tulang dan membuat pratinjau. Jalankan `node qa/routine.mjs`, `node qa/ride.mjs`, dan `node qa/impact.mjs` untuk melihat aktivitas, pose kendaraan, dan jatuh. Model dibangun langsung di runtime Three.js.

## Pijakan dan gerak santai

Avatar dan warga menggunakan `src/footwork.js` untuk mengatur tekukan lutut, arah ujung sepatu dan tinggi telapak. Pada warga yang berjalan di peta, panjang siklus mengikuti jarak tempuh dan skala tubuh. Beban bergeser bergantian saat diam. Tangan yang membawa tas mengayun lebih pendek. Siku penumpang mengikuti posisi lengan bawah saat duduk.

Jalankan `node qa/relax.mjs` untuk memeriksa sudut lutut dan pergeseran kaki diam pada bidang datar. Video `Gerak-PSX.mp4` menampilkan uji pose di tempat dari tiga sudut.

## Hasil audit skill 3D

- `3d-character-controller` dan `animate-3d-characters` membantu menyelaraskan ayunan tangan dan kaki dengan jarak tempuh dan tinggi karakter. Ayunan mereda saat berbalik.
- `3d-scene-batching` membantu mengurangi panggilan render. Di `src/ziarah.js`, badan, kedua lengan, dan kedua tungkai tetap bisa bergerak sendiri. Tiap bagian memakai satu mesh dengan warna per titik.
- `3d-performance-profiler` membantu menemukan mode jalan kaki yang terlewat dalam pengukuran. `src/explorer.js` kini mencatat dunia dan tangan pemain dalam satu frame saat opsi `--profile` aktif.
- `3d-lod-manager` memberi arah untuk tahap berikutnya. Peziarah masih menghilang langsung pada batas jarak 100–160 meter. Model yang lebih sederhana untuk jarak jauh belum diterapkan.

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
