# Website himpunan mahasiswa FMIPA

Situs rujukan informasi himpunan untuk pengunjung umum. Isinya diurus pengurus yang bukan orang IT lewat halaman admin. Kode dipelihara admin IT. Bahasa antarmuka, konten, dan pesan galat: Indonesia. Nama tabel, kolom, dan kode: Inggris.

## Baca sebelum bekerja

| Kalau mengerjakan | Baca |
| :- | :- |
| Rute, isi halaman, alur admin | `docs/01-struktur-halaman.md` |
| Tabel, query, hak akses, cache, unggahan | `docs/02-skema-database.md` |
| Tampilan dan teks antarmuka | `docs/03-arah-desain.md` |
| Memulai atau menutup tahap | `docs/04-urutan-kerja.md` |
| Perubahan apa pun pada kode atau database | `docs/05-zero-regression.md` |

## Stack terkunci

Jangan mengganti atau menambah framework, ORM, layanan auth, atau CMS tanpa persetujuan pemilik proyek.

| Bagian | Teknologi | Versi stabil per 24 Des 2026 |
| :- | :- | :- |
| Framework | SvelteKit, Svelte | 3.7.0, 5.63.0 |
| Hosting | `@sveltejs/adapter-cloudflare`, Workers Free | 10.1.0 |
| Login admin | Better Auth, Google OAuth, whitelist di database | 1.7.32 |
| Database | Cloudflare D1, Drizzle ORM | drizzle-orm 0.45.4, drizzle-kit 0.31.11 |
| Editor | Tiptap (paket MIT), `@tiptap/static-renderer` | 3.35.3 |
| Media | Cloudflare R2, WebP dibuat di browser | `@jsquash/webp` 1.5.0 sebagai cadangan |

## Yang mungkin berbeda dari ingatanmu

SvelteKit 3 terbit Oktober 2026. Baca dokumentasi terkini sebelum menulis konfigurasi, jangan mengandalkan ingatan.

- Adapter dipasang di `vite.config`, dan binding didefinisikan di `cloudflare.config.ts`. Deploy memakai `npx cf deploy`. File ini menggantikan `wrangler.jsonc`: https://svelte.dev/docs/kit/adapter-cloudflare dan https://developers.cloudflare.com/cf/wrangler/reference/
- Binding dibaca dari `env` milik `cloudflare:workers`. Variabel lingkungan biasa dideklarasikan di `src/env.ts` dengan `defineEnvVars` dari `@sveltejs/kit/env`, lalu dibaca lewat `$app/env/private` atau `$app/env/public` (`building` dan `dev` dari `$app/env`).
- Node minimal 22.17, Vite 8.
- Better Auth untuk SvelteKit: https://better-auth.com/docs/integrations/svelte-kit
- Remote functions SvelteKit masih eksperimental. Pakai `load` dan form actions biasa.

## Aturan yang tidak boleh dilanggar

1. Setiap rute `/admin` dan setiap aksi tulis memeriksa whitelist di server pada setiap request. Menyembunyikan tombol bukan pengamanan.
2. Halaman publik tidak pernah membaca sesi atau menampilkan data pengguna. Cache tidak membedakan cookie, jadi pelanggaran aturan ini membocorkan halaman admin ke publik.
3. Default header semua respons adalah `Cache-Control: private, no-store`. Hanya rute publik yang terdaftar boleh memakai `public`.
4. Server membuat HTML artikel dari JSON Tiptap. HTML kiriman browser tidak pernah diterima.
5. Database menyimpan kunci file R2, bukan URL lengkap. Domain final belum ada dan akan berubah.
6. Jangan mengarang konten himpunan: nama orang, sejarah, angka, testimoni, foto. Data contoh diberi awalan `[Contoh]` dan tidak ikut ke produksi.
7. Rahasia tidak masuk repo.
8. Jangan mengubah database produksi, membeli domain, atau menghapus data tanpa persetujuan pemilik proyek.
9. **Zero regression.** Yang sudah berjalan harus tetap berjalan. `npm run check:all` harus hijau sebelum mulai dan sebelum digabung ke `main`. Tes tidak boleh dihapus, dilewati, atau dilonggarkan supaya lulus.

## Cara kerja dua agent

Claude Code dan Antigravity memakai repo yang sama, bergantian.

- Satu tahap, satu branch, satu agent. Jangan mengerjakan dua tahap bersamaan.
- Sebelum mulai, baca `docs/PROGRES.md`. Kalau belum ada, buat.
- Sebelum berhenti, tulis di file itu: apa yang selesai, apa yang belum, keputusan yang diambil, dan perintah untuk menjalankan proyek.
- Kalau spesifikasi keliru atau tidak bisa dijalankan, perbaiki dokumennya dalam commit yang sama dan catat alasannya.

## Belum diputuskan pemilik proyek

Pakai nilai sementara, simpan di `site_settings`, dan jangan menuliskannya langsung di komponen.

- Cakupan organisasi sudah ditetapkan sebagai himpunan pascasarjana se-FMIPA UNNES (lintas 9 Program Studi Magister dan Doktor). Nilai awal di `site_settings`: `Himpunan Mahasiswa Pascasarjana FMIPA UNNES` (singkatan sementara: `Hima Pasca FMIPA`); nama resmi final dan singkatannya tetap dapat diperbarui lewat `site_settings`.
- Logo dan foto. Tampilan harus utuh tanpa keduanya.
- Zona waktu kampus. Sementara: `Asia/Jakarta`.
- Domain, dibeli paling akhir. Sementara: alamat `workers.dev`.
