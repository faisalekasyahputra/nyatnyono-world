# Panduan peta Desa Nyatnyono 3D

[Petunjuk instalasi](README.md#cara-menjalankan-game) · Jalankan server lokal sebelum membuka tautan tur di bawah ini.

**Nyatnyono World** · [SM Mart](http://127.0.0.1:4318/World.html#sm-mart) · [Survei jalan](http://127.0.0.1:4318/World.html#survei) · [Terminal](http://127.0.0.1:4318/World.html#terminal) · [Panduan kontrol](PANDUAN-WORLD.md)

Tekan **T** atau ketuk **Motor** saat berjalan untuk naik motor terdekat atau memanggil BeAT. Gunakan **E** untuk naik atau mengambil alih kendaraan, **V** untuk kamera pengemudi dan **C** untuk melihat penumpang. Gunakan **B** untuk memilih motor, L300, bus atau truk. Di SM Mart, masuk melalui pintu tengah dan tekan **E** untuk berbelanja menggunakan saldo permainan.

[Survei jalur utama](SURVEI-RUTE.md) dan [inventaris jalan](Survei-ruas.csv) membedakan pemeriksaan visual dari data peta. Tautan [Google Street View](https://maps.google.com/) memerlukan koneksi internet.

Di [Nyatnyono World](http://127.0.0.1:4318/World.html#balai-desa), tekan M untuk [peta dan rute](http://127.0.0.1:4318/World.html#rute), V untuk kamera, dan F untuk layar penuh. Tekan Spasi untuk melompat saat berjalan atau mengerem saat berkendara. Coba [hutan pesisir](http://127.0.0.1:4318/World.html#hutan) dan [tebing laut](http://127.0.0.1:4318/World.html#laut) di batas dunia simulasi.

Untuk avatar bebas, Kantor Desa, Toko Umi dan pendaftaran rumah, jalankan **Mulai Nyatnyono World.cmd**. Baca [Panduan World](PANDUAN-WORLD.md) untuk kontrol, persetujuan dan penyimpanan.

Buka **index.html** di browser dengan WebGL 2. Jika memakai ZIP, ekstrak seluruh isinya terlebih dahulu. Peta dan ilustrasi bisa dijalankan tanpa server atau koneksi internet. Tautan ke sumber eksternal memerlukan koneksi internet.

## Pertama kali masuk

Di [layar pembuka](http://127.0.0.1:4318/index.html#selamat-datang), pilih **Mulai jalan** untuk berangkat dari gapura utama, **Pilih tujuan** untuk langsung menuju lokasi, atau **Peta desa** untuk melihat seluruh kawasan. Tekan tombol panah untuk berpindah pilihan, Enter untuk memilih dan Esc untuk melewati pembuka. Buka kembali lewat **Jelajah**, lalu **Layar pembuka**.

- **Tujuan** atau M membuka tiga kategori. **Situs** memuat tempat ziarah, kantor, terminal dan kawasan Toko Umi. **Dusun** berisi 13 dusun. **Sekitar** berisi empat permukiman lain. Lokasi permukiman mengikuti titik perkiraan OpenStreetMap.
- **Jelajah** berisi tur, mode jalan kaki, peta, ilustrasi, Garasi 3D dan akses ke Nyatnyono World. **Gapura utama** berada di jalan masuk desa. **Gapura peziarah** ada di kategori **Situs**, dekat masjid.
- **Setelan** berisi pengaturan tampilan, suara, pencarian koordinat dan informasi peta.

## Jalan kaki dari gapura

1. Pilih **Jelajah**, **Gapura utama**, lalu **Mulai jalan**. Untuk mulai dari masjid, pilih **Masjid Subulussalam** di **Tujuan**, lalu buka **Jelajah** dan pilih **Jalan kaki**.
2. Tahan W atau panah atas untuk maju dan S atau panah bawah untuk mundur. A dan D menggeser posisi sedikit ke kiri dan kanan. Di layar sentuh, tahan tombol **Maju** atau **Mundur**. Seret untuk menoleh. Tekan R atau ketuk dua kali untuk kembali menghadap jalan.
3. Pilih **Otomatis** dan tekan **1×** untuk mengganti kecepatan hingga 16×. Tur berhenti di kantor desa, masjid, makam, sendang, kantor desa lagi dan terminal. Di tiga situs ziarah, pilih **Masuk** untuk melihat interior dan **Keluar** untuk kembali ke jalur. Pilih **Otomatis** untuk melanjutkan atau **Peta** untuk mengakhiri perjalanan.
4. Buka **Rute** untuk memilih ruas dan titik keberangkatan, termasuk simpang dan tangga. Pilih **Bandingkan di Google Maps** untuk memeriksa ruas tersebut. **Street View** memakai koordinat dan arah pandang saat ini. Ketersediaan panorama berbeda antarjalan.

Geser pengatur jarak atau pilih nama perhentian untuk berpindah. Peta kecil menghadap utara. Penghitung menunjukkan jarak pada ruas aktif dan kembali ke nol setiap berganti ruas. Memilih lokasi lewat **Tujuan** mengakhiri mode jalan kaki.

Pintasan untuk [berangkat dari gapura](http://127.0.0.1:4318/index.html#gapura), [mulai di Toko Umi](http://127.0.0.1:4318/index.html#dari-toko-umi), [mulai di masjid](http://127.0.0.1:4318/index.html#jalan-kaki) atau [berjalan dari kantor ke terminal](http://127.0.0.1:4318/index.html#ke-terminal).

## Rute dan jarak

Buka **Jelajah**, lalu [Rute lengkap](http://127.0.0.1:4318/index.html#rute). Panjang lima ruas sekitar **4,26 km** dari depan gapura hingga titik parkir bus. Angka per ruas dan jarak kumulatif dibulatkan secara terpisah.

| Ruas | Dari dan ke | Jarak | Kumulatif | Patokan |
| --- | --- | ---: | ---: | --- |
| 1 | Gapura utama ke Kantor Desa | 2.666 m | 2.666 m | Jl. Yos Sudarso dan Jl. Hasan Munadi |
| 2 | Kantor Desa ke makam | 418 m | 3.084 m | Lurus setelah Toko Umi, belok kiri di simpang masjid, lewat gapura peziarah, Jl. Buntu dan tangga |
| 3 | Makam ke sendang | 506 m | 3.589 m | Turun ke simpang masjid, lanjut ke Jl. Hasan Munadi dan Gang Mawar |
| 4 | Sendang ke Kantor Desa | 498 m | 4.087 m | Keluar Gang Mawar dan tetap di jalan utama saat melewati simpang masjid |
| 5 | Kantor Desa ke terminal bus | 174 m | 4.261 m | Belok kiri sekitar 67 m dari kantor, masuk area parkir sekitar meter ke-159 |

Titik akhir mengikuti [pin Parkir Resmi Bis Peziaroh Waliyulloh Hasan Munadi](https://www.google.com/maps/search/?api=1&query=-7.1479999,110.3857457) di utara kantor. Jalur mengikuti [jalan akses](https://www.openstreetmap.org/way/623697089) dan awal [jalur parkir](https://www.openstreetmap.org/way/623697088). Sambungan di dalam pelataran diperkirakan. Lihat [terminal di peta](http://127.0.0.1:4318/index.html#terminal), [catatan terminal](TERMINAL.md) dan [catatan warga dan peziarah](NPC-NYATNYONO.md).

### Acuan jalan dari gapura ke masjid

Jalur utama dari gapura melewati Toko Umi, terus mengikuti Jl. Hasan Munadi hingga simpang masjid, lalu berbelok kiri ke Masjid Subulussalam. [Bandingkan di Google Maps](https://www.google.com/maps/dir/?api=1&origin=-7.1342645,110.3981034&waypoints=-7.1387645,110.3921646%7C-7.1443188,110.3941928%7C-7.1489487,110.3844524&destination=Masjid+Subulussalam+Nyatnyono&travelmode=walking). Pilihan ini melintasi gapura ke arah barat daya. Google Maps juga dapat menawarkan jalur lain lewat Jl. Kyai Mojo Raya. Garis jalan dalam tur memakai titik ruas OpenStreetMap. Jarak berikut diukur mendatar mengikuti garis itu, termasuk sambungan yang diperkirakan.

| Jarak kumulatif model | Segmen atau belokan | Acuan |
| --- | --- | --- |
| 0 m | Jl. Yos Sudarso, sekitar 19 m sebelum gapura | [Panorama Februari 2025](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1342645,110.3981034&heading=224) dan [jembatan OSM](https://www.openstreetmap.org/way/1167760084) |
| 903 m | Lanjut ke Jl. Hasan Munadi | [Panorama jalan](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1387645,110.3921646&heading=150) |
| 1.595 m | Belok kanan mengikuti Jl. Hasan Munadi | [Panorama simpang](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1443188,110.3941928&heading=162) |
| 2.700 m | Tetap di Jl. Hasan Munadi setelah Toko Umi | [Panorama belokan](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1490413,110.3855367&heading=285) |
| 2.866 m | Belok kiri ke masjid dan makam | [Simpang masjid](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1490922,110.3840127&heading=231) |
| 2.920 m | Halaman Masjid Subulussalam | [Panorama masjid](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.149401,110.3836886&heading=173) |

Model menempuh sekitar 2,92 km ke masjid. Jarak mendatar keenam titik acuan ke garis model berkisar 0,9–6,2 m. Jarak ini hanya menguji titik-titik tersebut. Akses terakhir ke pelataran masih berupa perkiraan. Posisi pilar diperkirakan di sekitar tengah jembatan. Gapura utama memakai model Blender `project_gapura[1].blend` dari pengguna dengan tulisan yang dikoreksi menjadi **Desa Religi Nyatnyono**. Lihat juga [foto gapura](https://imgcdn.espos.id/@espos/images/2022/10/sendang-nyatnyono-semarang.jpg).

Dari masjid, model menempuh sekitar 164 m ke makam melalui [Jl. Buntu](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1499624,110.3826652&heading=8) dan tangga. Setelah turun, jalur kembali ke [simpang dekat masjid](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1490922,110.3840127&heading=320), lalu mengikuti Jl. Hasan Munadi dan [Gang Mawar](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1484768,110.382825&heading=260) ke sendang. Totalnya sekitar 670 m sejak masjid. [Rute jalan kaki Google Maps](https://www.google.com/maps/dir/?api=1&origin=Masjid+Subulussalam+Nyatnyono&waypoints=Makam+Waliyulloh+Hasan+Munadi+Nyatnyono&destination=Sendang+Kalimah+Toyyibah+Nyatnyono&travelmode=walking) sekitar 600 m dengan titik singgah di jalan. Model juga memasukkan akses pelataran, tiga ruas tangga dengan total 45 anak tangga ilustratif dan gang menuju loket. Jumlah anak tangga, ukuran gang, letak kios, rumah, pepohonan, kabel dan aktivitas peziarah belum diukur satu per satu.

## Menjelajah

- Di **Jelajah**, pilih **Tur Religi** untuk berpindah otomatis antara masjid, jalan menanjak, gapura peziarah, kompleks Makam Syekh Hasan Munadi, sendang dan peta desa.
- Di **Tujuan**, buka **Situs** lalu pilih masjid, makam atau sendang. Tekan **Masuk** untuk menjelajah interior atau **Kawasan** untuk melihat bangunan sekitar dari udara. **Depan** mengembalikan tampilan muka bangunan.
- Di dalam, pilih salah satu dari tiga sudut pandang. Seret untuk melihat sekeliling. Gunakan WASD atau tombol panah untuk berjalan, roda tetikus atau tombol + dan − untuk mengatur bidang pandang. Di ponsel, tahan tombol **Maju** atau **Mundur** untuk berjalan. Tekan **Keluar** atau Esc untuk kembali.
- Pilih **Jelajah** lalu **Peta desa** untuk melihat desa dari udara. Geser dengan satu jari atau tombol kiri tetikus. Pilih ulang lokasi di **Tujuan** untuk mengembalikan sudut kamera.
- Buka [Isometrik.html](http://127.0.0.1:4318/Isometrik.html) atau pilih **Isometrik** di **Jelajah** untuk melihat kawasan ziarah dari sudut tetap. Titik kuning menunjukkan jalur jalan kaki. [Lihat jalur utama menuju makam](http://127.0.0.1:4318/index.html#jalur-makam).
- Tombol **Street View** membuka panorama pembanding secara daring di Google Maps. Di makam, panorama memperlihatkan lingkungan jalan di samping kawasan. Di gapura peziarah, panorama dilihat dari arah masjid.
- Gunakan roda tetikus, gerakan cubit, atau tombol + dan − untuk mengubah skala. Seret dengan tombol kanan untuk mengubah sudut. Tombol panah juga dapat memutar dan memiringkan kamera.
- Di **Setelan**, pilih **Hadapkan ke utara** untuk meluruskan orientasi peta. Pilih **2D** untuk melihat dari atas atau **3D** untuk kembali ke perspektif miring.
- Di **Setelan**, pilih **Cari titik** dan tempel lintang, bujur dalam derajat desimal, misalnya `-7.150258, 110.384016`. Klik koordinat di tepi bawah untuk memeriksa pusat tampilan di OpenStreetMap.
- Di **Setelan**, buka **Pagi** untuk mencoba suasana sore dan malam. Tombol pengeras suara mengaktifkan suara alam sintetis.
- Di **Jelajah**, pilih **Ilustrasi desa** untuk mengunjungi masjid, kampung, sendang, dan sawah dalam adegan artistik terpisah. Seret untuk mengorbit. Untuk kembali, pilih **Jelajah** lalu **Peta 3D**.

## Keliling desa dengan kendaraan

Kendarai [L300 Starwagon](http://127.0.0.1:4318/World.html#naik-l300) atau [bus pariwisata](http://127.0.0.1:4318/World.html#naik-bus) di World. Tekan B untuk membuka garasi, V untuk kamera kabin, dan E untuk keluar atau masuk di pintu kanan. Tekan M dan pilih **Parkir** untuk melihat lokasi kendaraan. [Panduan sopir](PANDUAN-WORLD.md#mengemudikan-omprengan-dan-bus) memuat kontrol dan batas simulasi.

Langsung naik [Vespa](http://127.0.0.1:4318/World.html#naik-vespa) atau [BeAT merah](http://127.0.0.1:4318/World.html#naik-beat) dari jalan depan Balai Desa. Di World, buka **Jelajah** dan pilih **Pilih kendaraan** atau tekan **B**. Pilih motor lalu **Kendarai**. Gunakan W untuk gas, A dan D untuk belok, S untuk mundur, Spasi untuk rem, V untuk POV dan E untuk turun atau naik lagi. Lihat [panduan berkendara](PANDUAN-WORLD.md#mengendarai-motor) untuk kontrol sentuh.

## Garasi 3D

Di peta dan World, buka **Jelajah** lalu **Garasi 3D**. Pilih [Motor merah](http://127.0.0.1:4318/index.html#motor), [Vespa](http://127.0.0.1:4318/index.html#vespa), [L300 Starwagon](http://127.0.0.1:4318/index.html#l300) atau [BUSSID](http://127.0.0.1:4318/index.html#bus). Seret untuk memutar, cubit atau gulir untuk memperbesar. **Atur ulang** mengembalikan sudut awal. Tekan **Kembali** atau Esc untuk menutup garasi.

Omprengan bergaya Mitsubishi L300 Starwagon 2004 merupakan adaptasi artistik model 1993 karya kekis69. Motor merah dibuat dari acuan pengguna. Pilihan **BUSSID** di Garasi 3D menampilkan tujuh bus dan tujuh truk dari [paket asian3dmodel](https://sketchfab.com/3d-models/pack-traffic-bussid-part-2-6a55c5170f6c4cafbdad2a042aeef4fd). Vespa dari berkas pengguna juga diparkir di depan kios dekat omprengan pertama di terminal. Pilih kendaraan dari daftar atau gunakan kedua tombol di sampingnya. Enam model truk melintasi jalan utama dalam dua arah. Lihat [rincian terminal dan keramaian](TERMINAL.md). Logo utama memakai gambar Nyatnyono Berseri yang diberikan pengguna. Ikon tab dibuat ulang tanpa teks. Lihat [kredit dan lisensi](LICENSES.txt).

## Cakupan dan ketelitian

Peta berpusat di [simpul Nyatnyono](https://www.openstreetmap.org/node/10870179234) di Ungaran Barat. Ekstrak utama meliputi kawasan dari 110.369 hingga 110.399 BT dan 7.135 hingga 7.158 LS. Ekstrak tambahan di timur laut mencakup koridor masuk desa. Ekstrak ini tidak menetapkan batas administrasi. Jumlah objek berlaku untuk area ekstrak termasuk bagian permukiman tetangga.

Berkas map.json memuat 4.408 tapak bangunan, 695 ruas jalan atau jalur, 40 aliran air, 206 area, dan 17 titik permukiman. Data menggambarkan objek yang telah dipetakan. Lebar jalan utama dicatat per ruas beserta sumbernya di [docs/desa.md](docs/desa.md#jalan-utama). Lebar jalan lain, bentuk atap, tinggi bangunan, bahan, lampu jalan, vegetasi, kendaraan, dan penduduk bersifat ilustratif. Elevasi diinterpolasi pada permukaan segitiga dengan sampel berjarak sekitar 30 m. Ketepatan pada skala bidang tanah tidak dijamin.

Ilustrasi.html menggunakan komposisi rekaan. Letak Masjid Subulussalam dan Sendang Kalimah Toyyibah tidak dikonfirmasi oleh label dalam ekstrak. Inspirasi bersumber dari [Pariwisata Jawa Tengah](https://visitjawatengah.jatengprov.go.id/id/regency/kabupaten-semarang/destinasi-wisata/mengunjungi-wisata-religi-nyatnyono), [Pariwisata Kabupaten Semarang](https://kabsemarangtourism.id/home/detail/109), dan [Inibaru](https://inibaru.id/tradisinesia/masjid-subulussalam-dan-syiar-islam-di-punggung-gunung-ungaran).

## Wisata religi

| Lokasi | Acuan visual dan batas ketelitian |
| --- | --- |
| [Masjid Subulussalam](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.149401,110.3836886&heading=173) | Panorama Januari 2025 menunjukkan sisi utara, tangga kembar, teras kayu, jendela, menara persegi dan selasar. Dua menara dan bagian atas atap mengacu pada foto udara Desember 2024. Sisi yang tertutup dan ukuran bangunan diperkirakan. |
| [Jalan dan gapura](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.149401,110.3836886&heading=245) | Bentuk tanjakan, rumah bertingkat, dan gapura mengacu pada pandangan dari depan masjid. Jarak, detail per rumah dan posisi gapura merupakan perkiraan. |
| [Kompleks Makam Syekh Hasan Munadi](https://www.google.com/maps/search/?api=1&query=Makam+Waliyulloh+Hasan+Munadi+Nyatnyono) | Acuan mencakup foto area luar dan panorama jalan. Bentuk pendopo adalah interpretasi. Akses beratap dan serambi mengacu pada foto pengunjung. |
| [Sendang Kalimah Toyyibah](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.148764,110.3822907&heading=247) | Panorama Juli 2022 dan foto gerbang September 2026 memperlihatkan jalur kios, motor, anak tangga, dan loket. Bentuk sayap bangunan di belakang loket dan deretan kios diperkirakan. |

Titik wisata memakai skala meter dengan penyesuaian lokal pada permukaan lereng dan bangunan generik di sekelilingnya. Beberapa pelataran dan sambungan antarlokasi merupakan interpretasi untuk tampilan 3D. Gunakan peta resmi setempat untuk petunjuk perjalanan. Ilustrasi.html mempertahankan adegan konseptual versi pertama.

## Interior dan bangunan sekitar

Tiga ruang 3D terpisah menggunakan foto pengunjung Google Maps sebagai acuan visual. Foto dari tahun berbeda dapat memperlihatkan perubahan kondisi bangunan. Ukuran dan jarak di dalam, penempatan benda, motif hias, pencahayaan, serta hubungan antarbagian merupakan rekonstruksi tanpa pengukuran lapangan. Kamera berpindah langsung dari peta ke ruang yang dipilih. Suasana pagi, sore, dan malam berlaku pada peta luar.

- [Foto Masjid Subulussalam](https://www.google.com/maps/search/?api=1&query=Masjid+Subulussalam+Nyatnyono) dari April 2021, Mei 2022, September 2023 dan Juli 2024 memperlihatkan empat saka gelap, ukiran, tiang kayu, mimbar beratap, karpet bersaf, jendela berdaun kayu, serta rak buku. Ornamen bunga menggantikan tulisan yang tidak terbaca jelas.
- [Foto Makam Waliyulloh Hasan Munadi](https://www.google.com/maps/search/?api=1&query=Makam+Waliyulloh+Hasan+Munadi+Nyatnyono) dari Juni 2022 dan Maret 2026 memperlihatkan serambi dengan kisi kayu, lantai bermotif kayu, rangka cungkup, buku dan tirai hijau dengan lis emas. Ruang ziarah hanya ditampilkan sampai batas tirai.
- [Foto Sendang Kalimah Toyyibah](https://www.google.com/maps/search/?api=1&query=Sendang+Kalimah+Toyyibah+Nyatnyono) dari Maret 2022, Januari 2025 dan Juni 2026 memperlihatkan bak dengan pancuran dari dinding, tiang tengah hijau berlapis ubin, dinding batu bermotif nat putih, lorong dan prasasti. Jumlah serta aliran pancuran, teks prasasti yang disingkat dan tata letak lorong bersifat ilustratif.

Lima bangunan di lingkungan masjid dan makam diolah dari segi empat tapak OSM 1396579614, 1396579615, 1396579616, 1396579723, dan 1396579727. Model menyederhanakan sudut tapak. Rumah tambahan, sayap bangunan, selasar dan kios lain menggunakan perkiraan visual. Foto dan panorama Google Maps tidak dimasukkan ke berkas tur.

## Sumber dan lisensi

- Data peta © OpenStreetMap contributors, [Open Database License 1.0](https://www.openstreetmap.org/copyright). Data turunan OSM tersedia dalam map.json di bawah [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Unduhan pada 19 Desember 2026 dari [API OpenStreetMap](https://api.openstreetmap.org/api/0.6/map.json?bbox=110.369,-7.158,110.399,-7.135) dan [ekstrak timur laut](https://api.openstreetmap.org/api/0.6/map.json?bbox=110.3935,-7.1352,110.40035,-7.13175).
- Elevasi menggunakan [Mapzen Terrain Tiles di AWS Open Data](https://registry.opendata.aws/terrain-tiles/) yang diakses pada 19 Desember 2026, petak Skadi S08E110. Sumber elevasi mencakup SRTM NASA. Lihat [atribusi Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- Posisi perkiraan lokasi wisata dan bentuk visual mengacu pada pin Google Maps, Street View, dan foto pengunjung. Citra panorama tidak disalin ke dalam aplikasi. Pencarian koordinat diproses di perangkat.
- Tekstur [Poly Haven](https://polyhaven.com/license) berlisensi CC0. Materi yang dipakai meliputi asphalt_02, japanese_stone_wall, clay_roof_tiles, grey_plaster, wood_table, mossy_stone_wall, dan grass_ground.
- Three.js, Fraunces dan Plus Jakarta Sans menggunakan lisensi yang disertakan dalam LICENSES.txt.

## Proyek sumber

Dalam folder proyek, npm ci memasang pustaka. npm run build menghasilkan empat berkas HTML mandiri. npm test memeriksa antarmuka di Chrome lokal melalui Playwright. Perintah `node qa/rooms.mjs` memeriksa tiga interior dan tampilan kawasan di komputer dan simulasi ukuran layar ponsel. Perintah `node qa/distances.mjs` menguji sambungan jalur dan jarak ke enam koordinat panorama. Perintah `node qa/mainroute.mjs` dan `node qa/foot.mjs` menguji jalur masuk desa, jalur ziarah, tampilan isometrik serta pergantian mode. Data yang sudah diproses berada di src/map.json. Penyusunan ulang data dengan node qa/prepare.mjs menggunakan qa/area.json, qa/north.json dan qa/S08E110.hgt.gz. Kode memakai satuan meter, sumbu X ke timur, Y ke atas, Z ke selatan. X dan Z dihitung dari titik asal lat dan lon menggunakan faktor sx dan sz. Tinggi permukaan lokal memakai offset 547 m. Adegan ilustrasi menggunakan seed 4057 dan sistem koordinatnya sendiri.
