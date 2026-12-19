# Terminal bus peziarah Nyatnyono

Rute berakhir di [Parkir Resmi Bis Peziaroh Waliyulloh Hasan Munadi](https://www.google.com/maps/search/?api=1&query=-7.1479999%2C110.3857457), di utara Kantor Desa. Pin berada sekitar 11,8 m dari titik masuk jika diukur lurus.

## Tapak dan elevasi

[Poligon parkir OpenStreetMap](https://www.openstreetmap.org/way/1396544933) dalam salinan peta proyek memiliki luas sekitar **1.972 m²**. Bentang maksimum sejajar [jalan masuk](https://www.openstreetmap.org/way/623697088) sekitar 84,5 m dan bentang melintang sekitar 30 m. Bentuk lahan tidak beraturan. Luas ini mencakup ruang manuver kendaraan dan tepi area parkir.

| Titik | Lintang | Bujur | Elevasi DEM lokal (m dpl) |
| --- | ---: | ---: | ---: |
| Pin terminal | -7.1479999 | 110.3857457 | 501,1 |
| Tepi utara | -7.1475299 | 110.3852834 | 500,0 |
| Tepi timur | -7.1479377 | 110.3858357 | 502,0 |
| Tepi selatan | -7.1481240 | 110.3856537 | 501,6 |
| Tepi barat | -7.1475968 | 110.3851395 | 502,0 |
| Simpang akses | -7.1480010 | 110.3858529 | 502,1 |

Elevasi merupakan interpolasi bilinear data [Mapzen Terrain Tiles, Skadi S08E110](https://registry.opendata.aws/terrain-tiles/) dengan jarak sampel sekitar 30 m. Desimal menunjukkan hasil hitung. Ketelitian vertikal hingga desimeter tidak dapat disimpulkan dari data ini. Dalam simulasi, pelataran di sekitar pin diratakan pada 500,5 m dpl agar roda kendaraan menyentuh permukaan. Bidang parkir kecil di seberang akses dibuat sekitar 0,83 m lebih tinggi. Beda tinggi ini perkiraan visual.

Sebagai pembanding, [hasil kueri Open-Meteo](https://api.open-meteo.com/v1/elevation?latitude=-7.1479999,-7.1475299,-7.1479377,-7.148124,-7.1475968&longitude=110.3857457,110.3852834,110.3858357,110.3856537,110.3851395) menunjukkan 507 m pada pin dan 495–507 m di keempat tepi. [Copernicus GLO-90 melalui Open-Meteo](https://open-meteo.com/en/docs/elevation-api) memiliki piksel 90 m, lebih lebar daripada tapak. Data ini terlalu kasar untuk menentukan kemiringan aspal atau tinggi trotoar. Pengukuran langsung diperlukan untuk detail tersebut.

## Pengamatan keramaian

Pada [panorama Google Street View Januari 2025](https://www.google.com/maps/@?api=1&map_action=pano&pano=RPi27Wmup5SAq-KEVQBtLw&heading=304), pandangan utama mengarah ke 304° dari titik `-7.1480513, 110.3858334`. Dua sudut pembanding berada di `-7.1479232, 110.3858736` dan `-7.1481289, 110.3858809`.

Dari ketiga sudut itu terlihat sedikitnya empat bus di pelataran, satu biru muda dan tiga hitam krem. Satu bus hijau terlihat di seberang jalan akses. Terlihat pula sedikitnya empat mobil omprengan dan sekitar 20 orang atau lebih. Kendaraan dan orang yang saling menutupi membuat hitungan ini bersifat perkiraan sesaat.

[Jatengnews, 11 Mei 2025](https://www.jatengnews.id/2025/05/11/wisata-religi-nyatnyono-dan-kepercayaan-air-sendang-kalimah-toyyibah/) mengutip narasumber setempat yang memperkirakan sekitar 150 bus rombongan per bulan saat sepi. Kunjungan meningkat pada bulan Maulid dan Suro. [Kajian Unissula 2025, tabel 4.11](https://repository.unissula.ac.id/43472/1/Perencanaan%20Wilayah%20dan%20Kota_31201900013_fullpdf.pdf#page=82) melaporkan 674 pengunjung per hari di seluruh kawasan wisata dan menghitung kebutuhan parkir lima bus. Angka bulanan, pengamatan harian, dan perkiraan kebutuhan parkir tersebut tidak menunjukkan jumlah kendaraan yang berada di terminal saat ini.

## Membandingkan tiga suasana

Di **Jelajah**, pilih **Suasana terminal** untuk berganti suasana. Peta atau World akan dimuat ulang di terminal. Mode **Ramai** aktif saat tautan tidak menentukan suasana.

| Simulasi | Bus di dalam | Bus seberang jalan | Omprengan | Peziarah dan warga |
| --- | ---: | ---: | ---: | ---: |
| [Sepi](index.html?suasana=sepi#terminal) | 2 | 0 | 2 | 8 |
| [Foto 2025](index.html?suasana=foto#terminal) | 4 | 1 | 5 | 29 |
| [Ramai](index.html?suasana=ramai#terminal) | 8 | 1 | 6 | 45 |

Kamera peta ditempatkan di koordinat panorama dan menghadap 303,87°. Dalam World, avatar mulai di pin tempat parkir. Selisih posisi kedua sudut pandang sekitar 11 m. Pergeseran bus, jumlah kendaraan, ukuran warung, pilihan warna dan keramaian merupakan rekonstruksi. Mode **Foto 2025** memakai jumlah bus yang terlihat di panorama sebagai acuan. Tidak tersedia penghitungan langsung pengunjung, pengukuran lapangan atau persentase kecocokan seluruh bangunan.

## Kendaraan

Model yang terpasang berasal dari [Pack Traffic BUSSID Part 2 karya asian3dmodel](https://sketchfab.com/3d-models/pack-traffic-bussid-part-2-6a55c5170f6c4cafbdad2a042aeef4fd) yang diberikan pengguna. Detail perubahan ada di [kredit](LICENSES.txt). Dua kandidat alternatif yang sempat ditinjau adalah [Temsa TS35 gaya PS1](https://sketchfab.com/3d-models/temsa-ts-35-bus-low-poly-ps1-style-e829d7a77076466d8e824b800cb64359) dan [Hyundai Aero Space](https://sketchfab.com/3d-models/1998-hyundai-aero-space-coach-bus-b51273fe6c19486eb71e95bc9c5c7032). Keduanya tidak diimpor.

Enam varian bus pariwisata mengisi parkiran. Armada jalan utama memakai dua truk tangki, tiga truk bak dan satu tronton per arah. Kecepatan sekitar 24 km/jam dan jarak antartruk merupakan pengaturan permainan. Di peta 3D, kendaraan dapat disembunyikan saat terlalu dekat dengan kamera. Di World, pengemudi truk melambat di dekat pejalan kaki. Kendaraan yang berhenti bisa diambil alih. Semua varian BUSSID, termasuk TransJakarta dan kontainer, bisa dikendarai dari garasi. Posisi parkir dan jarak kendaraan merupakan perkiraan permainan.

## Mengulang pengukuran

Di folder sumber proyek, jalankan `node qa/terminal-metrics.mjs`. Skrip membaca `src/map.json` dan `qa/S08E110.hgt.gz` secara lokal untuk menghitung luas, bentang, jarak lurus, dan tabel elevasi. Data peta © [kontributor OpenStreetMap](https://www.openstreetmap.org/copyright).
