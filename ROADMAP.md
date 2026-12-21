# Roadmap Nyatnyono World

[Main di browser](https://nyatnyono-world.pages.dev/) · [Panduan kontribusi](CONTRIBUTING.md) · [Lihat issue](https://github.com/faisalekasyahputra/nyatnyono-world/issues)

**Kita sudah sampai di versi publik untuk satu pemain.** Kamu bisa menjelajahi desa, berkendara, dan berinteraksi dengan warga. Dua pemain yang membuka game dari perangkat berbeda masih melihat simulasi masing-masing.

| Tahap | Status | Hasil yang dituju |
| --- | --- | --- |
| 1. Desa 3D dan jalur ziarah | 🟢 Tersedia | Pengunjung bisa menjelajah dan mengikuti tur |
| 2. Warga dan kendaraan | 🟢 Tersedia | Pemain bisa menyapa warga, berbelanja, dan berkendara |
| 3. Versi web | 🟢 Tersedia | Game bisa dibuka lewat tautan dan diperbarui dari GitHub |
| 4. Performa dan akurasi | 🟡 Prioritas berikutnya | Permainan lancar di ponsel uji dan simpang utama sesuai kondisi lapangan |
| 5. Kontribusi warga | 🟠 Prototipe lokal | Warga bisa mengusulkan koreksi yang ditinjau sebelum terbit untuk semua pemain |
| 6. Multiplayer | ⚪ Usulan | Dua pemain bisa bertemu dalam satu sesi |

Tahap 4–6 adalah usulan urutan kerja. Kita menilai kemajuan lewat hasil uji dan perubahan yang sudah terbit. Tanggal rilis dan pilihan layanan backend masih terbuka.

## Yang sudah bisa dicoba

| Fitur | Cara mengecek | Batas saat ini |
| --- | --- | --- |
| [Peta dan tur](https://nyatnyono-world.pages.dev/peta#rute) | Ikuti jalur gapura, kantor desa, masjid, makam, sendang, kembali ke kantor, lalu terminal | Sebagian bangunan dan interior masih berupa interpretasi |
| [Kehidupan desa](NPC-NYATNYONO.md) | Sapa warga dengan **G**, amati rutinitasnya, lalu kunjungi SM Mart | Ingatan NPC tersimpan di IndexedDB pada browser pemain |
| [Kendaraan](PANDUAN-WORLD.md) | Buka garasi dengan **B**, pilih kendaraan dan ganti kamera dengan **V** | Benturan, dorongan, motor terseret, serta mobil terguling menggunakan fisika pendekatan |
| [Balai Desa](PANDUAN-WORLD.md) | Jalankan server lokal, ajukan rumah fiktif dan periksa statusnya | SQLite berada di komputer yang menjalankan server. Versi publik belum punya antrean pengajuan bersama |
| [Distribusi web](build-pages.mjs) | Buka game, peta, isometrik, dan ilustrasi | Cloudflare Pages menerbitkan hasil build dari `main`. Mode offline tetap punya build terpisah |

## Tahap 4 · Performa dan akurasi

### Angka awal

| Ukuran | Hasil | Makna |
| --- | ---: | --- |
| Seluruh build web | 17,63 MB | Jumlah ukuran berkas di `dist/` sebelum kompresi jaringan |
| Berkas terbesar | 4,84 MB | Model kendaraan BUSSID |
| Referensi jalan | 440 dari 587 ruas | Ada posisi kamera dalam 12 m dari ruas. Kondisi sepanjang ruas masih perlu diperiksa |
| Ruas tanpa kamera dalam 12 m | 147 | 81 pencarian tanpa panorama dan 66 mengarah ke tempat lain |
| Waktu sampai bisa bermain, FPS ponsel, transfer pertama | Belum diukur dengan protokol yang sama | Catat hasil awal sebelum menentukan optimasi |

Angka build berasal dari `npm run build:pages` pada [versi awal Pages](https://github.com/faisalekasyahputra/nyatnyono-world/commit/7563aba). Ukuran di disk berbeda dari jumlah data yang diunduh pemain. Lihat [cakupan jalan](CAKUPAN.md) dan [catatan survei](SURVEI-RUTE.md).

### Daftar kerja terdekat

- [ ] **Ukur tiga lokasi** di gapura, Toko Umi, dan [terminal](https://nyatnyono-world.pages.dev/#terminal). Gunakan satu ponsel Android dan satu laptop. Catat perangkat, browser, jaringan, waktu sampai avatar bisa digerakkan, transfer data, dan FPS selama 60 detik. Ulangi dengan cache hangat.
- [ ] **Kurangi beban awal** berdasarkan hasil pengukuran. Coba memuat model kendaraan saat diperlukan atau mengecilkan tekstur terbesar. Bandingkan sebelum dan sesudah pada perangkat yang sama. Target awal yang diusulkan adalah median 30 FPS di terminal pada ponsel uji.
- [ ] **Periksa lima ruas perjalanan** pada tabel di bawah. Lampirkan bukti per ruas dan tandai bagian yang belum bisa dipastikan.
- [ ] **Uji ulang sebelum rilis**. Pastikan empat halaman bisa dibuka, kamera kabin berfungsi, penumpang menunggu kendaraan berhenti, dan motor bisa dinaiki kembali setelah jatuh.

| Ruas yang perlu diuji ulang | Patokan pemeriksaan | Bukti terbaru |
| --- | --- | --- |
| Gapura utama ke Kantor Desa | Urutan simpang dan SM Mart | Belum dicatat |
| Kantor Desa ke makam | Jalan utama dekat Toko Umi, masjid dan akses tangga | Belum dicatat |
| Makam ke sendang | Jalur pejalan kaki, anak tangga dan pintu masuk | Belum dicatat |
| Sendang ke Kantor Desa | Arah pulang, elevasi dan kendaraan tersangkut | Belum dicatat |
| Kantor Desa ke terminal | Cabang menuju parkir resmi bus dan ruang putar | Belum dicatat |

**Tahap ini selesai** ketika laporan pengukuran tersedia, hasil optimasi bisa diulang, kelima ruas punya catatan uji, dan tidak ada kendala yang menghalangi pemain menyelesaikan perjalanan.

## Tahap 5 · Peta yang diperbarui warga

Tujuan pertama adalah menguji satu koreksi dari awal sampai terbit menggunakan data fiktif.

- [ ] Buat formulir koreksi lokasi atau bentuk bangunan dengan pratinjau di peta.
- [ ] Pisahkan data kontak privat dari bagian yang boleh terlihat di peta publik.
- [ ] Sediakan antrean pengelola dengan pilihan setujui, minta revisi, tolak, dan batalkan publikasi.
- [ ] Uji dengan dua perangkat. Pengajuan yang tertunda atau ditolak harus tetap tersembunyi dari pemain lain.

**Tahap ini selesai** ketika koreksi yang disetujui muncul di perangkat kedua, dapat dibatalkan, dan tidak membocorkan identitas atau alamat pribadi pengaju.

## Tahap 6 · Uji multiplayer

- [ ] Mulai dari satu ruang di Balai Desa dengan dua avatar yang saling melihat gerak dan sapaan.
- [ ] Uji koneksi terputus dan masuk kembali tanpa menggandakan avatar.
- [ ] Ukur latensi dan biaya per sesi sebelum menambahkan kendaraan bersama. Tetap sediakan mode pemain tunggal.

## Pilih kontribusi pertama

**Kenal Nyatnyono?** Pilih satu simpang dari tabel rute. [Buka issue](https://github.com/faisalekasyahputra/nyatnyono-world/issues/new) dengan titik awal, arah perjalanan, patokan umum, kondisi di game, dan koreksi yang kamu usulkan. Hindari alamat pribadi dan foto orang tanpa izin.

**Suka menguji game?** Coba terminal di ponsel. Jika penghitung FPS belum tersedia, cukup laporkan tipe perangkat, browser, waktu muat, dan langkah yang membuat game tersendat.

**Ingin mengubah kode?** Ikuti [panduan kontribusi](CONTRIBUTING.md). Mulai dari satu tugas kecil. Untuk build web, jalankan `npm run build:pages` lalu `node qa/pages.mjs`. Untuk fisika, gunakan `node qa/push.mjs` dan `node qa/tumble.mjs`.

Saat tugas selesai, centang butir terkait dan tautkan PR atau laporan uji di dokumen ini. Ubah status menjadi **tersedia** setelah hasilnya bisa dicoba di versi yang dituju.
