# Progres pengerjaan

## Status saat ini

- **Tahap aktif:** **Tahap 1: Fondasi** selesai dan terverifikasi; siap melanjutkan ke **Tahap 2: Database dan login**.
- **Terakhir diperbarui:** 24 Desember 2026 (Antigravity).
- **Repositori publik:** https://github.com/himapascasarjanafmipaunnes-repo/website-himapasca
- **Alamat sementara (`workers.dev`):** https://website-himapasca.pascafmipaunnes.workers.dev

## Apa yang sudah selesai

### Persiapan & Penyelarasan Spesifikasi

- Audit seluruh dokumen spesifikasi (`AGENTS.md` dan `docs/01` s.d. `docs/05`) terhadap dokumentasi resmi per Desember 2026 melalui Context7 dan Cloudflare Docs.
- Penyelarasan `docs/03-arah-desain.md` (mengunci keenam token warna gelap pendamping), `docs/02-skema-database.md` (aturan `cf d1 migrations apply --local`, extension Tiptap 3 eksplisit, pengecualian `@jsquash/webp` dari `optimizeDeps` Vite dan CSP `'wasm-unsafe-eval'`, serta `cache: { enabled: true }` + `cache.purge()`), `docs/05-zero-regression.md` (visual snapshot lokal di macOS tanpa Docker), dan `AGENTS.md` (`src/env.ts` dengan `defineEnvVars`).

### Tahap 1: Fondasi

- [x] **Situs terbuka di alamat `workers.dev` dan di `vite preview`.**
  - Live URL: `https://website-himapasca.pascafmipaunnes.workers.dev` merespons `HTTP/2 200` (beranda utuh tanpa logo/foto, font lokal **Schibsted Grotesk**, 9 token warna terkunci, navigasi utama, menu ponsel `<details>/<summary>` "Menu", footer `--tinta` dengan tautan "Masuk pengurus", halaman 404 "Halaman ini tidak ada." beserta tautan Kegiatan/Berita/Kontak).
  - Lokal `vite preview` (`http://localhost:4173`) diverifikasi otomatis oleh 12 tes E2E Playwright (Chromium & WebKit) serta 4 tangkapan layar pembanding (`320x800` dan `1440x900`).
- [x] **`robots.txt` menolak semua dan halaman memuat `noindex`.**
  - `GET /robots.txt` di lokal dan `workers.dev` mengembalikan `HTTP/2 200` dengan isi `User-agent: *` dan `Disallow: /`.
  - Seluruh halaman HTML memuat `<meta name="robots" content="noindex, nofollow" />` dan header respons `X-Robots-Tag: noindex, nofollow`.
- [x] **`npm run check:all` berjalan di komputer dan di GitHub Actions. Satu tes yang sengaja digagalkan terbukti membuat pemeriksaan merah.**
  - Lokal `npm run check:all`: lulus penuh (`svelte-check` 0 error/0 warning, `prettier --check .`, `eslint .`, `cf build`, `vitest run` 2 file / 3 tes termasuk integrasi binding D1 lokal di `workerd`, Playwright E2E 12/12 passed di Chromium & WebKit, dan Playwright visual 4/4 passed).
  - GitHub Actions PR #1 lulus hijau (Run ID `51618150713`: https://github.com/himapascasarjanafmipaunnes-repo/website-himapasca/actions/runs/51618150713).
  - Uji kegagalan sengaja (`cfa425c`, mengubah ekspektasi `timezone` pada `tests/unit/site.test.ts`): GitHub Actions terbukti berubah merah (`conclusion: failure`, Run ID `51618962462`: https://github.com/himapascasarjanafmipaunnes-repo/website-himapasca/actions/runs/51618962462), kemudian dipulihkan lewat `git revert` (`b319ea9`).
- [x] **Rollback ke versi Worker sebelumnya sudah dicoba dan perintahnya dicatat.**
  - Deploy v1 (`Tahap 1 fondasi v1`): Version ID `5e2e93dd-70a9-4373-9ed9-45c1910f2ea0` (startup 19 ms).
  - Deploy v2 (`Tahap 1 fondasi v2 (uji rollback)`): Version ID `e060c6ec-adff-47fc-8a0a-3adb60586d97` (startup 29 ms).
  - Rollback nyata dari v2 kembali ke v1 berhasil dibuat dengan Deployment ID `0633acf0-0bec-43f5-9211-8208b0d4968f` (100% trafik kembali ke `5e2e93dd-70a9-4373-9ed9-45c1910f2ea0`), dan live URL terverifikasi normal (`HTTP/2 200`).
- [x] **Header default semua respons adalah `private, no-store`.**
  - Terverifikasi lewat `curl -sSi` pada `workers.dev` dan tes Playwright untuk `/`, `/robots.txt`, serta `/halaman-tidak-ada` (404): semuanya mengirim `cache-control: private, no-store` (`cf-cache-status: BYPASS`).

## Keputusan yang diambil

1. **Palet warna dikunci** di `docs/03-arah-desain.md` untuk Tahap 1 ke atas.
2. **Visual regression (`playwright.visual.config.ts`) dijalankan lokal di macOS** tanpa Docker, sedangkan GitHub Actions (`ubuntu-latest`) menjalankan lima lapis lainnya lewat `npm run check:ci` (tipe, lint, build, Vitest unit + D1 lokal, dan Playwright E2E Chromium + WebKit).
3. **SvelteKit 3.7.0 + TypeScript 6.0.x + ESLint 9:** Memakai `typescript@^6.0.0` agar memenuhi `peerDependencies` `@sveltejs/kit@3.7.0` (`^6.0.0 || ^7.1.0`) sekaligus `typescript-eslint@8.77.0` (`<6.1.0`); `tsconfig.json` mewarisi `"$app/tsconfig"`; `Handle` diimpor dari `@sveltejs/kit/hooks`; impor internal memakai jalur relatif karena `$lib` tidak otomatis tercantum pada `paths` bawaan SvelteKit 3.
4. **Menu ponsel tanpa JavaScript:** Memakai elemen HTML asli `<details>` dan `<summary>` bertuliskan "Menu" (tinggi minimal 44 px) ditambah penutup tombol `Escape` saat JavaScript aktif, sehingga navigasi ponsel bekerja penuh baik dengan maupun tanpa JavaScript.
5. **Pengamanan repositori publik:** Identitas commit lokal dikunci ke alamat `noreply` akun GitHub himpunan, `.gitignore` mengecualikan `.DS_Store`, `.env*`, `.dev.vars*`, `.cloudflare/`, dan dump `*.sql` di luar `migrations/`, `cloudflare.config.ts` tidak memuat `accountId` maupun `entrypoint` manual, dan workflow CI menggunakan izin minimal `contents: read`.
6. **Infrastruktur Cloudflare Tahap 1:** Worker bernama `website-himapasca` di subdomain `pascafmipaunnes.workers.dev`, terhubung ke database D1 `website-himapasca-db` (region `APAC`, UUID `ce858338-617f-49bc-a5f9-f208f84a3e38`), dengan `cache.enabled: true` dan `observability` (logs + traces) aktif.

## Apa yang belum dikerjakan

- [ ] **Tahap 2: Database dan login** (skema Drizzle ORM, migrasi D1, data contoh `[Contoh]`, Better Auth Google OAuth, whitelist `admin_access`, `/admin/masuk`, `/admin/akses`, serta tes hak akses).
- [ ] **Tahap 3: Admin konten dan media**
- [ ] **Tahap 4: Halaman publik**
- [ ] **Tahap 5: Cache, aksesibilitas, dan mesin pencari**
- [ ] **Tahap 6: Isi asli dan domain**

## Perintah untuk menjalankan proyek

```bash
# Pasang dependensi (gunakan npm ci di CI)
npm install
npx playwright install chromium webkit

# Pengembangan lokal (dengan simulasi D1 lokal)
npm run dev

# Bangun dan pratinjau produksi lokal di workerd
npm run build
npm run preview

# Pemeriksaan lengkap zero-regression
npm run check:all   # Lokal (termasuk tangkapan layar pembanding macOS)
npm run check:ci    # Sama dengan yang dijalankan GitHub Actions

# Deploy ke Cloudflare Workers
npx cf deploy --message "deskripsi rilis"

# Melihat daftar versi Worker dan melakukan rollback ke versi sebelumnya
npx cf workers versions list --worker website-himapasca
npx cf workers deployments create \
  --worker website-himapasca \
  --strategy percentage \
  --versions '[{"version_id":"<VERSION_ID_TUJUAN>","percentage":100}]'
```
