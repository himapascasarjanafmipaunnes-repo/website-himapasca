# Zero regression

Perubahan baru tidak boleh merusak apa pun yang sudah berjalan: fungsi, data, alamat halaman, hak akses, atau tampilan. Perubahan yang gagal memenuhi ini tidak digabung ke `main`, sekecil apa pun.

Tes tidak bisa membuktikan bahwa regresi mustahil. Karena itu ada tiga lapis: tes sebelum digabung, pemeriksaan setelah deploy, dan jalan kembali kalau tetap ada yang lolos.

## Aturan untuk setiap perubahan

1. **Mulai dari kondisi hijau.** Jalankan `npm run check:all` sebelum mengubah apa pun. Kalau sudah gagal, perbaiki itu dulu di commit terpisah.
2. **Fitur datang bersama tesnya.** Setiap syarat selesai yang bisa diuji otomatis menjadi tes di tahap yang sama. Yang tidak bisa, dicatat di daftar periksa manual.
3. **Bug diperbaiki dengan tes.** Tulis tes yang gagal karena bug itu, lalu perbaiki sampai tes lulus. Tesnya tetap disimpan.
4. **Tes tidak boleh dilemahkan.** Dilarang menghapus, melewati, atau melonggarkan tes supaya lulus. Kalau perilakunya memang diminta berubah, ubah spesifikasi dan tesnya di commit yang sama, lalu tulis alasannya.
5. **Ubah seperlunya.** Jangan merapikan, mengganti nama, atau memperbarui paket yang tidak terkait dengan tugas.
6. **Tes tahap lama tetap berlaku.** Tahap 4 belum selesai kalau tes tahap 2 gagal.
7. **Jangan mengaku lulus tanpa bukti.** Tulis perintah yang dijalankan dan hasilnya di `docs/PROGRES.md`. Kalau ada yang tidak sempat diuji, tulis juga.

## Pemeriksaan sebelum digabung

`npm run check:all` menjalankan semua baris di bawah di komputer lokal. GitHub Actions menjalankan lima lapis pertama pada setiap pull request (tangkapan layar pembanding dikunci dan dijalankan secara lokal di macOS tanpa Docker supaya tidak gagal palsu akibat selisih perenderan huruf antar-OS).

| Lapis | Yang dijaga |
| :- | :- |
| Tipe, lint, build | Kode bisa dibangun |
| Tes unit | Status kegiatan, zona waktu, slug, validasi Tiptap, `mediaUrl` |
| Tes integrasi dengan D1 lokal | Query, hak akses, aturan data |
| Tes migrasi | Database kosong, dan database versi sebelumnya yang sudah berisi data |
| Tes browser (Playwright) | Alur utama di bawah, di Chromium dan WebKit |
| Tangkapan layar pembanding (lokal) | Halaman publik pada 320 dan 1440 px, dengan data dan jam yang dibuat tetap |

Gambar pembanding hanya diperbarui kalau perubahan tampilannya memang diminta. Sebutkan halaman yang berubah di pull request.

Tidak ada commit langsung ke `main`. Kalau paket GitHub yang dipakai tidak bisa memaksakan aturan ini, agent tetap wajib menunggu semua pemeriksaan hijau sebelum menggabungkan.

## Alur utama yang selalu diuji

- [ ] Semua rute publik terbuka, dan halaman yang tidak ada memberi 404.
- [ ] Draf dan arsip tidak terlihat publik.
- [ ] Tulis berita, unggah gambar, terbitkan, lalu berita muncul di publik.
- [ ] Buat kegiatan, lalu statusnya berpindah dari mendatang ke selesai.
- [ ] Ganti periode pengurus, dan periode lama tetap utuh.
- [ ] Email di luar whitelist ditolak. Email yang dicabut langsung kehilangan akses.
- [ ] Editor tidak bisa membuka atau mengubah `/admin/akses`.
- [ ] Respons `/admin` selalu `private, no-store`.
- [ ] Halaman publik tetap utuh tanpa logo dan foto.

Login Google tidak diotomatisasi. Tes membuat sesi langsung di database lokal. Jangan menambahkan jalan pintas login ke kode produksi.

## Yang tidak boleh berubah diam-diam

- **URL yang sudah terbit.** Kalau terpaksa berubah, alamat lama dialihkan permanen (301).
- **Konten lama.** Jenis node Tiptap yang pernah dipakai tetap bisa dibaca dan dirender. Simpan contoh JSON dari setiap versi sebagai data tes.
- **File media.** Kunci R2 tidak pernah ditimpa atau dipakai ulang.
- **Hak akses.** Setiap rute admin baru langsung mendapat tes untuk tiga keadaan: tanpa login, `editor`, dan `it`.

## Migrasi database

1. Migrasi yang sudah masuk `main` tidak pernah disunting. Buat migrasi baru.
2. Perubahan yang merusak dipecah menjadi beberapa rilis: tambah kolom baru, isi dan pindahkan pemakaiannya, lalu hapus kolom lama di rilis berikutnya. Dengan begitu kode versi sebelumnya tetap berjalan.
3. Baca SQL buatan drizzle-kit sebelum menjalankannya. Cari `DROP` dan pembuatan ulang tabel, karena keduanya bisa menghilangkan data.
4. Uji pada salinan berisi data. Bandingkan jumlah baris setiap tabel sebelum dan sesudahnya.
5. Sebelum migrasi produksi, ekspor database, catat waktunya, dan minta persetujuan pemilik proyek.

## Setelah deploy

1. Periksa di alamat produksi: beranda, satu berita, satu kegiatan, satu gambar, dan halaman login. Pemeriksaan ini hanya membaca.
2. Kalau ada yang rusak, kembalikan dulu ke versi Worker sebelumnya, baru cari penyebabnya. Tahap 1 mencatat perintah rollback yang sudah dicoba.
3. Rollback Worker tidak mengembalikan isi D1 atau R2. Pemulihan D1 juga membuang tulisan pengurus setelah titik pemulihan, jadi minta persetujuan pemilik proyek.
4. Hapus cache setelah rollback.
5. Tambahkan tes untuk masalah yang lolos.

## Pembaruan paket

Versi dikunci lewat lockfile, dan pemasangan di CI memakai `npm ci`. Pembaruan paket dikerjakan di branch tersendiri, tidak dicampur dengan fitur.
