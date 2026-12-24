# Skema database dan aturan data

Cloudflare D1 dengan Drizzle ORM. Skema ditulis di Drizzle, migrasi dibuat dengan drizzle-kit, lalu dijalankan dengan `cf d1 migrations apply <DATABASE_ID> --local` di lokal dan `cf d1 migrations apply <DATABASE_ID>` di produksi (`cf` memakai UUID database dan secara bawaan menarget database produksi bila tanpa `--local`; query SQL lokal memakai `cf d1 raw <DATABASE_ID> --local`).

## Konvensi

- `id`: teks, dari `crypto.randomUUID()`.
- Waktu: integer milidetik UTC, `timestamp_ms` di Drizzle. Ditampilkan dalam zona waktu dari `site_settings.timezone`.
- Tanggal tanpa jam: teks `YYYY-MM-DD`.
- Boolean: integer 0 atau 1.
- `?` berarti boleh kosong. Kolom lain wajib.
- Tabel konten punya `created_at`, `updated_at`, dan `updated_by?` (email admin). Kolom ini tidak diulang di bawah.

## Hubungan antartabel

```
periods ──< divisions ──< board_members
periods ──< board_members   (pengurus inti tanpa divisi)
board_members >── media     (foto, opsional)
events ──< event_media >── media
events ──< posts            (posts.event_id, opsional)
documents >── media
admin_access ── user        (dicocokkan lewat email)
```

## Identitas dan halaman

**`site_settings`**: selalu satu baris, `id = 1`.

| Kolom | Tipe | Catatan |
| :- | :- | :- |
| `org_name` | text | Nama resmi lengkap |
| `short_name` | text | Dipakai di header |
| `description` | text | Satu kalimat, maksimal 160 karakter |
| `department`, `faculty`, `university` | text ? | |
| `founded_year` | integer ? | |
| `logo_media_id` | text ? → media | Kosong: header memakai `short_name` |
| `address`, `map_url` | text ? | |
| `timezone` | text | Default `Asia/Jakarta` |

**`contact_links`**: `id`, `kind` (`whatsapp`, `email`, `instagram`, `youtube`, `tiktok`, `other`), `label`, `url`, `sort_order`.

**`pages`**: `key` (PK, untuk MVP hanya `profil`), `title`, `body_json`, `body_html`.

**`documents`**: `id`, `title`, `media_id` → media, `sort_order`. Untuk AD/ART dan dokumen resmi lain.

## Kepengurusan

**`periods`**

| Kolom | Tipe | Catatan |
| :- | :- | :- |
| `id` | text PK | |
| `name` | text | `2026/2027` |
| `slug` | text unik | `2026-2027` |
| `starts_on`, `ends_on` | text | Tanggal |
| `is_current` | integer | Indeks unik parsial `WHERE is_current = 1`, supaya hanya ada satu |

**`divisions`**: `id`, `period_id` → periods, `kind` (`division` atau `study_program`, default `division`), `name`, `description?`, `sort_order`. Divisi dan unit Program Studi (7 Magister S2 & 2 Doktor S3 se-FMIPA UNNES, masing-masing dengan Ketua dan Anggota) terikat periode karena susunannya bisa berubah tiap tahun.

**`board_members`**

| Kolom | Tipe | Catatan |
| :- | :- | :- |
| `id` | text PK | |
| `period_id` | text → periods | |
| `division_id` | text ? → divisions | Kosong untuk pengurus inti |
| `full_name`, `position` | text | |
| `study_program` | text ? | Asal program studi pengurus |
| `class_year` | integer ? | Angkatan |
| `photo_media_id` | text ? → media | |
| `sort_order` | integer | |

Ganti kepengurusan: buat periode baru, salin susunan divisinya, isi orangnya, lalu tandai sebagai periode berjalan. Penggantian `is_current` dilakukan dalam satu `db.batch()`. Data periode lama tidak ditimpa.

## Kegiatan dan berita

**`events`**

| Kolom | Tipe | Catatan |
| :- | :- | :- |
| `id` | text PK | |
| `slug` | text unik | Terkunci setelah pertama kali terbit |
| `title` | text | |
| `summary` | text | Maksimal 200 karakter |
| `starts_at` | integer | |
| `ends_at` | integer ? | Tidak boleh sebelum `starts_at` |
| `has_time` | integer | 0 kalau jam belum pasti, dan jam tidak ditampilkan |
| `location` | text ? | |
| `audience` | text ? | Misalnya "Terbuka untuk umum" |
| `registration_url` | text ? | Hanya `https` |
| `cover_media_id` | text ? → media | |
| `body_json`, `body_html` | text ? | |
| `status` | text | `draft`, `published`, `archived` |
| `is_cancelled` | integer | Default 0 |
| `published_at` | integer ? | |

Tanpa `ends_at`, kegiatan dianggap selesai pada akhir hari `starts_at` menurut zona waktu situs.

**`event_media`**: `event_id` → events, `media_id` → media, `caption?`, `sort_order`. PK gabungan (`event_id`, `media_id`).

**`posts`**: `id`, `slug` (unik, terkunci setelah terbit), `title`, `excerpt` (maksimal 200 karakter), `cover_media_id?` → media, `body_json`, `body_html`, `event_id?` → events, `author_name`, `status`, `published_at?`.

`author_name` adalah teks bebas, supaya nama penulis tetap ada setelah akunnya dicabut.

## Media

**`media`**

| Kolom | Tipe | Catatan |
| :- | :- | :- |
| `id` | text PK | |
| `kind` | text | `image`, `document` |
| `original_name` | text | Untuk pencarian di admin |
| `mime_type` | text | `image/webp`, `image/jpeg`, `image/png`, `application/pdf` |
| `size_bytes` | integer | |
| `width`, `height` | integer ? | Wajib untuk gambar, supaya halaman tidak bergeser saat dimuat |
| `variants` | text JSON | `[{"width":640,"key":"img/<id>/640.webp"},{"width":1600,"key":"img/<id>/1600.webp"}]` |
| `alt_text` | text | Wajib untuk gambar |
| `credit` | text ? | Nama fotografer |

## Akses dan jejak

**`admin_access`**

| Kolom | Tipe | Catatan |
| :- | :- | :- |
| `email` | text PK | Huruf kecil, tanpa spasi |
| `name` | text | |
| `role` | text | `editor`, `it` |
| `is_active` | integer | |
| `added_by` | text ? | |
| `created_at` | integer | |

**`audit_log`**: `id`, `actor_email`, `action` (`create`, `update`, `publish`, `archive`, `restore`, `access_change`), `entity_type`, `entity_id`, `created_at`. Hanya ditambah, tidak diubah.

**Tabel Better Auth**: `user`, `session`, `account`, `verification`. Buat dengan CLI Better Auth, jangan ditulis tangan. Jangan menambahkan peran ke tabel `user`; peran hanya ada di `admin_access`.

## Indeks

- `events (status, starts_at)`
- `posts (status, published_at)`
- `posts (event_id)`
- `board_members (period_id, division_id, sort_order)`
- `divisions (period_id, sort_order)`
- `audit_log (created_at)`

## Login dan hak akses

1. Hanya Google yang aktif. Email dan kata sandi dimatikan. Scope cukup `openid`, `email`, `profile`.
2. Hook `user.create.before` menolak email yang tidak aktif di `admin_access` atau belum terverifikasi.
3. Hook itu hanya berjalan saat akun dibuat. Karena itu `hooks.server` juga mencocokkan email sesi dengan `admin_access` pada setiap request `/admin`, lalu mengisi peran ke `event.locals`.
4. Menonaktifkan email juga menghapus semua sesinya.
5. Admin `it` aktif yang terakhir tidak bisa dinonaktifkan atau diturunkan perannya.
6. Admin IT pertama dimasukkan lewat perintah SQL di D1. Tidak ada halaman pendaftaran.

## Konten Tiptap

- `body_json` adalah sumber kebenaran. `body_html` hasil turunannya, dibuat server saat disimpan dengan `renderToHTMLString` dari `@tiptap/static-renderer/pm/html-string`. Renderer ini tidak membutuhkan DOM.
- Daftar extension dirakit eksplisit di satu modul yang dipakai editor dan server, supaya hasilnya sama (jangan memakai `StarterKit` bawaan Tiptap 3 karena otomatis menyertakan `Underline`, `Code`, dan `Strike`).
- Node dan mark yang diizinkan hanya yang ada di toolbar. JSON dengan jenis lain ditolak.
- Tautan hanya boleh `https:`, `http:`, atau `mailto:`. Dokumentasi renderer tidak menyebutkan sanitasi, jadi validasi dilakukan sebelum render dan diuji dengan tautan `javascript:` serta teks berisi `<script>`.
- Node gambar menyimpan `mediaId` (dan `caption` opsional). Karena `renderToHTMLString` berjalan sinkron, baris `media` terkait diambil dalam satu query sebelum render untuk menghasilkan `src` yang diawali `/media/`, lengkap dengan `srcset`, `width`, `height`, dan `alt`.

## Unggahan

1. Browser mengecilkan gambar ke lebar 640 dan 1600 piksel, lalu mengubahnya ke WebP. Penggambaran ulang di canvas juga membuang lokasi GPS dari foto.
2. Safari [belum bisa membuat WebP lewat canvas](https://caniuse.com/mdn-api_htmlcanvaselement_toblob_type_parameter_webp). Periksa `blob.type` hasilnya. Kalau bukan `image/webp`, muat `@jsquash/webp` saat itu juga (kecualikan `@jsquash/webp` dari `optimizeDeps` di Vite, dan izinkan `'wasm-unsafe-eval'` pada CSP halaman `/admin`). Kalau gagal, simpan JPEG.
3. Server memeriksa sesi, ukuran, dan byte awal file, bukan hanya nama atau MIME kiriman browser. Batas: gambar 2 MB per varian, PDF 10 MB. SVG ditolak.
4. Foto HEIC yang tidak bisa dibuka browser mendapat pesan: "Format foto ini belum didukung. Simpan sebagai JPG lalu unggah lagi."
5. Media yang masih dipakai tidak bisa dihapus. Pemeriksaannya mencakup kolom relasi dan `mediaId` di dalam `body_json`.

## Alamat media sebelum dan sesudah domain ada

| Tahap | Cara menyajikan |
| :- | :- |
| Sebelum domain | Rute `/media/[...key]` membaca R2 lewat binding, dengan cache panjang |
| Sesudah domain | `PUBLIC_MEDIA_BASE_URL` diisi, misalnya `https://media.domain.id`, dan `src` diarahkan ke sana |

Jangan memakai alamat `r2.dev`. Alamat itu [dibatasi lajunya dan ditujukan untuk pengembangan](https://developers.cloudflare.com/r2/buckets/public-buckets/).

Semua URL media dibuat oleh satu fungsi, `mediaUrl(key)`. Untuk `body_html`, awalan `/media/` diganti saat halaman dimuat, jadi konten lama tidak perlu dirender ulang. Nama file di R2 tidak pernah dipakai ulang.

## Cache

Pakai [Workers Cache](https://blog.cloudflare.com/workers-cache/) (`cache: { enabled: true }` di `cloudflare.config.ts`), yang tersedia di semua paket dan berjalan di `workers.dev`. Jangan memakai Cache API lama (`caches.default`).

- Rute publik mengirim `Cache-Control: public` dengan umur cache bersama paling lama satu jam dan umur browser paling lama satu menit, ditambah `Cache-Tag`, serta tidak pernah mengirim `Set-Cookie`. Untuk halaman yang memuat status kegiatan (`/`, `/kegiatan`, `/kegiatan/[slug]`), batasi umur cache bersama (`s-maxage`) ke `min(3600, detik_menuju_pergantian_status_berikutnya)` supaya tombol pendaftaran langsung hilang begitu kegiatan mulai.
- Tag: `events`, `event-<id>`, `posts`, `post-<id>`, `board`, `profile`, `settings`. Beranda memakai `home`.
- Setelah konten terbit, berubah, atau diarsipkan, hapus cache lewat `cache.purge({ tags: [...] })` dari `cloudflare:workers` dengan tag terkait dan `home`. Perubahan `site_settings` menghapus semuanya (`cache.purge({ purgeEverything: true })`).
- Penghapusan cache yang gagal tidak membatalkan penyimpanan. Beri tahu admin: "Tersimpan. Perubahan mungkin baru terlihat dalam satu jam."
- Uji di Worker yang sudah di-deploy, karena tes lokal tidak menjalankan cache ini.

## Batas paket gratis

| Layanan | Batas | Akibat untuk rancangan |
| :- | :- | :- |
| [Workers](https://developers.cloudflare.com/workers/platform/limits/) | 100.000 request per hari, 10 ms CPU per request | Render Tiptap saat simpan, bukan saat dibaca. Ukur CPU simpan dengan artikel panjang |
| [Workers Cache](https://developers.cloudflare.com/workers/cache/) | Hit tetap dihitung sebagai request, termasuk file statis | Jaga jumlah file JS dan CSS tetap sedikit |
| [D1](https://developers.cloudflare.com/d1/platform/pricing/) | 5 juta baris dibaca dan 100.000 baris ditulis per hari, 500 MB per database | Semua daftar memakai indeks dan `LIMIT` |
| [R2](https://developers.cloudflare.com/r2/pricing) | 10 GB penyimpanan per bulan, lewat dari itu ditagih | Batasi ukuran unggahan |

## Cadangan

D1 paket gratis menyimpan [riwayat pemulihan 7 hari](https://developers.cloudflare.com/d1/platform/limits/). Untuk jangka lebih panjang, admin IT mengekspor database setiap bulan dan sebelum setiap migrasi produksi. Ekspor memuat email pengurus, jadi jangan disimpan di repo.
