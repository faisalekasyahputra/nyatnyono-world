# Rumah penduduk Nyatnyono World

[Buka contoh di World](http://127.0.0.1:4318/World.html#rumah-penduduk) setelah server lokal aktif. Berjalan di sepanjang jalan untuk melihat variasi rumah. [Unduh contoh ketujuh model](../Rumah-Nyatnyono.glb) atau [buka atlas material](../src/materials/rumah.jpg).

## Varian terawat dan warung

[Contoh rumah terawat](http://127.0.0.1:4318/World.html#rumah-terawat) dan [warung terminal](http://127.0.0.1:4318/World.html#warung-terminal) dapat dibuka tanpa mengganti progres cerita. Versi terawat bertembok plester dengan lis bawah berwarna, jendela kayu, dan genteng atau seng. Ada lima bentuk: teras (S1), dua lantai (S2), garasi (S3), toko berpintu gulung (S4), dan bangsal panjang beratap seng (S5). GLB tetap merupakan paket tujuh model awal (K0–K6).

Atlas bersama [warung.jpg](../src/materials/warung.jpg) dibuat memakai ImageGen bawaan. Ringkasan arahan tekstur berupa atlas diffuse empat kali empat dalam gaya game RenderWare era PS2. Bahan mencakup anyaman bambu, kayu jati, genteng tanah liat, kain merah krem, panel wajik merah dan toska, dan plester bersih. Sebanyak 17 lapak memakai geometri tiga dimensi untuk kanopi, lampu, etalase, makanan, teko dan perlengkapan makan. Detail kecil hanya tampil dari jarak dekat.

## Bahan dinding di jalan utama

Hanya sekitar 9 dari 519 catatan survei menyebut rumah atau warung kayu. Karena itu papan kayu bergaya Amerika, atap sirap, dan jendela geser putih dihapus dari kedua atlas. [qa/bahan-rumah.py](../qa/bahan-rumah.py) mengisi sel yang kosong dengan batako, pintu gulung, pintu lipat, jendela kayu, pintu panel, dan seng. Semuanya digambar oleh kode; seng diambil dari sel seng di rumah.jpg.

| Model | Dinding | Jalan utama | Kampung |
| --- | --- | --- | --- |
| S1–S5 | Plester berwarna; beberapa batako atau seng menurut catatan | 184 | 1.272 |
| K0 | Plester dan bata, pintu lipat besi | 33 | 474 |
| K1 | Plester, teras keramik | 47 | 660 |
| K2, K5 | Batako tanpa plester | 47 | 648 |
| K3 | Plester semen | 30 | 456 |
| K4 | Bata terbuka | 30 | 415 |
| K6 | Papan jati | 1 | 218 |

Angka dihitung dari denah saat dokumen ini ditulis. Daftar `mix` di [src/tapak.js](../src/tapak.js) mengatur perbandingannya, dan rumah yang bersebelahan hampir tidak pernah memakai model yang sama (3 dari 536 pasang). Satu-satunya dinding papan di jalan utama ada di depan bangunan seng merah sebelah kantor, dinilai dengan mata dari panorama kantor. Bentuk bangunan yang dikenali tetap diatur di [src/tengara.js](../src/tengara.js), lihat [denah desa](desa.md).

## Penempatan

Model eksterior mengikuti tujuh referensi pengguna. Tipe dan warna diturunkan dari ID bangunan, sehingga tampilan tetap sama saat berpindah mode. Letak, ukuran, arah pintu, dan ketinggian teras berasal dari [denah desa](desa.md). Semua rumah kini berbentuk persegi, dan bangunan panjang dibagi menjadi deretan rumah.

Teras rumah bisa dinaiki pemain. Tangga depan dibuat lurus jika ada ruang, atau menyamping sepanjang dinding jika jalan terlalu dekat.

Label OSM dalam salinan proyek umumnya hanya menyatakan adanya bangunan. Simulasi memperlakukan bangunan generik sebagai rumah penduduk. Daftar `reserved` di `src/tapak.js` melindungi lokasi bangunan khusus. Rumah pengajuan mempertahankan jumlah lantai serta warna pilihan pemain.

## Pondasi dan pengujian

Lantai berada 34 cm di atas teras. Dasar pondasi masuk 30 cm di bawah titik terendah tapak. Lebih dari 90% rumah World memiliki dinding pondasi di bawah dua meter.

Setelah `npm run build`, jalankan dengan Google Chrome terpasang.

- `node qa/rumah.mjs --views` memeriksa denah, lantai, pondasi, dan jarak rumah pada kedua mode, kemudian merekam contoh tiap tipe di World.
- `node qa/tengara.mjs` memastikan bangunan yang bernama tetap di tempatnya dan rumah kayu tidak kembali ke jalan utama.
- `node qa/rumah-model.mjs` membuat ulang GLB dengan tujuh mesh dan satu tekstur tertanam, serta pratinjau `qa/rumah-model.jpg`.
- `node qa/dunia.mjs` memeriksa jalan, pohon, teras, dan penghalang. `node qa/routine.mjs --check` memeriksa lintasan NPC.

## Pembuatan tekstur

Bagian ini mencatat atlas awal. Sel papan (baris 2 kolom 2 dan 3, baris 3 kolom 1) sudah diganti oleh `qa/bahan-rumah.py`.

Atlas dibuat memakai ImageGen bawaan dengan lima acuan bahan dari gambar 1, 2, 3, 5 dan 7. Geometri ketujuh tipe mengikuti seluruh referensi. Gambar hasil generasi dikodekan sebagai JPEG untuk dipakai di dalam game.

### Prompt

```text
Create a square 1:1 production diffuse texture atlas for UV mapping 3D models of ordinary rural Central Java houses. Use all five images as MATERIAL references only. PS2 RenderWare 2004 game art, richly weathered matte photo-painted textures, believable natural warm colors, baked fine detail in the grain, wear from tropical rain, no scene or house render. Orthographic straight-on flat texture sheet. EXACTLY 4 equal columns and 4 equal rows, 16 square swatches edge to edge covering the whole canvas, no gaps, no margins, no separators, no labels, no text or watermarks. Each swatch is completely filled with its specified material. Each row from left to right:
Row 1: orange terracotta Javanese interlocking roof tiles seen perpendicularly, 10 columns 7 horizontal courses | weathered rusty brown corrugated tin roof with vertical ridges | dark blue-grey aged galvanized corrugated roofing with vertical ridges and some rust | old orange exposed fired red brick wall, light mortar.
Row 2: warm off-white slightly worn cement plaster | distressed whitewashed peeling vertical wooden boards | aged grey taupe horizontal timber siding, 12 boards | dark warm teak brown horizontal wooden planks.
Row 3: faded olive green vertical wooden boards | rough grey volcanic stone masonry foundation courses | rose beige square ceramic tile floor with thin grout | timeworn medium brown straight vertical fine wood grain for timber beams.
Row 4: single square traditional Indonesian dark teak window with four by three panes and dark reflective shaded glass, wooden frame all the way to edges | old teak panelled double door filling whole swatch, brass handle | near-black painted Indonesian double glass doors with fine golden edging and panels filling whole swatch | closed deep blue ribbed metal folding shutters with diamond pattern filling whole square.
Even neutral lighting across the sheet, zero perspective, no backgrounds, no vignetting. Material cells must have perfectly straight boundaries at 25, 50, 75 percent of both axes.
```
