# Nyatnyono World

## Mulai di Windows

Ekstrak seluruh isi ZIP ke folder yang dapat ditulisi. Jalankan **Mulai Nyatnyono World.cmd**. Peluncur membutuhkan Node.js 22.20 atau yang lebih baru. Tur sudah dibangun sehingga tidak perlu memasang paket npm untuk memainkannya. Saat jendela server terbuka, biarkan tetap berjalan. Alamatnya [Nyatnyono World](http://127.0.0.1:4318/). Jika server sedang berjalan, peluncur langsung membuka halaman.

Pilihan lain dari folder proyek adalah `node server.mjs`. Tekan Ctrl+C di terminal yang menjalankan server untuk berhenti. Server hanya mendengarkan di komputer ini.

**World.html** yang dibuka sebagai berkas langsung memakai IndexedDB di profil browser, terpisah dari SQLite. Mode mandiri cocok untuk mencoba simulasi tanpa server. Pengajuan di mode ini tidak disinkronkan, tidak masuk antrean pengelola, dan dapat hilang jika data situs dibersihkan. Untuk menggunakan alur lengkap, pastikan sudut kanan bawah bertuliskan **SQLite lokal**.

## Bangun di rumah Toko Umi

Buka [permainan utama](http://127.0.0.1:4318/) untuk memulai atau melanjutkan progres di peramban yang sama. Tekan **E** atau ketuk **Bangun pagi** untuk mengaktifkan suara. Ambil BeAT di garasi, sarapan di warung terminal dan antar peziarah. Ketuk jam atau tekan **J** untuk melihat petunjuk tugas, menyimpan manual, mengatur grafis dan suara. Lihat [panduan perjalanan](docs/perjalanan.md) untuk alur lengkap.

## Mulai di gapura utama

Saat [layar pembuka](http://127.0.0.1:4318/#selamat-datang) tampil, pilih **Mulai jelajah** untuk berjalan dari gapura, **Pilih tujuan** untuk memilih lokasi awal atau **Balai Desa** untuk langsung ke kantor. Gunakan tombol panah dan Enter untuk memilih. Esc melewati pembuka dan menuju kantor. Untuk memutar ulang, buka **Jelajah** lalu **Layar pembuka**.

## Menjelajah dengan avatar

Gerakkan avatar dengan WASD, tombol arah, atau joystick. Tahan Shift atau aktifkan **Lari** untuk berlari. Tekan Spasi atau **Lompat** saat kaki menyentuh tanah. Saat berkendara, Spasi menjadi rem.

Suara langkah mengikuti pijakan kaki, kecepatan dan permukaan jalan. Saat melompat, langkah berhenti sampai terdengar bunyi mendarat. Atur **Pengaturan → Suara → Langkah kaki** untuk mengubah volumenya tanpa mematikan suara alam atau kendaraan.

Tekan **V** atau ketuk ikon kamera untuk beralih antara tampilan belakang, mata avatar, dekat bahu, dan pandangan jauh. Seret layar atau gunakan Q dan R untuk menoleh. Di desktop, klik dua kali pada dunia untuk mengarahkan kamera dengan mouse, lalu tekan Esc untuk melepasnya. Gulir untuk mengatur jarak kamera luar. Tekan **F** atau ikon layar penuh di pojok atas untuk beralih layar penuh jika peramban mendukungnya.

| Menu | Penggunaan |
| --- | --- |
| **Peta** atau M | Buka peta tanpa memindahkan avatar. Bisa juga mengetuk peta kecil. |
| **Tujuan** | Pilih **Situs** untuk ke kantor, terminal, gapura, Toko Umi atau tempat ziarah. Buka **Dusun** untuk 13 dusun desa dan **Sekitar** untuk empat permukiman lain. Batas bangunan dan elevasi bersifat perkiraan. |
| **Pengaturan** atau Esc | Jeda permainan, lalu atur grafis, suara, kontrol dan kepadatan lalu lintas. Tab **Tombol** memuat semua tombol. Pilih **Kembali ke jalan terdekat** jika avatar atau kendaraan tersangkut. |
| **Jelajah** | Pilih **Kamera** untuk beralih sudut pandang. Gunakan **Arah kamera** untuk berganti antara mengikuti gerak avatar dan kamera bebas. Menu ini juga memuat **Toko Umi**, **Peta 3D**, **Garasi 3D** dan **Layar pembuka**. Di sekitar kantor dan toko tersedia **Street View** untuk membandingkan dengan panorama Google secara daring. |
| **Warga** | Pilih **Avatar** untuk berganti warna pakaian, **Rumah saya** untuk melihat pengajuan atau **Tandai rumah di sini** saat berada di luar area kantor. |

Di [Toko Umi](http://127.0.0.1:4318/#toko-umi), pilih **Simpang**, **Teras**, **Samping** atau **Gang**. Gerakkan avatar untuk mengakhiri tampilan dari sudut terpilih.

## Rute bebas dan batas dunia

1. Buka [Peta Nyatnyono](World.html#rute). Cari situs atau dusun, pilih dari daftar, atau ketuk daratan untuk membuat penanda. Geser peta dan gunakan tombol pembesaran atau roda mouse. Ikon bidik memusatkan avatar. Ikon empat sudut di dalam peta menampilkan seluruh wilayah.
2. Pilih **Mulai rute**. Saat berjalan dengan kamera otomatis, pandangan awal mengikuti jalur. Ikuti chevron kuning, sisa jarak dan peta kecil. Bagian atas peta kecil mengikuti arah kamera dan huruf U menunjukkan utara. Peta besar selalu menghadap utara.
3. Rute dihitung ulang ketika menyimpang atau berganti kendaraan. Ruas putus-putus di akhir rute kendaraan perlu dilanjutkan dengan berjalan kaki. Turun dengan E. Ketuk petunjuk jarak atau tekan M untuk mengganti tujuan atau **Akhiri rute**. Rute selesai otomatis dalam radius 6 meter.
4. Jarak daftar dihitung lurus, sedangkan pratinjau memakai panjang jalur simulasi. Koneksi dari penanda bebas ke jalan terdekat bisa memotong bangunan atau vegetasi. Sesuaikan langkah di lapangan permainan.

Di luar cakupan peta permainan terdapat hutan selebar 100 m dan laut. Coba [Hutan pesisir](World.html#hutan) dan ikuti jalan setapak ke [Tebing laut](World.html#laut). Avatar dan kendaraan berhenti di tepi darat. Pesisir ini fiktif dan batas wilayah menggunakan cakupan registrasi proyek. Rumah hanya bisa didaftarkan di cakupan semula.

## Rute ziarah dan terminal

Untuk mengikuti jalur terpandu, buka **Jelajah**, pilih **Peta 3D**, lalu di menu **Jelajah** pada peta pilih [Rute lengkap](http://127.0.0.1:4318/index.html#rute). Lima ruas sepanjang sekitar 4,26 km melewati gapura utama, Kantor Desa, masjid, makam, sendang, Kantor Desa lagi dan terminal bus. Pilih titik keberangkatan, lalu tahan W untuk berjalan atau pilih **Otomatis**. Lihat [rincian rute dan jarak](PANDUAN-PETA.md#rute-dan-jarak).

Peta juga menyediakan tampilan isometrik, tur ziarah dan interior masjid, makam serta sendang. Pilih **Peta** untuk keluar dari rute, lalu **Jelajah** dan **Nyatnyono World** untuk kembali ke avatar di kantor. Pengajuan rumah hanya tampil di World.

Untuk langsung menuju [terminal bus di World](http://127.0.0.1:4318/#terminal), pilih **Tujuan**, buka **Situs** dan pilih **Terminal Bus Nyatnyono**. Lokasi ini mengikuti pin parkir resmi di utara kantor. Baca [catatan tapak terminal](TERMINAL.md) dan [catatan warga dan peziarah](NPC-NYATNYONO.md).

## Mengemudikan omprengan dan bus

Buka [L300 Starwagon](World.html#naik-l300) dekat Balai Desa atau [Bus Semangat Laju](World.html#naik-bus) di akses terminal. Dari dalam World, tekan **B** atau pilih **Jelajah**, **Pilih kendaraan**, lalu **L300** atau **BUSSID**. Pilih salah satu dari tujuh bus atau tujuh truk dan tekan **Kendarai**. Coba [truk tangki](World.html#naik-truck7) atau [truk kontainer](World.html#naik-truck13).

Garasi membawa avatar ke kendaraan. Mendekati pintu kanan kendaraan pemain dan menekan **E** juga memulai animasi masuk. Tunggu sampai pintu tertutup, lalu tekan **V** atau **Kabin** untuk melihat dari kursi sopir. Seret untuk menoleh. Spion kanan menampilkan kondisi di belakang secara berkala. Gunakan **V** atau **Ikuti** untuk melihat dari luar.

Kontrol gas, belok dan rem sama dengan motor. Bus lebih panjang dan butuh ruang lebih lebar saat membelok. Rute GPS kendaraan tidak memeriksa apakah bus muat di semua gang. Tekan **E** atau **Keluar** untuk mengerem, membuka pintu, turun, dan menutup pintu. Jika pintu terhalang, geser kendaraan ke tempat yang lapang.

Gunakan **M** lalu **Parkir** untuk mencari mobil, bus dan truk yang berhenti. Garasi menyediakan satu L300 dan satu slot BUSSID. Kendaraan di jalan dan terminal berdiri sendiri. Memuat ulang halaman mengembalikan semua kendaraan ke posisi awal.

### Ambil alih kendaraan dan lihat penumpang

- Dekati kendaraan parkir atau tunggu di tepi jalan utama hingga truk berhenti. Dekati pintu kanan dan tekan **E** atau ketuk **Rebut** jika ada pengemudi. Tunggu sampai pengemudi turun dan avatar masuk. Kendaraan tanpa pengemudi menampilkan **Naik**.
- Tekan **C** atau ketuk spidometer untuk melihat penumpang. Tekan lagi untuk kembali. Bus membawa 11 penumpang, L300 empat, truk satu. Motor berangkat sendiri. Sebelum naik, pilih **Jelajah › Motor · Sendiri** untuk mengaktifkan **Bonceng sekali**. Pilihan kembali ke sendiri setelah naik motor. Penumpang ini bagian dari simulasi.
- Beberapa motor di teras sempit dipindahkan ke tempat lapang di dekatnya saat dinaiki. Untuk bus yang menghadap kios, mundur terlebih dahulu.

## Belanja di SM Mart

Pilih **Tujuan**, **SM Mart** atau [langsung ke depan toko](World.html#sm-mart). Masuk melalui bukaan di tengah, tekan **E**, pilih barang lalu ketuk **Bayar**. Saldo awal Rp100.000 dan semua harga hanya berlaku dalam permainan. Lihat barang dan gunakan makanan atau minuman di **Warga**, **Tas bekal**. Saldo dan barang disimpan di browser pada alamat permainan yang sama. Tidak ada pembayaran nyata.

## Membandingkan jalan dengan Street View

Pilih **Jelajah**, **Survei jalan** atau [buka survei](World.html#survei). Di **Semua ruas**, pilih jalan lalu gunakan kedua chevron untuk melangkah sepanjang garis OpenStreetMap. **Google Street View** membuka panorama terdekat yang tersedia. **Kunjungi di World** membawa avatar ke titik itu jika dapat dipijak. **Panorama** menampilkan catatan dari sudut pandang yang telah diperiksa. **Perlu foto** menandai ruas tanpa kamera dalam radius 12 m dengan warna jingga. [Baca hasil pemeriksaan](CAKUPAN.md).

- [Daftar 587 ruas](Survei-ruas.csv) memuat status kedekatan panorama dan hasil uji garis tengah di permainan. Angka uji adalah jumlah sampel berjarak maksimal 0,5 m. Sebagian ruas berlanjut melewati batas permainan.
- [Penelusuran 7.447 titik](Survei-jalan.csv) berisi tautan permintaan Street View sepanjang ruas, sementara [daftar panorama](Panorama.csv) mencatat sudut yang sudah dilihat. Jarak dihitung dari proyeksi lokal. Panorama terdekat bisa berada di jalan lain.
- [Catatan jalur utama](SURVEI-RUTE.md) memisahkan rujukan visual dan perkiraan. Bentuk sebagian bangunan, pohon, marka, tata toko, elevasi serta ruang belok disesuaikan untuk permainan. Data dasar di map.json tetap utuh.

## Mengendarai motor

Saat berjalan kaki, ketuk **Motor** di samping **Lari** atau tekan **T**. Jika ada motor di dekat avatar, ia akan menaiki motor tersebut. Di tempat lain, BeAT merah dipanggil ke lokasi lapang di sekitar avatar. Gunakan **Peta**, lalu pilih **Parkir** untuk menemukan BeAT dan Vespa. Jika sedang mengemudi, tekan **E** untuk berhenti dan turun dulu.

Motor, mobil, bus dan truk saling menghalangi sesuai arah dan ukuran bodi. Saat menabrak, kendaraan berhenti. Lepas gas lalu tahan **S** atau tarik joystick ke belakang untuk mundur. Pengemudi lalu lintas mengerem jika jalan terhalang. Pejalan kaki di jalur ziarah dan terminal berusaha menepi. Kerasnya benturan bergantung pada kecepatan relatif dan sudut datang.

### Bergantian di jalan utama

Sopir truk memiliki kecepatan dan kesabaran masing-masing. Saat ada kendaraan diam di bahu atau di lajur, mereka merapat ke tengah dan lewat bergantian dengan arah lawan. Sopir dari arah berlawanan bisa menunggu sampai jalur bebas. Pesan singkat muncul di dekat pemain. Pengalaman menyalip dan kewaspadaan pejalan kaki dimuat lagi saat bermain berikutnya.

Banyak ruas jalan utama terlalu sempit untuk dua truk. Yang datang belakangan menunggu di luar ruas itu sampai lawannya lewat. Jika dua kendaraan tetap berhadapan, salah satunya mundur sampai ada ruang. Mobil dan motor warga mengikuti aturan yang sama.

### Petugas Linmas

Dua petugas Linmas berjaga di simpang balai desa dan simpang masjid. Saat antrean di dekat posnya lebih dari 12 detik, petugas mendatangi antrean, meniup peluit dan mempersilakan kedua arah lewat bergantian.

- **Kendaraan Anda menutup jalan**. Petugas menegur dahulu. Pindahkan dalam 15 detik, atau 25 detik jika Anda di dalam kendaraan. Setelah itu petugas memindahkannya ke tepi jalan.
- **Anda berdiri di jalur kendaraan**. Petugas meminta Anda minggir. Petugas tidak memindahkan avatar.

Sopir mengerem untuk warga yang ada di depannya. Kendaraan yang Anda kemudikan juga mengerem sendiri jika warga belum sempat menepi, saat maju maupun mundur. Avatar tidak dapat berjalan menembus warga, bangku, gerobak dan pagar tanaman.

### Menyapa warga

Dekati warga yang terjaga sampai tombol **Sapa** muncul. Tekan **G** atau ketuk tombol tersebut. Avatar dan warga bergantian bicara lewat teks. Animasi mulut mengikuti huruf dan jeda dialog tanpa suara. Wajah dapat terlihat tenang, senang, fokus, terkejut, cemas, atau lelah. Di pratinjau jadwal, sapaan tidak dicatat dalam ingatan permanen.

### Kabar warga dan ingatan NPC

Buka **Warga › Kabar warga**, cari nama, pekerjaan, atau tempat, lalu buka profil dan pilih **Kirim salam**. Profil menampilkan pekerjaan simulasi, sifat, jadwal WIB, 12 ingatan terbaru, dan tingkat keahlian. Jumlah pengalaman tetap dihitung setelah catatan lama keluar dari daftar. Nama dan kegiatan bersifat fiktif.

Setiap profil mempunyai satu rumah simulasi di bangunan peta dan tempat kerja. Nomor yang ditampilkan adalah ID bangunan OpenStreetMap. Penempatan penghuni dan pekerjaan bersifat fiktif. Tidak ada perubahan pada pendaftaran rumah warga.

- **Kunjungi rumah** membawa pemain ke luar rumah. Penghuni berangkat dan pulang melalui titik depan bangunan. Saat di rumah, NPC berada di luar tampilan jalan. Interior rumah pribadi tidak disimulasikan.
- **Temui sekarang** mengikuti jam simulasi. Pilih waktu di profil untuk melihat perjalanan kerja, belanja di Toko Umi atau SM Mart, ibadah di selasar Masjid Subulussalam, dan perjalanan pulang. Jadwal ibadah hanya untuk simulasi. Gunakan **Berikutnya** untuk berpindah tahap dan **Kembali ke game** untuk mengakhiri pratinjau.
- NPC yang berdekatan bisa menyapa dan menyimpan kenalan selama permainan berlangsung. Jadwal pratinjau tidak menambah pengalaman sosial. Penumpang yang ikut pemain mengikuti kendaraan selama perjalanan.
- Saat World ditutup, simulasi fisik berhenti. Posisi warga mengikuti jam permainan yang tersimpan. Riwayat interaksi dan jumlah giliran kerja tetap memakai waktu sebenarnya. Kendaraan lalu lintas berjalan dengan sistem terpisah. Layanan pemain tetap tersedia di luar jam kerja.

Gunakan profil browser dan alamat permainan yang sama. Database IndexedDB `nyatnyono-life` tersimpan otomatis di perangkat. Mode privat, membersihkan data situs, mengganti port, atau pindah dari server ke berkas HTML bisa membuat ingatan lama tidak tersedia. Database rumah SQLite tetap terpisah.

### Efek tabrakan di World

- **Motor**. Benturan langsung sekitar 32 km/jam terhadap penghalang diam bisa menjatuhkan pengendara dan pembonceng. Serempetan pada kecepatan yang sama bisa lebih ringan. Kamera berpindah ke luar dan kontrol berkendara berhenti selama sekitar empat detik. Setelah bangun, tekan **T** atau ketuk **Motor** untuk naik lagi.
- **L300, bus dan truk**. Panel berubah bentuk di sekitar titik benturan. Besar penyok mengikuti kekuatan benturan. Putar kamera untuk melihat kerusakan. Kendaraan menyimpan sampai tujuh penyok selama sesi bermain. Muat ulang halaman untuk kembali ke kondisi awal. Batas tabrakan tetap mengikuti ukuran asli kendaraan.
- **Bersenggolan**. Kendaraan yang bersentuhan selalu bisa menjauh atau menyusuri kendaraan lain. Jika terjepit dari depan dan belakang, tunggu lalu lintas bergerak atau pilih **Kembali ke jalan terdekat** di menu jeda.
- **Suara**. Benturan ringan dan keras terdengar berbeda. Saat motor rebah, bunyi bodi dan tubuh jatuh mengikuti waktu masing-masing menyentuh tanah. Bunyi gesekan mengikuti kendaraan yang terseret. Ban hanya berdecit saat mengerem keras atau menahan kemudi hampir penuh dalam belokan ekstrem pada kecepatan tinggi. Pilih **Jelajah → Suara benturan** untuk mengaktifkan atau mematikan efek, atau **Pengaturan → Suara → Benturan** untuk mengatur volumenya. Pilihan tersimpan di browser. Suara baru bisa diputar setelah kamu mengetuk layar atau menekan tombol.
- [Contoh BeAT menabrak L300](Tabrakan-BeAT.mp4) direkam dari simulasi dengan posisi awal yang disiapkan untuk pengujian.

Untuk langsung naik di Jl. Hasan Munadi dekat Toko Umi, buka [Vespa](World.html#naik-vespa) atau [Honda BeAT](World.html#naik-beat). Di lokasi lain, tekan **B** atau buka **Jelajah**, pilih **Pilih kendaraan**, pilih motor di garasi lalu **Kendarai**. Di area Balai Desa motor menunggu di tepi jalan depan pangkalan ojek, L300 di samping kantor, dan bus di pelataran terminal. Semuanya menghadap jalan yang kosong. Jika tempatnya terlalu sempit, berjalanlah ke area terbuka.

| Aksi | Keyboard | Layar sentuh |
| --- | --- | --- |
| Gas | W | Tahan Gas atau dorong joystick ke atas |
| Belok | A dan D | Geser joystick ke kiri atau kanan |
| Rem hingga berhenti | Spasi | Tahan Rem |
| Rem lalu mundur | Tahan S | Tarik joystick ke bawah |
| Ganti kamera | V | POV atau Ikuti |
| Menoleh | Seret layar | Seret area di luar joystick |
| Parkir dan turun | E | Turun |
| Naik lagi di dekat motor | E | Pilih nama motor di layar |

Motor melambat saat gas dilepas. Tombol **Turun** mengerem sebelum avatar menapak. Motor tetap di lokasi parkir selama sesi halaman itu. Pindah lokasi lewat **Tujuan** mengembalikan avatar ke mode jalan kaki. Memuat ulang halaman mengembalikan kedua motor ke titik awal. Batas kecepatan simulasi sekitar 40 km/jam untuk Vespa dan 50 km/jam untuk BeAT.

Roda, jarum spidometer, kemudi dan tangan bergerak saat berkendara. Posisi motor mengikuti kemiringan antara roda depan dan belakang. Sepatbor depan Vespa menyatu dengan bodi model. Benturan bangunan mengikuti batas perkiraan World. Peziarah tidak memiliki benturan fisik. Pengemudi NPC mengikuti jalur tetap dan bisa melambat di dekat avatar.

## Garasi 3D

Pilih **Jelajah** lalu **Garasi 3D** untuk memeriksa kendaraan. Tautan langsung saat server berjalan tersedia untuk [BeAT merah](http://127.0.0.1:4318/#motor), [Vespa](http://127.0.0.1:4318/#vespa), [L300 Starwagon](http://127.0.0.1:4318/#l300) dan [Bus wisata](http://127.0.0.1:4318/#bus). Seret untuk memutar dan cubit atau gulir untuk memperbesar. **Atur ulang** mengembalikan sudut awal. Pilih **Kembali** atau tekan Esc untuk menutup garasi.

## Pengajuan rumah

1. Berjalan ke sekitar rumah, buka **Warga** dan pilih **Tandai rumah di sini**. Peta menunjukkan jalan ke Balai Desa. Berdiri tepat di depan pintu tengah, tekan **E** untuk masuk, lalu tekan **E** di depan loket untuk mengisi formulir. Pilihan **Warga › Rumah saya › Ke loket Balai Desa** juga menunjukkan rute.
2. Di dekat petugas pilih **Daftarkan rumah**. Geser atau klik peta hingga pin menunjuk ke bangunan. Gunakan tombol + dan − atau masukkan lintang dan bujur. Lengkapi alamat, dusun, RT, RW, warna, dan jumlah lantai.
3. Setelah memeriksa izin dan lokasi, pilih **Ajukan rumah**. Pin kuning menandakan pengajuan yang menunggu keputusan. Di **Warga**, pilih **Rumah saya** untuk melihat status dan **Lihat di desa** untuk mengunjungi titik. Untuk memperbaiki data, hapus pengajuan sendiri lalu ajukan kembali. Penghapusan memerlukan dua ketukan.
4. Model rumah perkiraan muncul di lahan yang cukup lapang. Di dekat jalan, aliran air, atau bangunan lain, aplikasi menggunakan penanda agar model tambahan tidak menutup akses. Lingkungan yang sudah dibuat tangan tetap dipertahankan.

## Pengelolaan SQLite

Pengelola membuka terminal di folder yang sama. Perintah berikut menampilkan ID lengkap dan data alamat. Jangan membagikan hasilnya secara publik.

```
node server.mjs daftar
node server.mjs setujui ID_LENGKAP
node server.mjs tolak ID_LENGKAP
```

Ganti ID_LENGKAP dengan ID dari daftar. Periksa dulu lokasi dan izin penggunaan. Buka kembali **Rumah saya** atau muat ulang setelah keputusan. Pengajuan menunggu atau ditolak hanya dapat dibaca melalui profil pengaju dan oleh pengelola komputer. Profil lain menerima koordinat, warna, dan jumlah lantai rumah yang disetujui.

Database lokal berada di `data/nyatnyono.sqlite` dan berisi alamat lengkap. Simpan di folder pribadi. Tutup server sebelum mencadangkan. Jangan membagikan berkas ini bersama ZIP. Akses pengguna terkait kuki profil browser selama satu tahun. Siapa pun yang menggunakan profil yang sama dapat melihat pengajuannya. Menghapus kuki menghilangkan akses profil tersebut, sementara data tetap di komputer pengelola. Ini simulasi lokal tanpa akun warga terverifikasi, sinkronisasi internet, atau multiplayer. Gunakan data uji untuk demonstrasi. Pengajuan tidak membuat catatan kependudukan atau bukti kepemilikan.

## Acuan bangunan

- [BPS Kabupaten Semarang, Kecamatan Ungaran Barat Dalam Angka 2019, tabel 1.3](https://semarangkab.bps.go.id/id/publication/2019/09/26/2548c194ece97d2765bb299b/kecamatan-ungaran-barat-dalam-angka-2019.html) memberi acuan awal kantor desa. Lokasi model disesuaikan ke [pin dan foto Kantor Desa Nyatnyono](https://www.google.com/maps/search/?api=1&query=Kantor+Desa+Nyatnyono+Ungaran+Barat).
- [Fasad dan halaman kantor](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1490332,110.3857061&heading=357&pitch=4) serta [tembok dan papan sisi timur](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1489859,110.3857394&heading=0) mengacu pada Street View Februari 2025. Ruang layanan, petugas dan proses pengajuan dibuat untuk simulasi.
- [Simpang Toko Umi](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1490332,110.3857061&heading=232), [teras](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1490698,110.3856631&heading=232) dan dua tangkapan layar yang disediakan pengguna menjadi acuan bagian luar. Papan, mural dan ornamen dibuat ulang secara ilustratif. Tidak ada data pribadi penghuni dalam model. Dimensi, elevasi jalan, batas tapak dan pergerakan warga belum diukur di lapangan.
- [Serambi hijau](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1492549,110.385601&heading=311), [rumah seberang gang](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1492549,110.385601&heading=84) dan [talud samping rumah](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=-7.1490413,110.3855367&heading=205) mengacu pada Street View Februari 2025. Model memperkirakan bentuk luar dari sisi yang terlihat.
- Gapura utama menggunakan model Blender `project_gapura[1].blend` dari pengguna. Tulisan diperbaiki menjadi **Desa Religi Nyatnyono** pada hasil ekspor. Logo utama memakai gambar Nyatnyono Berseri dari pengguna dan ikon tab dibuat ulang tanpa teks.
- Peta © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). Lihat [README](README.md) dan [kredit dan lisensi](LICENSES.txt) untuk sumber data medan, tekstur, model L300 dan pustaka.

## Pengembangan

Di folder sumber jalankan `npm ci` lalu `npm run build` untuk membangun empat HTML. `node qa/world.mjs` menguji berjalan ke loket, perpindahan titik, pendaftaran fiktif, persistensi setelah server dimulai ulang, isolasi profil, persetujuan dan penghapusan, serta mode mandiri di layar ukuran ponsel. Pengujian menggunakan basis data sementara. Jalankan `node qa/umi.mjs` untuk memeriksa empat sudut toko, jalan, lari, kamera orang ketiga, ukuran ponsel, dan tur pejalan kaki dari tautan langsung.
