# Urutan kerja

Kerjakan berurutan. Tahap ditutup hanya kalau semua syarat selesainya sudah diperiksa, dan hasil pemeriksaannya ditulis di `docs/PROGRES.md`. Setiap tahap juga harus lulus semua tes tahap sebelumnya, sesuai `05-zero-regression.md`.

## Yang disiapkan pemilik proyek

| Sebelum tahap | Yang dibutuhkan |
| :- | :- |
| 1 | Repo GitHub dan akun Cloudflare atas nama email himpunan |
| 2 | Proyek Google Cloud untuk OAuth, atas nama email himpunan. Dua Gmail admin IT |
| 3 | R2 diaktifkan di dashboard Cloudflare. Prosesnya [melalui langkah checkout](https://developers.cloudflare.com/r2/get-started/), jadi periksa apakah kartu diminta |
| 5 | Nama resmi himpunan, jurusan, kampus, dan kanal kontak |
| 6 | Logo, foto, isi profil, daftar pengurus, dan domain |

Tahap yang belum punya akunnya tetap bisa dikerjakan secara lokal, karena D1 dan R2 ditiru di komputer.

## Tahap 1: Fondasi

Proyek SvelteKit dengan TypeScript, adapter Cloudflare, binding D1, token desain, font, kerangka header dan footer, serta deploy ke `workers.dev`.

Selesai kalau:

- [ ] Situs terbuka di alamat `workers.dev` dan di `vite preview`.
- [ ] `robots.txt` menolak semua dan halaman memuat `noindex`. Ini berlaku sampai tahap 6.
- [ ] `npm run check:all` berjalan di komputer dan di GitHub Actions. Satu tes yang sengaja digagalkan terbukti membuat pemeriksaan merah.
- [ ] Rollback ke versi Worker sebelumnya sudah dicoba dan perintahnya dicatat.
- [ ] Header default semua respons adalah `private, no-store`.

## Tahap 2: Database dan login

Semua tabel, migrasi, data contoh lokal, Better Auth, whitelist, dan `/admin/akses`. Alamat callback Google: `<alamat situs>/api/auth/callback/google`.

Selesai kalau ada tes untuk:

- [ ] Email di luar whitelist ditolak dan tidak membuat baris di `user`.
- [ ] Email yang dinonaktifkan kehilangan akses pada request berikutnya.
- [ ] Editor yang membuka `/admin/akses` atau mengirim aksinya langsung mendapat 403.
- [ ] Admin IT terakhir tidak bisa dinonaktifkan.

## Tahap 3: Admin konten dan media

Editor Tiptap, formulir kegiatan, berita, pengurus, profil, kontak, dan pustaka media.

Selesai kalau:

- [ ] Orang non-IT bisa menerbitkan berita bergambar dari ponsel tanpa bantuan. Uji dengan satu pengurus sungguhan.
- [ ] Unggah berhasil di Chrome dan Safari. Hasil tidak memuat data GPS.
- [ ] JSON dengan tautan `javascript:` atau node asing ditolak.
- [ ] Dua orang menyunting konten yang sama: yang menyimpan belakangan mendapat peringatan.
- [ ] Waktu CPU saat menyimpan artikel 3.000 kata sudah diukur di Worker yang di-deploy dan dicatat. Kalau melewati 10 ms, laporkan ke pemilik proyek sebelum mengubah rancangan.

## Tahap 4: Halaman publik

Semua rute publik di `01-struktur-halaman.md` dengan desain di `03-arah-desain.md`.

Selesai kalau:

- [ ] Setiap halaman diperiksa dalam empat keadaan: kosong, satu isi, banyak isi, dan tanpa foto.
- [ ] Tampilan benar pada lebar 320, 768, dan 1440 px.
- [ ] Konten publik terbaca dengan JavaScript dimatikan.
- [ ] Daftar larangan "AI slop" bersih.
- [ ] Draf dan arsip menghasilkan 404 untuk publik.

## Tahap 5: Cache, aksesibilitas, dan mesin pencari

Selesai kalau:

- [ ] Halaman publik kedua kalinya memberi `Cf-Cache-Status: HIT` di Worker yang di-deploy.
- [ ] Perubahan yang diterbitkan terlihat dalam satu menit setelah browser memuat ulang.
- [ ] `/admin` tidak pernah masuk cache. Uji dengan membuka halaman admin saat login, lalu membukanya tanpa login.
- [ ] Semua fungsi bisa dipakai dengan keyboard, dan pemeriksaan axe tidak menemukan pelanggaran serius.
- [ ] Setiap halaman punya judul, deskripsi, dan gambar berbagi. Kegiatan memuat data terstruktur `Event`.
- [ ] Ada header keamanan: Content-Security-Policy, `X-Content-Type-Options`, `Referrer-Policy`.

## Tahap 6: Isi asli dan domain

1. Hapus semua data berawalan `[Contoh]`. Masukkan isi, logo, dan foto asli.
2. Beli domain atas nama himpunan dan nyalakan perpanjangan otomatis.
3. Ekspor database produksi, lalu tambahkan domain ke akun Cloudflare yang sama dengan Worker dan R2. Ini [syarat custom domain R2](https://developers.cloudflare.com/r2/buckets/public-buckets/).
4. Hubungkan domain utama ke Worker dan subdomain `media` ke bucket R2.
5. Ganti alamat dasar Better Auth, tambahkan callback baru di Google Cloud, dan isi `PUBLIC_MEDIA_BASE_URL`.
6. Hapus seluruh cache. Uji login dan gambar di berita lama.
7. Cabut `noindex`, buka `robots.txt`, dan alihkan alamat `workers.dev` ke domain.
8. Serahkan panduan satu halaman untuk admin non-IT dan catatan serah terima untuk admin IT: daftar akun, cara menambah admin, cara memulihkan database.

Selesai kalau pengurus non-IT dan admin IT sama-sama sudah mencoba tugasnya di situs produksi.
