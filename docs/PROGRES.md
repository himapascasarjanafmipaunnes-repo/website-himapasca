# Progres pengerjaan

## Status saat ini

- **Tahap aktif:** Persiapan selesai, siap memulai **Tahap 1: Fondasi**.
- **Terakhir diperbarui:** 24 Desember 2026 (Antigravity).

## Apa yang sudah selesai

- Audit menyeluruh seluruh dokumen spesifikasi (`AGENTS.md` dan `docs/01` s.d. `docs/05`) terhadap dokumentasi resmi terkini per Desember 2026 lewat Context7 dan Cloudflare Docs.
- Verifikasi kesiapan lingkungan lokal:
  - Node.js `v26.6.0`, npm `11.18.0`, Git `2.50.1`.
  - GitHub CLI (`gh`) terautentikasi ke akun himpunan `himapascasarjanafmipaunnes-repo`.
  - Cloudflare CLI (`cf` `v1.3.0`) terautentikasi ke akun Cloudflare himpunan.
- Penyelarasan dokumen spesifikasi sebelum Tahap 1:
  - `docs/03-arah-desain.md`: mengunci keenam token warna gelap pendamping (`--tinta`, `--tautan`, `--redup`, `--garis`, `--galat`, `--berhasil`).
  - `docs/02-skema-database.md`: memperjelas aturan `cf d1 migrations apply <DATABASE_ID> --local` (karena `cf` menarget produksi secara bawaan tanpa `--local`), perakitan extension Tiptap 3 secara eksplisit tanpa `StarterKit` bawaan, pengecualian `@jsquash/webp` dari `optimizeDeps` Vite beserta `'wasm-unsafe-eval'` untuk CSP `/admin`, dan pengaktifan `cache: { enabled: true }` serta `cache.purge()` untuk Workers Cache.
  - `docs/05-zero-regression.md`: menetapkan perbandingan tangkapan layar visual Playwright dijalankan secara lokal di macOS (tanpa Docker), sedangkan GitHub Actions (`ubuntu-latest`) menjalankan lima lapis pemeriksaan lainnya termasuk tes alur Playwright di Chromium dan WebKit.
  - `AGENTS.md`: menambahkan catatan deklarasi variabel lingkungan di `src/env.ts` dengan `defineEnvVars` pada SvelteKit 3.

## Keputusan yang diambil

1. **Palet warna dikunci** untuk Tahap 1 sesuai persetujuan pemilik proyek.
2. **Visual regression (`toHaveScreenshot`) dijalankan lokal di macOS** karena Docker tidak dipasang di mesin lokal; CI GitHub Actions tetap menjaga tipe, lint, build, tes unit, tes D1 lokal, tes migrasi, dan tes alur Playwright (Chromium + WebKit).
3. **Pengamanan perintah D1 di CLI `cf`:** setiap skrip migrasi atau SQL lokal wajib menyertakan `--local` secara eksplisit agar tidak pernah menyentuh D1 produksi secara tidak sengaja.

## Apa yang belum dikerjakan

- [ ] **Tahap 1: Fondasi** (inisialisasi Git & repo GitHub, proyek SvelteKit 3 + TypeScript + `@sveltejs/adapter-cloudflare`, `cloudflare.config.ts` dengan D1, token desain & font Schibsted Grotesk, header & footer kerangka, `robots.txt` + `noindex`, default header `Cache-Control: private, no-store`, `npm run check:all` + GitHub Actions, deploy ke `workers.dev`, dan uji rollback).
- [ ] **Tahap 2: Database dan login**
- [ ] **Tahap 3: Admin konten dan media**
- [ ] **Tahap 4: Halaman publik**
- [ ] **Tahap 5: Cache, aksesibilitas, dan mesin pencari**
- [ ] **Tahap 6: Isi asli dan domain**

## Perintah untuk menjalankan proyek

Proyek aplikasi belum dibuat (akan dibuat pada Tahap 1).
