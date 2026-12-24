# Progres pengerjaan

## Status saat ini

- **Tahap aktif:** **Tahap 2: Database dan login** (implementasi & seluruh verifikasi lokal selesai di branch `tahap-2-database-login`; menunggu persetujuan pemilik proyek untuk migrasi database D1 produksi, unggah secret Worker produksi, merge PR #2, dan deploy Tahap 2 ke `workers.dev`).
- **Terakhir diperbarui:** 25 Desember 2026 (Antigravity).
- **Repositori publik:** https://github.com/himapascasarjanafmipaunnes-repo/website-himapasca
- **Alamat sementara (`workers.dev`):** https://website-himapasca.pascafmipaunnes.workers.dev

## Apa yang sudah selesai

### Tahap 1: Fondasi (Selesai & Tergabung di `main` via PR #1)

- [x] Situs terbuka di `https://website-himapasca.pascafmipaunnes.workers.dev` dan `vite preview` (Version ID final Tahap 1 dari `main`: `836e343a-f323-4a31-8949-f8ae90b4ae63`, startup 13 ms).
- [x] `/robots.txt` menolak semua (`Disallow: /`) dan seluruh halaman memuat `<meta name="robots" content="noindex, nofollow">` serta `X-Robots-Tag: noindex, nofollow`.
- [x] `npm run check:all` lulus lokal & CI hijau (Run `51618150713`, `51619336532`), termasuk bukti uji gagal sengaja membuat CI merah (Run `51618962462`) lalu dipulihkan (`b319ea9`).
- [x] Uji rollback nyata v2 (`e060c6ec-adff-47fc-8a0a-3adb60586d97`) → v1 (`5e2e93dd-70a9-4373-9ed9-45c1910f2ea0`, Deployment ID `0633acf0-0bec-43f5-9211-8208b0d4968f`) terverifikasi.
- [x] Header default semua respons `Cache-Control: private, no-store`.

### Pemberesan Review Tahap 1 & Tahap 2: Database dan login (Branch `tahap-2-database-login`)

- [x] **Proteksi branch `main`:** GitHub Repository Ruleset `#30444927` (`Lindungi branch main`) aktif: wajib lewat Pull Request (0 approval), wajib status check `check` hijau, blokir force-push dan penghapusan branch.
- [x] **Penjaga cache ketat & header keamanan dimajukan (`src/hooks.server.ts`):** Daftar eksplisit `PUBLIC_CACHEABLE_ROUTE_IDS`; semua rute `/admin*`, `/api*`, status `>= 400`, respons dengan `Set-Cookie`, dan rute di luar daftar dipaksa `Cache-Control: private, no-store` walaupun handler di bawahnya mencoba menyetel `public`. Memasang `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, dan `Content-Security-Policy: frame-ancestors 'none'` pada seluruh respons.
- [x] **Fallback galat statis (`src/error.html`):** Berbahasa Indonesia dengan warna situs ketika root `+layout.server.ts` gagal membaca D1.
- [x] **Skrip migrasi lokal aman (`package.json`):** Hanya menyediakan `db:generate`, `db:migrate:local` (wajib `--local`), dan `db:seed:local` — tidak ada skrip migrasi otomatis ke produksi.
- [x] **Penyelarasan spesifikasi:** Memperbarui `AGENTS.md` (cakupan himpunan pascasarjana se-FMIPA UNNES lintas 9 Prodi Magister & Doktor), `docs/02-skema-database.md` (`divisions.kind`, `board_members.study_program`, dan batas umur cache terhadap transisi status kegiatan), serta `docs/03-arah-desain.md` (`2.25rem` batas bawah judul beranda beserta alasan matematis layar 320 px).
- [x] **Skema lengkap Drizzle ORM + Better Auth CLI + Migrasi SQL (`migrations/0000_loose_stick.sql`):** 13 tabel aplikasi + 4 tabel Better Auth (`user`, `session`, `account`, `verification` dibuat via `@better-auth/cli`, tanpa kolom peran di `user`), seluruh indeks termasuk partial unique index `periods_single_current_idx` (`WHERE "periods"."is_current" = 1`).
- [x] **Seed data lokal idempoten (`scripts/seed-local.mjs`):** Seluruh data contoh berawalan `[Contoh]` (mencakup 9 Program Studi Pascasarjana FMIPA UNNES, kanal kontak Email/Instagram/YouTube contoh, profil, kegiatan, berita, dan akun uji `@example.org`).
- [x] **Autentikasi Better Auth Google OAuth + Whitelist & `/admin/akses`:**
  - Google OAuth saja (`emailAndPassword: false`, scope `openid`, `email`, `profile`), hook `user.create.before` & `session.create.before` menolak email di luar whitelist aktif atau belum terverifikasi tanpa membuat baris di `user`.
  - Halaman `/admin/masuk` (1 tombol `"Masuk dengan Google"`, menampilkan pesan penolakan `"Email [alamat] belum terdaftar sebagai pengurus. Minta admin IT menambahkannya."` via cookie `HttpOnly` pendek tanpa menyimpan baris `user`), `/admin` ringkasan, `/admin/keluar`, dan `/admin/akses` khusus peran `it` dengan `audit_log` dan pelindung Admin IT aktif terakhir.
- [x] **Verifikasi penuh lokal (`npm run check:all`):**
  - `svelte-check`: 0 error, 0 warning.
  - `prettier --check .` & `eslint .`: 0 error, 0 warning.
  - `cf build`: berhasil.
  - `vitest run`: **4/4 file, 16/16 tes lulus** di `workerd` (`site.test.ts` 6, `d1.test.ts` 3, `migrations.test.ts` 3, `auth-access.test.ts` 4 — menguji email luar whitelist ditolak & 0 baris `user`, penonaktifan menghapus sesi & memutus akses, proteksi Admin IT terakhir, `audit_log`, dan penjaga header cache).
  - `playwright test` E2E: **22/22 tes lulus** (11 Chromium + 11 WebKit — mencakup alur `/admin/masuk`, cookie penolakan, `editor` mendapat 403 pada GET & POST `/admin/akses`, `it` menambah & menonaktifkan pengurus sehingga sesi browser langsung terputus, serta penolakan menonaktifkan/menurunkan Admin IT terakhir).
  - `playwright test` visual: **4/4 tangkapan layar lulus** (diperbarui untuk teks identitas `Himpunan Mahasiswa Pascasarjana FMIPA UNNES` / `Hima Pasca FMIPA`).

## Keputusan yang diambil

1. **Identitas & Struktur Pascasarjana FMIPA UNNES:** `divisions` mendukung `kind` (`division` | `study_program`) untuk menampung 7 Prodi Magister dan 2 Prodi Doktor FMIPA UNNES (masing-masing dengan Ketua & Anggota) di samping pengurus inti dan divisi, serta kolom opsional `board_members.study_program`.
2. **Pengamanan Kredensial Google OAuth:** Pola `client_secret*.json` dan `*credentials*.json` ditambahkan ke `.gitignore`; seluruh rahasia OAuth dan `BETTER_AUTH_SECRET` lokal hanya berada di `.dev.vars` / `.env.local` (di-gitignore), dan CI memakai nilai dummy khusus uji lokal.
3. **Pengujian Sesi E2E Tanpa Backdoor Produksi:** Tes Playwright membuat baris `admin_access`, `user`, dan `session` langsung di D1 lokal lewat `cf d1 raw --local` dan menandatangani cookie `better-auth.session_token` di `tests/helpers/e2e-session.ts` memakai HMAC-SHA256 identik dengan `better-auth`, sehingga kode produksi bebas jalan pintas login.

## Apa yang belum dikerjakan

- [ ] **Penutupan Tahap 2 di Produksi (menunggu persetujuan pemilik proyek):**
  - Merge PR #2 ke `main`, ekspor & migrasi D1 produksi (`website-himapasca-db`), seed baris awal `site_settings` & Admin IT pertama himpunan di D1 produksi (tanpa data `[Contoh]`), unggah Worker secrets OAuth & `BETTER_AUTH_SECRET`, serta deploy Tahap 2 ke `workers.dev`.
  - Verifikasi pengisian `Authorized redirect URIs` di Google Cloud Console oleh pemilik proyek.
- [ ] **Tahap 3: Admin konten dan media**
- [ ] **Tahap 4: Halaman publik**
- [ ] **Tahap 5: Cache, aksesibilitas, dan mesin pencari**
- [ ] **Tahap 6: Isi asli dan domain**

## Perintah untuk menjalankan proyek

```bash
# Pasang dependensi
npm install
npx playwright install chromium webkit

# Salin .env.example ke .dev.vars lalu isi rahasia lokal
cp .env.example .dev.vars

# Migrasi dan data contoh lokal (WAJIB --local, tidak menyentuh produksi)
npm run db:migrate:local
npm run db:seed:local

# Pengembangan lokal & pratinjau produksi lokal
npm run dev
npm run build
npm run preview

# Pemeriksaan lengkap zero-regression
npm run check:all   # Lokal (termasuk tangkapan layar pembanding macOS)
npm run check:ci    # Sama dengan yang dijalankan GitHub Actions

# Generate migrasi baru setelah mengubah src/lib/server/db/schema.ts
npm run db:generate

# Deploy & rollback Cloudflare Workers
npx cf deploy --message "deskripsi rilis"
npx cf workers versions list --worker website-himapasca
npx cf workers deployments create \
  --worker website-himapasca \
  --strategy percentage \
  --versions '[{"version_id":"<VERSION_ID_TUJUAN>","percentage":100}]'
```
