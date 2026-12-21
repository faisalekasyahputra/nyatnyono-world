# Garasi 3D dan kegiatan warga

![Sembilan kendaraan dengan karakter dan kabin](gameplay/armada-pengendara.jpg)

[Foto garasi](gameplay/armada.jpg) · [Perbandingan bodi PCX dan kedua KUHL Supra](gameplay/panel-bodi.jpg) · [Empat sudut](gameplay/armada-empat-sudut.jpg) · [Blender](../Armada-Desa.blend) · [GLB game](../Armada-Desa.glb)

## Mencoba kendaraan

Di luar rumah saat berjalan kaki, tekan **B** → **Motor & Mobil**. Pilih model, seret untuk memutar, atau lihat dari samping, depan, belakang dan atas. Tekan **Kendarai**. Gunakan **WASD** untuk bergerak, **Spasi** untuk mengerem, **V** untuk mengganti kamera, dan **E** untuk turun saat berhenti.

Di Toko Umi, setelah bangun tekan **J** → **Pilih motor untuk berangkat**. Enam motor baru tersedia bersama BeAT dan Vespa. Interaksi **E** di garasi rumah tetap mengambil BeAT. Lanjutkan [misi pagi](perjalanan.md) dengan motor pilihanmu.

Setelah server lokal berjalan, buka salah satu pratinjau ini. Tautan pratinjau tidak menimpa progres perjalanan utama.

| Model di garasi | Langsung bermain |
| --- | --- |
| [Honda PCX](http://127.0.0.1:4318/World.html#pcx) | [Naik](http://127.0.0.1:4318/World.html#naik-pcx) |
| [Honda Super Cub](http://127.0.0.1:4318/World.html#cub) | [Naik](http://127.0.0.1:4318/World.html#naik-cub) |
| [Honda Vario LED Drag](http://127.0.0.1:4318/World.html#drag) | [Naik](http://127.0.0.1:4318/World.html#naik-drag) |
| [Café Racer](http://127.0.0.1:4318/World.html#cafe) | [Naik](http://127.0.0.1:4318/World.html#naik-cafe) |
| [Honda Vario PSX](http://127.0.0.1:4318/World.html#vario) | [Naik](http://127.0.0.1:4318/World.html#naik-vario) |
| [Vespa LX 125](http://127.0.0.1:4318/World.html#lx) | [Naik](http://127.0.0.1:4318/World.html#naik-lx) |
| [Toyota Supra RZ 1997](http://127.0.0.1:4318/World.html#rz) | [Naik](http://127.0.0.1:4318/World.html#naik-rz) |
| [KUHL GR Supra 2024](http://127.0.0.1:4318/World.html#kuhl) | [Naik](http://127.0.0.1:4318/World.html#naik-kuhl) |
| [KUHL GR Supra A90 2025](http://127.0.0.1:4318/World.html#a90) | [Naik](http://127.0.0.1:4318/World.html#naik-a90) |

## Lalu lintas dan kalender

Motor, mobil dan angkot melaju di lajur kiri pada jaringan jalan peta. Agar beban tetap terkendali, game memakai ulang hingga 12 kendaraan tambahan di sekitar pemain. Kendaraan lebih jauh dari 147 meter dapat muncul kembali di ruas lain. Motor memakai ruas selebar minimal 3 meter dan mobil minimal 4,4 meter.

Hari pertama permainan jatuh pada Senin. Lihat jadwal di **J** dan sapa warga dengan **G** di halaman Balai Desa.

| Hari permainan | Jam | Kegiatan |
| --- | --- | --- |
| Senin | 05.40–08.00 | Kumpul pagi |
| Rabu dan Sabtu | 16.00–18.00 | [Kumpul sore](http://127.0.0.1:4318/World.html#kumpul-warga) |
| Minggu | 06.00–09.00 | [Kerja bakti](http://127.0.0.1:4318/World.html#kerja-bakti) |

## Sumber model dan hasil olahan

Sembilan model berasal dari folder `asset3D desa nyat`. Lihat [kredit](../LICENSES.txt) sebelum membagikan aset. File `Armada-Nyatnyono` merupakan arsip versi lama. Permainan menggunakan `Armada-Desa.glb`.

Blender menghaluskan sambungan dan mempertahankan sudut panel. Vespa LX dibentuk ulang mengikuti penampang hasil pemindaian. Setang, jok, pijakan dan sumbu roda memakai ukuran setiap model. Rantai Super Cub dan Café Racer terpisah dari roda dan tetap pada jalurnya. Mata rantai tidak dianimasikan satu per satu.

Untuk Honda PCX dan kedua KUHL Supra, Blender mempertahankan arah normal asli permukaan. Panel cat dioptimalkan terpisah dari komponen mesin agar lengkung bodi tetap halus dari dekat. Jok PCX mendapat tambahan detail dan tekstur logo memakai PNG transparan. Garis sambungan pintu, ventilasi, dan sudut bodi lebar Supra tetap tegas.

Pintu mobil dipotong mengikuti ambang dan pilar. Di dalamnya ada jok, konsol, panel pintu dan dasbor. Setiap mobil sport memiliki satu kursi penumpang. Model jarak jauh memakai satu mesh dengan roda statis. Model dekat dan kendaraan pemain memakai roda yang berputar. Ketika dibuka di aplikasi lain, GLB menyembunyikan salinan jarak jauh melalui skala nol. Gunakan file Blender untuk penyuntingan.

### Membangun ulang

`npm ci` dan `npm run build` cukup untuk membangun game dari GLB yang sudah tersedia. Untuk mengolah ulang sembilan berkas asli, jalankan berikut di PowerShell dari direktori proyek. Diperlukan Blender 5.2, FFmpeg, Python, dan Node.js. Sesuaikan lokasi program atau folder sumber jika perlu.

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
python qa/impor.py "$HOME/Downloads/asset3D desa nyat"
npm.cmd install --prefix qa/tmp-route meshoptimizer@1.3.0 --ignore-scripts --no-audit --no-fund
& $blender -b --factory-startup --python-exit-code 1 --python qa/ukur.py
& $blender -b --factory-startup --python-exit-code 1 --python qa/siapkan.py
node --max-old-space-size=4096 qa/rakit.mjs
& $blender -b --factory-startup --python-exit-code 1 --python qa/garasi-blender.py
npm.cmd run build
```

### Memeriksa hasil

```powershell
node qa/sculta-views.mjs
node qa/panel-view.mjs
node qa/fit.mjs
node qa/armada-view.mjs
node qa/armada.mjs
node qa/pintu.mjs
node qa/perjalanan.mjs
```

Untuk membandingkan dengan berkas GLB lama, berikan lokasi salinannya sebagai argumen pada `node qa/panel-view.mjs`. Skrip merender kedua berkas dengan sudut kamera, material game dan pencahayaan yang sama ke `docs/gameplay/panel-bodi.jpg`. Tanpa argumen, cuplikan detail masuk ke `qa/tmp-route/surface/`.

Pengujian memakai Chrome dengan profil sementara dan simulasi ukuran layar ponsel. Skrip uji mempercepat beberapa gerakan dan perpindahan antarlokasi. `qa/fit.mjs` memeriksa tinggi avatar saat duduk dan memastikan rantai tidak ikut berputar. `qa/pintu.mjs` memeriksa respons di depan, di samping dan beberapa meter dari pintu.
