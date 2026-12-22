# Pagi di Toko Umi

Jalankan `npm run build`, lalu `npm start` dan buka [World](http://127.0.0.1:4318/). Permainan baru dimulai pukul 05.40 WIB di rumah Toko Umi. Interior terpisah dari peta luar agar bentuk toko manual dan batas tabrakan jalan tetap sama.

[Lihat adegan bangun tidur](http://127.0.0.1:4318/World.html#bangun-tidur) untuk mencoba animasi tanpa menimpa progres permainan utama.

1. Tekan E atau ketuk **Bangun pagi** untuk mengaktifkan audio. Pemain membuka mata, duduk, meregangkan tangan dan turun dari kasur. Tekan E saat animasi berlangsung untuk melewatinya. Jika pengaturan perangkat mengurangi gerakan, pemain langsung berdiri. WASD atau joystick menggerakkan pemain. Seret layar untuk menoleh. Gunakan E setelah berdiri untuk langsung ke garasi atau berjalan melalui ruang tamu.
2. Pilih **Ambil Honda BeAT**. Ikuti rute kuning ke warung di terminal. W untuk gas, A dan D untuk berbelok, Spasi untuk rem, E untuk turun. Bagian terakhir boleh ditempuh dengan berjalan kaki.
3. Dekati meja warung, tekan E dan beli nasi kuning serta teh seharga Rp8.000. Jika uang kurang, biaya dipotong dari ongkos pertama.
4. Tekan E lagi dan terima permintaan peziarah. Motor berangkat dari dekat warung dengan satu penumpang. Tekan C untuk melihat penumpang. Berhenti di jalan dalam radius 19 meter dari Masjid Subulussalam untuk menerima Rp25.000. Perjalanan perlu mencakup setidaknya 100 meter berkendara. Jika turun terlalu awal atau pindah lokasi lewat menu, jemput lagi di terminal tanpa membayar sarapan dua kali.
5. Pilih **Warga → Rumah Toko Umi** untuk melihat rute pulang. Naiki tangga teras dan tekan **E** tepat di depan pintu. Setelah pengantaran selesai, tidur untuk mengulang kegiatan pada hari berikutnya.

## Waktu, penyimpanan dan grafis

Satu hari penuh memerlukan sekitar 48 menit bermain. Dialog dan tab tersembunyi menjeda simulasi. Jam mengatur posisi matahari, kabut, pencahayaan rumah, aktivitas warga dan suara alam.

Warga yang terlihat berjalan mengikuti jarak tempuh nyata dengan kecepatan dasar 1,15–1,44 m/detik. Saat disapa mereka berhenti sebentar. Jika perjalanan panjang harus dipadatkan agar muat dalam satu hari, gerakan warga di layar tetap mengikuti kecepatan berjalan. Akibatnya warga yang terus diikuti dapat tiba sedikit lebih lambat dari jadwal.

Tekan **Esc** untuk jeda dan membuka **Pengaturan**: kualitas grafis, bayangan, rumput, bidang pandang, volume suara, kecepatan kamera, kepadatan lalu lintas dan warga, serta daftar tombol. Di ponsel, ketuk jam lalu pilih **Pengaturan**. Jika tersangkut, pilih **Kembali ke jalan terdekat**. Ketuk jam atau tekan J untuk melihat tugas dan menyimpan manual. Mode Otomatis menyesuaikan bayangan, lalu resolusi, dengan laju bingkai. Hemat menurunkan resolusi dan mematikan bayangan dinamis. Tinggi memakai resolusi penuh sesuai batas render. Di rumah, hanya interior yang digambar.

Game menyimpan satu progres lokal setiap lima detik bermain, saat berganti tahap, ketika halaman disembunyikan dan saat keluar. Kunci `nyatnyono-perjalanan-v1` memuat posisi, ruangan, waktu, kendaraan, parkir motor, rute, tahap, jarak antar, dan utang makan. Pengaturan tersimpan terpisah di `nyatnyono-setelan-v1`. Saldo dan tas menggunakan `nw-belanja-1` milik SM Mart. Muat ulang pada peramban dan alamat yang sama untuk melanjutkan. Progres tidak dikirim ke server. URL tanpa fragmen dan `#rumah-umi` memakai progres utama. Tautan lokasi lain membuka mode kunjungan dan tidak menimpa progres cerita.

## Aset dan verifikasi

[Interior](../src/materials/rumah-umi.jpg) menggunakan satu atlas JPEG dari ImageGen bawaan. [Detail rumah dan warung](rumah.md) menjelaskan atlas eksterior. Venice Studio menghasilkan empat rekaman Sonilo V1.1 Sound Effects dengan durasi nominal delapan detik per rekaman. MP3 mono tertanam dalam HTML lewat pemuat biner. Kokok diputar sesekali saat subuh, suara burung dan jangkrik bergantian mengikuti cahaya, dan laju klip mesin mengikuti kecepatan motor. Pengaturan suara benturan lama tetap terpisah.

Jalankan `node qa/perjalanan.mjs` dengan Chrome terpasang. Pengujian memakai profil sementara, menekan tombol interaksi, memeriksa Web Audio, memuat ulang di rumah dan saat membonceng, memeriksa saldo serta pergantian hari. Perpindahan antarlokasi dan sebagian jarak disimulasikan oleh berkas pengujian. Kode pengujian tidak masuk ke dalam build game.

Jalankan `node qa/bangun.mjs` untuk memeriksa gerakan, pergantian kamera, opsi lewati dan keamanan progres saat menggunakan pratinjau. Opsi `--movie` membutuhkan FFmpeg dan menyimpan video pratinjau di `qa/Bangun-di-Toko-Umi.mp4`. Audio pratinjau mencampur klip ayam dan burung dari game.

### Prompt tekstur interior

```text
Produce a square 1:1 diffuse UV texture atlas for a playable authentic Central Java Indonesian home in a 2005 PS2 RenderWare game. Beautiful richly hand-painted photo-sourced old game textures. Realistic wear but cosy, bright, very tidy, cared for. Warm teak, jade, mustard, cream palette. No render of room or furniture scene. Exactly four equal columns, four equal rows covering entire canvas. Sixteen equal square patches beside each other, perfect straight boundaries at 25,50,75 percent horizontally and vertically. Zero gaps, no labels, no separating lines, no text or logos. Orthographic, planar, flat front-facing full bleed materials in even light. 
Row 1: cream glossy ceramic Indonesian floor tiles thin grout 4 by 4 | warm pale vanilla slightly aged plaster wall | dark polished teak wood vertical grain | teal green painted wooden slats.
Row 2: vivid indigo cream and brown intricate Indonesian batik parang repeating bedspread cloth | warm ochre and deep red woven Javanese carpet with ornate floral medallion border | neatly pleated long off white lace curtains floral details | woven honey rattan chair caning.
Row 3: closed traditional Indonesian carved teak double door golden latch full square | old Indonesian wood framed casement window with warm dawn glowing golden sky and leafy banana palms outdoors seen behind dark wooden mullions | oil painting of central Java tiered green rice fields, banana trees, misty double volcanoes and sunrise, filling square | front-facing shelves in an Indonesian grocery store full of neat rows of colorful packets, cans and noodles.
Row 4: finely carved floral ornamental jepara carved teak frieze on dark wood | glossy pale green vintage floral ceramic kitchen tiles | emerald-green floral upholstery with subtle botanical pattern | brown woven bamboo gedek wall texture. 
Make exactly 16 equal-size tiles. No people. No perspective.
```
