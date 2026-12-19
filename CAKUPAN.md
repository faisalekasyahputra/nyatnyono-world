# Cakupan pemeriksaan jalan Nyatnyono

Peta permainan memuat **587 ruas** sepanjang 89,86 km. Sebagian ruas berlanjut ke luar batas permainan. Panjang diukur mengikuti garis tengah OpenStreetMap pada bidang mendatar.

Pemeriksaan menggabungkan 519 catatan dari 492 panorama unik dengan geometri tiap ruas. Sebanyak 81 ruas sudah dekat dengan kamera pada pemeriksaan awal. Tim meminta panorama di 506 dari 506 ruas sisanya, menggunakan titik tengah segmen lurus terpanjang sebagai acuan pencarian.

| Hasil berdasarkan jarak terdekat ke garis jalan | Ruas |
| --- | ---: |
| Setidaknya satu posisi kamera dalam 12 m | 440 |
| Tidak ada kamera dalam 12 m, pencarian tidak menampilkan panorama | 81 |
| Tidak ada kamera dalam 12 m, pencarian mengarah ke tempat lain | 66 |
| Belum ada hasil | 0 |

Satu kamera di persimpangan bisa berdekatan dengan beberapa ruas. Jarak 12 m hanya membantu mencari referensi. Satu panorama dapat dilihat dari beberapa arah. Arah kamera, perubahan kondisi sejak foto diambil, serta bangunan yang menutupi pandangan membatasi apa yang dapat dipastikan. Foto kontribusi pengguna dapat muncul dalam hasil.

## Membandingkan dengan permainan

- [Survei jalan di World](World.html#survei) membuka peta interaktif. Pilih **Perlu foto** untuk melihat ruas yang belum punya panorama dekat, lalu pilih garis jingga untuk menelusuri titik pencarian.
- [Survei per ruas](Survei-ruas.csv) membedakan kamera terdekat dan hasil permintaan Street View. Kolom jarak memakai meter. Tautan titik permintaan berlaku untuk kelompok yang ditelusuri setelah pemeriksaan awal.
- [Panorama](Panorama.csv) memuat posisi kamera, arah dalam derajat searah jarum jam dari utara, tautan dan catatan visual. [Catatan perjalanan](SURVEI-RUTE.md) merangkum jalur utama.
- [Daftar titik jalan](Survei-jalan.csv) memuat 7.447 tautan pencarian dengan jarak antartitik maksimal 25 m. Itu adalah daftar titik untuk penelusuran lanjutan. Catatan hanya disematkan ke satu sampel terdekat per kamera dalam radius 12 m, maksimal satu catatan per sampel.

## Pengujian di dunia 3D

Garis tengah jalan diuji setiap maksimal 0,5 m. Ada 163.589 titik bebas, 0 titik terhalang objek statis dan 19.374 titik di luar dunia permainan. Tes ini tidak mengukur lebar kendaraan, ruang belok atau lalu lintas.

Sumber geometri © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Acuan visual melalui [Google Street View](https://www.google.com/maps/).
