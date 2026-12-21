# Rumah penduduk Nyatnyono World

[Buka contoh di World](http://127.0.0.1:4318/World.html#rumah-penduduk) setelah server lokal aktif. Berjalan di sepanjang jalan untuk melihat variasi rumah. [Unduh contoh ketujuh model](../Rumah-Nyatnyono.glb) atau [buka atlas material](../src/materials/rumah.jpg).

## Varian terawat dan warung

[Contoh rumah terawat](http://127.0.0.1:4318/World.html#rumah-terawat) dan [warung terminal](http://127.0.0.1:4318/World.html#warung-terminal) dapat dibuka tanpa mengganti progres cerita. Dari 3.740 tapak World, 842 memakai rumah cat terawat dengan lis putih, rumah dua lantai atau rumah bergarasi. Peta 3D menampilkan 853 dari 3.778 tapak. GLB tetap merupakan paket tujuh model awal.

Atlas bersama [warung.jpg](../src/materials/warung.jpg) dibuat memakai ImageGen bawaan. Ringkasan arahan tekstur berupa atlas diffuse empat kali empat dalam gaya game RenderWare era PS2. Bahan mencakup anyaman bambu, kayu jati, genteng tanah liat, kain merah krem, panel wajik merah dan toska, papan cat, plester bersih, atap sirap, pintu garasi serta jendela berbingkai putih. Sebanyak 17 lapak memakai geometri tiga dimensi untuk kanopi, lampu, etalase, makanan, teko dan perlengkapan makan. Detail kecil hanya tampil dari jarak dekat.

## Penempatan

Model eksterior mengikuti tujuh referensi pengguna. Tipe dan warna diturunkan dari ID bangunan, sehingga tampilan tetap sama saat berpindah mode. Arah depan mengikuti titik akses NPC jika tersedia. Tapak kecil dan tidak beraturan mempertahankan poligon aslinya dengan atap pelana yang mengikuti tepi bangunan. Teras merupakan bagian visual rumah. Batas tabrakan pemain tetap mengikuti tapak lama.

Label OSM dalam salinan proyek umumnya hanya menyatakan adanya bangunan. Simulasi memperlakukan bangunan generik sebagai rumah penduduk. Daftar pengecualian di `src/geo.js` dan `compound()` tetap melindungi model khusus dan rumah buatan manual. Rumah pengajuan mempertahankan jumlah lantai serta warna pilihan pemain.

## Pondasi dan pengujian

`src/pondasi.js` menghitung rentang elevasi segitiga medan yang terpotong oleh tapak. Lantai diletakkan 24 cm di atas elevasi tertinggi, dan dasar pondasi masuk 25 cm di bawah elevasi terendah. Sisi yang menghadap menurun dapat memiliki dinding pondasi yang tinggi. Permukaan jalan serta rute warga tetap sama.

Setelah `npm run build`, jalankan dengan Google Chrome terpasang.

- `node qa/rumah.mjs --views` memeriksa jumlah tapak, keunikan ID, batas lantai dan pondasi pada kedua mode, kemudian merekam contoh tiap tipe di World.
- `node qa/rumah-model.mjs` membuat ulang GLB dengan tujuh mesh dan satu tekstur tertanam, serta pratinjau `qa/rumah-model.jpg`.
- `node qa/routine.mjs --check` memeriksa lintasan NPC. `node qa/world.mjs` menguji pengajuan rumah dengan basis data sementara.

## Pembuatan tekstur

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
