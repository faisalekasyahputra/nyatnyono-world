# Tata desa: tanah, rumah, pohon, dan air

Jaringan jalan mengikuti peta dan tidak diubah. Semua yang berada di sekelilingnya disusun ulang oleh aturan yang sama, sehingga tembok, pohon, dan tiang tidak lagi berdiri di badan jalan. Pengecualiannya satu: sudut teras Toko Umi sedikit menjorok ke jalan karena mengikuti foto acuan.

| Bagian | Berkas | Isi |
| --- | --- | --- |
| Denah | [src/tapak.js](../src/tapak.js) | Mengubah tapak peta menjadi rumah persegi |
| Tanah | [src/medan.js](../src/medan.js) | Permukaan 2 m yang dipakai kaki, roda, dan gambar |
| Rumah | [src/rumah.js](../src/rumah.js) | Model, teras, tangga, dan pemuatan bertahap |
| Tanaman | [src/tanam.js](../src/tanam.js), [src/daun.js](../src/daun.js), [src/pohon.js](../src/pohon.js) | Aturan tanam, bentuk pohon, dan cara menggambarnya |
| Air | [src/air.js](../src/air.js) | Aliran sungai dan pagar jembatan |
| Lampu | [src/lampu.js](../src/lampu.js) | Lampu jalan, lampu bangunan khusus, dan lampu depan kendaraan |
| Penghalang | [src/halang.js](../src/halang.js) | Satu daftar benda padat untuk semua sistem |

## Denah rumah

Setiap tapak OpenStreetMap diganti persegi terbesar yang muat di dalamnya. Tapak panjang dibagi menjadi beberapa rumah, dan bangunan berbentuk L mendapat rumah kedua. Dari 3.770 tapak, denah ini menghasilkan 4.519 rumah.

- Jarak antarrumah sekitar satu meter. Atap tidak lagi saling menembus.
- Dinding berada paling dekat 0,7 meter dari tepi jalan.
- Pintu depan menghadap jalan terdekat yang bisa dicapai tanpa menembus rumah lain.
- Rumah yang dibuat tangan di jalur ziarah masuk ke denah yang sama, jadi rumah lain, pohon, dan tanah menyesuaikan diri.

## Tanah

Titik elevasi survei berjarak 30 meter dan dihaluskan lebih dulu. Setelah itu:

1. Badan jalan dibuat rata dari tepi ke tepi, mengikuti ketinggian di sumbunya.
2. Setiap rumah mendapat teras datar. Rumah di tepi jalan sejajar dengan jalan, dan rumah yang berdampingan menyesuaikan ketinggian agar tidak ada perbedaan mendadak.
3. Lereng yang curam digambar sebagai talud batu.
4. Alur sungai diratakan melintang, lalu digali sekitar satu meter. Dengan begitu sungai di lereng tetap punya tepi di kedua sisi.
5. Kawasan yang sudah diratakan khusus, seperti Balai Desa, terminal, masjid, dan Toko Umi, tidak disentuh.

Fungsi `elevation()` dan gambar tanah membaca kisi yang sama. Kaki tidak melayang dan tanah tidak menembus lantai.

## Sungai

Air mengikuti alur sungai di peta. Di dekat jalan, lebarnya menyempit agar tidak menggenangi aspal, dan permukaannya selalu lebih rendah dari tepi. Di persimpangan dengan jalan, air masuk ke gorong-gorong berpagar rendah. Jika alur di peta menempel pada jalan, air berhenti dengan ujung meruncing.

## Tanaman

Pohon dipilih menurut tempatnya.

| Tempat | Pola |
| --- | --- |
| Tepi jalan | Berjarak tetap, dengan satu pasang jenis untuk setiap jalan |
| Pekarangan | Pisang, mangga, rambutan, kelapa, atau jati di samping dan belakang rumah |
| Kebun | Baris lurus, satu jenis tanaman per petak |
| Hutan | Sengon, jati, pinus, dan bambu dengan jarak longgar |
| Tepi sungai | Rumpun bambu di kedua sisi secara bergantian |

Setiap calon pohon harus lolos pemeriksaan yang sama: bebas dari jalan, sungai, rumah, jalan setapak ke pintu, bangunan khusus, dan tajuk pohon lain. Hanya batangnya yang padat. Pagar tanaman dan semak bisa dilewati.

Semua daun, kulit kayu, dan bunga digambar oleh kode saat permainan dimuat, tanpa berkas gambar tambahan. Pohon jauh memakai potret yang difoto otomatis dari model yang sama.

## Teras rumah

Pemain bisa menaiki tangga dan berdiri di teras. Kendaraan dan warga tetap menganggap teras sebagai penghalang.

## Kamera dan kelancaran

Saat ada tembok di belakang kendaraan, kamera bergeser ke samping atau naik sedikit. Kamera tidak menempel ke punggung pengendara dan tidak masuk ke bangunan. Tiang dan batang pohon kecil diabaikan, sehingga kamera tidak tersentak di sepanjang jalan.

Hanya bagian yang terlihat yang dihitung ulang setiap frame. Pada kualitas **Otomatis**, perangkat yang lambat menggambar ulang bayangan setiap dua atau tiga frame. Ketajaman baru dikurangi jika itu belum cukup.

## Memeriksa hasil

```powershell
npm.cmd run build
```

```powershell
node qa/dunia.mjs
```

`qa/dunia.mjs` memeriksa 1,4 juta titik jalan, semua pohon, jalur masuk rumah, lajur angkot, mobil, dan motor, teras, serta dinding yang menghalangi tanpa terlihat. Kendaraan parkir harus berada di luar lajur, di tanah datar, dan bebas tanaman. L300 dan bus pemain harus bisa langsung melaju. Air sungai harus berada di luar jalan dan di bawah tepinya.

```powershell
node qa/semua.mjs
```

`qa/semua.mjs` menjalankan seluruh tes secara bersamaan. Tambahkan nama tes untuk memilih sebagian, misalnya `node qa/semua.mjs pintu armada`, atau `--jobs 3` untuk komputer yang lebih lambat.

Setelah mengubah denah, tanaman, atau penghalang, jalankan `node qa/doors.mjs` lalu build lagi. Perintah itu memperbarui titik keluar-masuk warga di `src/doors.json`.
