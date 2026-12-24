# Struktur halaman

Pengunjung datang dengan pertanyaan. Setiap halaman publik harus menjawab satu pertanyaan utama di layar pertama, tanpa perlu menggulir.

## Halaman publik

| Rute | Pertanyaan yang dijawab | Isi |
| :- | :- | :- |
| `/` | Himpunan apa ini, dan apa yang terdekat? | Nama, satu kalimat penjelasan, kegiatan berikutnya, kegiatan lalu, berita terbaru |
| `/profil` | Siapa mereka dan apa tujuannya? | Penjelasan, sejarah, visi dan misi, dokumen resmi (PDF) |
| `/pengurus` | Siapa yang harus dihubungi? | Pengurus periode berjalan, dikelompokkan per divisi |
| `/pengurus/[periode]` | Siapa pengurus dulu? | Tampilan sama untuk periode lama, misalnya `/pengurus/2025-2026` |
| `/kegiatan` | Ada acara apa, kapan, di mana? | Mendatang di atas, lalu yang sudah selesai per tahun |
| `/kegiatan/[slug]` | Bagaimana cara ikut, atau apa hasilnya? | Tanggal, jam, tempat, peserta, tautan daftar, uraian, foto, berita terkait |
| `/berita` | Apa kabar terbaru? | Daftar menurut tanggal terbit, 12 per halaman (`?hal=2`) |
| `/berita/[slug]` | Apa isi beritanya? | Judul, tanggal, penulis, isi, kegiatan terkait |
| `/kontak` | Lewat mana menghubungi? | Kanal kontak, alamat sekretariat, tautan peta |
| `/sitemap.xml`, `/robots.txt` | | Untuk mesin pencari |

Navigasi utama: Profil, Pengurus, Kegiatan, Berita, Kontak. Nama himpunan di kiri menuju beranda. Tautan admin hanya ada di footer, tertulis "Masuk pengurus".

### Beranda

```
┌────────────────────────────────────────────┐
│ Nama himpunan      Profil Pengurus Kegiatan…│
│                                             │
│ NAMA HIMPUNAN,                 (bidang biru)│
│ sangat besar                                │
│ Satu kalimat: siapa dan untuk siapa.        │
├──────────────────────┬──────────────────────┤
│ 14                   │ Judul kegiatan       │
│ September            │ Jam, tempat          │
│ (bidang kuning)      │ Lihat kegiatan       │
├──────────────────────┴──────────────────────┤
│ Kegiatan yang sudah selesai: 1 besar + 3    │
│ Berita: 3 baris judul dan tanggal           │
│ Footer: kontak lengkap                      │
└────────────────────────────────────────────┘
```

Aturan isi beranda:

- Bidang kuning berisi kegiatan mendatang yang paling dekat. Kalau tidak ada, tampilkan berita terbaru di tempat itu. Kalau berita juga kosong, bidang itu tidak dirender.
- Bagian tanpa isi tidak dirender. Jangan menampilkan "Belum ada data" di beranda.
- Tidak ada bagian statistik, testimoni, sponsor, atau ajakan bergabung kecuali diminta.

### Kegiatan

- Status dihitung dari waktu, tidak disimpan: mendatang, berlangsung, selesai. Admin hanya bisa menandai "dibatalkan".
- Kegiatan yang dibatalkan tetap tampil dengan tulisan "Dibatalkan" sampai tanggalnya lewat.
- Tombol daftar hilang setelah kegiatan mulai atau tautan pendaftaran kosong.
- Setelah selesai, halaman yang sama dipakai untuk dokumentasi. URL tidak berubah.
- Tampilkan zona waktu, misalnya "09.00 WIB".

### Pengurus

- Urutan divisi dan orang ditentukan admin.
- Tanpa foto, tampilkan nama dan jabatan saja. Jangan memakai avatar inisial atau siluet.
- Jangan menampilkan NIM, nomor pribadi, atau email pribadi.

### Kontak

Tidak ada formulir di MVP. Formulir butuh penangkal spam dan orang yang rutin membacanya, sedangkan tautan WhatsApp, email, dan Instagram langsung sampai ke pengurus.

### Keadaan khusus

| Keadaan | Yang tampil |
| :- | :- |
| 404 | "Halaman ini tidak ada." Lalu tautan ke Kegiatan, Berita, dan Kontak |
| 500 | "Situs sedang bermasalah. Coba muat ulang beberapa menit lagi." |
| Daftar kegiatan kosong | "Belum ada kegiatan yang dijadwalkan." Lalu tautan ke kanal kontak |
| Draf dibuka publik | 404 |

## Halaman admin

| Rute | Peran | Fungsi |
| :- | :- | :- |
| `/admin/masuk` | semua | Satu tombol: "Masuk dengan Google" |
| `/admin` | editor, it | Draf yang belum terbit, kegiatan terdekat, tombol tulis baru |
| `/admin/kegiatan`, `/admin/kegiatan/[id]` | editor, it | Daftar dan formulir kegiatan |
| `/admin/berita`, `/admin/berita/[id]` | editor, it | Daftar dan formulir berita |
| `/admin/pengurus` | editor, it | Periode, divisi, orang, urutan |
| `/admin/profil` | editor, it | Isi halaman profil dan dokumen |
| `/admin/kontak` | editor, it | Identitas himpunan, kanal kontak, logo |
| `/admin/media` | editor, it | Semua gambar dan dokumen, serta tempat pemakaiannya |
| `/admin/akses` | it | Whitelist Gmail dan peran |
| `/admin/berita/[id]/pratinjau`, `/admin/kegiatan/[id]/pratinjau` | editor, it | Tampilan publik dari draf |

### Alur menulis untuk admin non-IT

1. Klik "Tulis berita". Isi judul. Slug dibuat otomatis dan baru terlihat di "Pengaturan lanjutan".
2. Tulis isi. Toolbar hanya memuat: judul bagian, subjudul, tebal, miring, tautan, daftar, daftar bernomor, kutipan, gambar.
3. Sisipkan gambar. Teks alternatif wajib diisi, dengan contoh di bawah kolomnya.
4. Klik "Simpan draf", "Pratinjau", atau "Terbitkan".
5. Setelah terbit, muncul "Berita sudah terbit" dan tautan ke halamannya.

Ketentuan formulir:

- Meninggalkan halaman dengan perubahan yang belum disimpan memunculkan peringatan.
- Galat muncul di samping kolomnya dan isian tidak hilang.
- Kalau orang lain sudah mengubah data yang sama, simpan ditolak dengan pesan: "Konten ini baru diubah oleh [nama]. Salin tulisanmu, lalu muat ulang."
- Tidak ada hapus permanen untuk berita dan kegiatan. Tombolnya "Arsipkan", dan bisa dikembalikan.
- Admin harus bisa dipakai di ponsel, karena pengurus sering mengunggah dari lokasi acara.

### Akun yang tidak terdaftar

Setelah login Google dengan email di luar whitelist, tampilkan: "Email [alamat] belum terdaftar sebagai pengurus. Minta admin IT menambahkannya." Tidak ada akun yang dibuat.

## Di luar MVP

Pencarian, komentar, formulir kontak, pendaftaran acara di dalam situs, akun anggota, dua bahasa, mode gelap, notifikasi, statistik pengunjung.
