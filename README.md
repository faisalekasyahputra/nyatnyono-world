# Nyatnyono World

**Status proyek** · Versi pemain tunggal sudah bisa dimainkan di browser. Fokus berikutnya adalah mengukur performa di ponsel dan memeriksa rute utama. [Lihat roadmap dan pilih tugas pertama](ROADMAP.md)

**Jelajahi Desa Nyatnyono, Ungaran Barat, Kabupaten Semarang, dalam game dunia terbuka 3D di browser.** Bangun pukul 05.40 di rumah Toko Umi, ambil motor di garasi, beli sarapan di terminal dan antar peziarah ke Masjid Subulussalam. Tekan **E** untuk berinteraksi dan **J** untuk melihat tugas serta menyimpan permainan.

**[Main sekarang di browser](https://nyatnyono-world.pages.dev/)** · [Peta 3D](https://nyatnyono-world.pages.dev/peta#peta) · [Isometrik](https://nyatnyono-world.pages.dev/isometrik) · [Ilustrasi](https://nyatnyono-world.pages.dev/ilustrasi)

[Instalasi lokal](#cara-menjalankan-game) · [Galeri](#galeri-gameplay) · [Kontrol](#kontrol-cepat) · [Ikut mengembangkan](#ikut-mengembangkan)

![Gapura utama Desa Nyatnyono dari jalan masuk di Nyatnyono World](docs/gameplay/gapura.jpg)

## Apa yang bisa kamu lakukan?

- **Ikuti jalur ziarah.** Dari Kantor Desa, cari Masjid Subulussalam, Makam Waliyulloh Hasan Munadi, dan Sendang Kalimah Toyyibah. Lihat kawasan dari atas lewat peta isometrik atau masuk ke interiornya lewat mode tur.
- **Pilih kendaraan.** Di luar rumah, tekan **B** dan pilih **Motor & Mobil** untuk mencoba [enam motor dan tiga Toyota Supra](docs/armada.md). BeAT, Vespa, omprengan L300, bus, dan truk juga tersedia.
- **Jelajahi desa yang tertata.** Rumah berdiri di teras masing-masing, pohon peneduh berjajar di jalan, sungai mengalir di bawah jembatan kecil, dan lampu jalan menyala saat malam. [Lihat cara desa disusun](docs/desa.md).
- **Kenali warga.** Ikuti rutinitas mereka dari rumah ke tempat kerja, warung, dan masjid. Warga punya jadwal, ekspresi, serta ingatan yang tersimpan di browser.
- **Ikut membangun desa.** Tandai lokasi rumah di dunia virtual dan ajukan lewat loket Kantor Desa. Untuk mencoba fitur ini, gunakan data fiktif.

## Galeri gameplay

| Kamar di Toko Umi | Sarapan di terminal |
| --- | --- |
| ![Kamar dengan tempat tidur batik](docs/gameplay/kamar-umi.jpg) | ![Warung Makan dengan jajanan dan tumpeng](docs/gameplay/warung-umi.jpg) |

| Menyapa warga di jalan desa | Naik BeAT melewati Toko Umi |
| --- | --- |
| ![Avatar menyapa warga di jalan](docs/gameplay/warga.jpg) | ![Pengendara BeAT merah di depan Toko Umi](docs/gameplay/motor.jpg) |
| **Peta dan rute tujuan** | **Terminal bus peziarah** |
| ![Jalur tujuan pada peta desa](docs/gameplay/rute.jpg) | ![Deretan bus dan peziarah di terminal](docs/gameplay/terminal.jpg) |
| **Kawasan Masjid Subulussalam** | **Sendang Kalimah Toyyibah** |
| ![Pemandangan isometrik masjid dan permukiman](docs/gameplay/masjid.jpg) | ![Pancuran air di dalam sendang](docs/gameplay/sendang.jpg) |
| **Deretan rumah di dusun** | **Gapura saat malam** |
| ![Avatar berjalan di tikungan dengan rumah berjajar](docs/gameplay/dusun.jpg) | ![Lampu gapura dan jendela rumah menyala saat petang](docs/gameplay/malam.jpg) |

## Cara menjalankan game

Untuk langsung bermain, buka [Nyatnyono World](https://nyatnyono-world.pages.dev/) di browser dengan WebGL 2. Versi web berjalan dalam mode mandiri. Gunakan server lokal untuk fitur yang memerlukan SQLite.

### Instalasi lokal

Siapkan [Node.js](https://nodejs.org/) 22.20 atau lebih baru, npm, Git, dan browser dengan WebGL 2. Jalankan di terminal.

```sh
git clone https://github.com/faisalekasyahputra/nyatnyono-world.git
cd nyatnyono-world
npm ci
npm run build
npm start
```

Buka **[Nyatnyono World](http://127.0.0.1:4318/)** di komputer yang menjalankan server. Biarkan terminal terbuka selama bermain. Tekan **Ctrl+C** untuk berhenti.

| Mau mulai dari mana? | Buka setelah server berjalan |
| --- | --- |
| Memulai atau melanjutkan [misi pagi](docs/perjalanan.md) | [Rumah Toko Umi](http://127.0.0.1:4318/) |
| Melihat [variasi bangunan](docs/rumah.md) | [Rumah terawat](http://127.0.0.1:4318/World.html#rumah-terawat) dan [warung](http://127.0.0.1:4318/World.html#warung-terminal) |
| Melihat kendaraan dan mengendarainya | [Garasi 3D](http://127.0.0.1:4318/World.html#pcx) · [Empat sudut](docs/gameplay/armada-empat-sudut.jpg) |
| Berjalan bebas dan berinteraksi | [Kantor Desa](http://127.0.0.1:4318/World.html#balai-desa) |
| Menemui warga di halaman Balai Desa | [Kumpul sore](http://127.0.0.1:4318/World.html#kumpul-warga) · [Kerja bakti](http://127.0.0.1:4318/World.html#kerja-bakti) |
| Mengikuti perjalanan dari gapura | [Tur rute lengkap](http://127.0.0.1:4318/index.html#rute) |
| Melihat tata letak desa | [Peta isometrik](http://127.0.0.1:4318/Isometrik.html) |

> **Mengunduh lewat Code › Download ZIP?** Ekstrak ZIP dan buka terminal di folder yang berisi `package.json`. Mulai dari `npm ci`. Berkas HTML dibuat oleh `npm run build`. Jalankan build lagi setelah mengubah kode di `src/`, lalu muat ulang browser.

Pengajuan rumah disimpan di SQLite lokal (`data/nyatnyono.sqlite`). Ingatan warga tersimpan di IndexedDB pada browser yang kamu gunakan. Data permainan tidak otomatis dibagikan ke pemain lain.

### Pasang sebagai aplikasi

| Perangkat | Berkas | Cara membuatnya |
| --- | --- | --- |
| Android 7 ke atas | `Nyatnyono-World.apk` | `npm run build:apk` |
| Windows 10 dan 11 | `Nyatnyono-World-Setup.exe` | `npm run build:pc` |

Seluruh game ada di dalam berkas itu, jadi bisa dimainkan tanpa internet. Di Android, salin APK ke ponsel, ketuk, lalu izinkan pemasangan dari sumber tersebut. Di Windows, klik dua kali lalu pilih **Pasang** atau **Main tanpa memasang**. Simpanan permainan di aplikasi terpisah dari simpanan di browser.

Pembuatan APK memakai alat dari [Android Studio](https://developer.android.com/studio) secara langsung, tanpa Gradle. APK ditandatangani dengan kunci uji di komputer pembuatnya, dan pembaruan harus memakai kunci yang sama. Untuk kunci sendiri, atur `NYATNYONO_KEYSTORE` dan `NYATNYONO_KEYSTORE_PASS`. Versi Windows dibuat dengan kompiler bawaan Windows dan digambar oleh WebView2, yang sudah ada di Windows 11.

### Build web untuk Cloudflare Pages

Setiap push ke `main` memicu build produksi dari GitHub. Cloudflare Pages menjalankan `npm run build:pages` dan menerbitkan isi `dist/`. Model GLB, tekstur, font, dan modul bersama memiliki nama berdasarkan isi berkas sehingga browser dapat menggunakan kembali aset yang sama. Layar muat menunggu semua gambar desa, lalu model kendaraan menyusul di latar belakang. Build lokal `npm run build` tetap menghasilkan HTML mandiri untuk penggunaan offline.

Untuk menguji build web setelah `npm ci`, jalankan `npm run build:pages` lalu `node qa/pages.mjs` dengan Google Chrome terpasang. Gunakan server HTTP untuk membuka hasil di `dist/` karena versi ini memakai modul JavaScript.

## Kontrol cepat

| Tombol | Aksi |
| --- | --- |
| Esc | Jeda dan pengaturan grafis, suara, kontrol, serta kepadatan lalu lintas |
| J · ketuk jam | Tugas dan simpan lokal |
| W A S D · Shift | Bergerak · berlari |
| Seret mouse · V | Menoleh · ganti kamera |
| G · E | Sapa warga · interaksi atau naik dan turun kendaraan |
| T · B | Naik motor · buka pilihan kendaraan |
| Spasi | Lompat saat berjalan atau rem saat berkendara |
| M · F | Buka peta dan pilih tujuan · layar penuh |

Di layar sentuh, gunakan joystick dan tombol aksi di layar. Lihat [panduan bermain](PANDUAN-WORLD.md) untuk kontrol lengkap dan [panduan peta](PANDUAN-PETA.md) untuk jarak antarlokasi.

## Ikut mengembangkan

**Kenal jalan di Nyatnyono?** Kalau ada belokan yang keliru, [buka issue](https://github.com/faisalekasyahputra/nyatnyono-world/issues/new). Sebutkan titik awal, arah perjalanan, patokan umum, dan apa yang perlu diperbaiki. Hindari membagikan alamat pribadi atau wajah warga tanpa izin.

| Bidang | Ide kontribusi pertama |
| --- | --- |
| Peta | Cocokkan satu simpang dengan [catatan survei](SURVEI-RUTE.md) dan laporkan perbedaannya. |
| Model 3D | Buat satu aset low-poly orisinal, seperti bangku warung atau papan petunjuk dusun. |
| Animasi | Uji transisi jalan dan lari di tanjakan. Catat jika telapak kaki melayang. |
| Performa | Uji [terminal bus](TERMINAL.md) di ponsel dan laporkan perangkat, browser, serta langkah untuk mengulang masalah. |

Untuk perubahan kode, **fork** repositori, buat branch, uji perubahan, lalu buka **pull request** ke `main`. PR kontributor perlu persetujuan [@faisalekasyahputra](https://github.com/faisalekasyahputra). Baca [panduan kontribusi](CONTRIBUTING.md) sebelum mengirim.

## Peta, akurasi, dan kredit

Nyatnyono World adalah simulasi. Sebagian bangunan, interior, dan aktivitas warga merupakan interpretasi artistik. Gunakan [catatan cakupan](CAKUPAN.md) untuk melihat batas ketelitian peta.

Data peta © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). Game dibangun dengan Three.js. Model, tekstur, font, dan animasi memiliki ketentuan penggunaan masing-masing. Periksa [kredit aset](LICENSES.txt) dan [sumber data](PANDUAN-PETA.md#sumber-dan-lisensi) sebelum menggunakan ulang.
