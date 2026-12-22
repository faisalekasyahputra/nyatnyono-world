# Berkontribusi ke Nyatnyono World

1. Fork repositori dan buat branch dari `main`.
2. Gunakan Node.js dengan dukungan `node:sqlite`. Jalankan `npm ci`, `npm run build`, lalu `npm start`.
3. Uji perubahanmu. Untuk perubahan tampilan, sertakan gambar sebelum dan sesudah.
4. Buka pull request ke `main` dengan penjelasan perubahan dan hasil pengujian.

PR dari kontributor memerlukan persetujuan @faisalekasyahputra. Perubahan kode setelah persetujuan perlu ditinjau ulang.

## Menguji perubahan

Setelah mengedit berkas di `src/`, jalankan `npm run build` lagi. Periksa hasilnya di [game lokal](http://127.0.0.1:4318/) dan coba langkah yang sama sebelum dan sesudah perubahan.

- Jalankan `node qa/check.mjs --quick` untuk memeriksa render peta. Tes ini membutuhkan Google Chrome yang terpasang di komputer.
- Untuk fisika kendaraan, jalankan `node qa/push.mjs` dan `node qa/tumble.mjs`.
- Untuk tata desa, jalankan `node qa/dunia.mjs`. Tes ini memeriksa jalan, pohon, parkir, teras, dan dinding yang tidak terlihat.
- Jika tampilan berubah, perbarui foto README dengan `node qa/galeri.mjs`.
- Muat model GLB baru lewat `loadModel()` di `src/load-model.js` supaya juga muncul di versi web. Periksa dengan `node qa/pages.mjs`.
- Aplikasi Android (`android/`) dan Windows (`desktop/`) membungkus build web yang sama. Jangan menumpuk ribuan bentuk dalam satu jalur kanvas 2D, karena Android memerlukan waktu bermenit-menit untuk menyusunnya. `qa/pages.mjs` memeriksa hal ini.
- Untuk semua tes sekaligus, jalankan `node qa/semua.mjs`. Tambahkan `--jobs 3` di komputer yang lebih lambat.
- Sertakan langkah pengujian, hasilnya, dan batasan yang masih ada dalam deskripsi PR.

## Privasi dan aset

Jangan sertakan data pribadi warga, database lokal, kredensial, atau aset tanpa izin distribusi. Cantumkan sumber dan lisensi untuk setiap aset baru. Lihat [kredit aset](LICENSES.txt).
