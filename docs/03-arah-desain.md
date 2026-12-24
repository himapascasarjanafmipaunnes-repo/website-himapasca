# Arah desain

## Gagasan utama

**Tanggal menjadi gambar.** Himpunan hidup dari kegiatan, dan setiap kegiatan pasti punya tanggal. Angka tanggal yang sangat besar di atas bidang warna menjadi tanda pengenal situs ini. Tampilan sudah utuh sebelum ada satu foto pun, dan foto yang datang belakangan mengisi tempat yang memang disiapkan.

**Foto diberi label seperti spesimen.** Setiap foto kegiatan punya keterangan faktual: nama kegiatan, tempat, tanggal, fotografer. Cara ini akrab bagi mahasiswa MIPA dan berguna bagi pengunjung.

## Yang diambil dari labs.google

Situs itu adalah rujukan selera, bukan templat.

| Yang terlihat di sana | Terjemahannya di sini |
| :- | :- |
| Satu layar berisi satu nama besar, satu kalimat, satu tombol | Layar pertama hanya berisi nama, satu kalimat, dan kegiatan terdekat |
| Karya asli yang menjadi hiasan | Foto dan poster kegiatan asli, bukan ilustrasi stok |
| Kalimat pendek dan langsung | Teks antarmuka maksimal satu kalimat per gagasan |

Yang tidak diambil: latar gelap, video otomatis, carousel, gambar miring melayang, tombol berbentuk pil.

## Warna

Tiga warna pertama adalah pilihan pemilik proyek. Ketiganya sangat terang: biru di atas putih hanya berkontras 1,52 banding 1. Karena itu ketiganya menjadi bidang latar, dan enam warna gelap pendamping di bawahnya dikunci untuk teks, garis, dan status.

| Token | Hex | Peran |
| :- | :- | :- |
| `--biru` | `#A2D2FF` | Bidang besar: layar pertama, kepala halaman |
| `--putih` | `#FEF9EF` | Latar halaman dan area baca |
| `--kuning` | `#FEE440` | Kegiatan terdekat dan satu tombol utama per layar |
| `--tinta` | `#14213D` | Teks, garis tegas, footer |
| `--tautan` | `#1D4E89` | Tautan, selalu bergaris bawah di dalam teks |
| `--redup` | `#4A5568` | Teks sekunder |
| `--garis` | `#5F6C84` | Batas kolom isian |
| `--galat` | `#A61B1B` | Pesan galat |
| `--berhasil` | `#1F6B45` | Pesan berhasil, tidak dipakai di atas biru |

Kontras terhitung (WCAG AA meminta 4,5 untuk teks biasa):

| Teks | di atas biru | di atas putih | di atas kuning |
| :- | -: | -: | -: |
| Tinta | 10,04 | 15,22 | 12,46 |
| Tautan | 5,27 | 7,99 | 6,55 |
| Redup | 4,73 | 7,17 | 5,87 |
| Galat | 4,72 | 7,16 | 5,86 |
| Berhasil | 4,06 | 6,16 | 5,05 |

Di footer berlatar tinta, teks memakai putih (15,22) atau biru (10,04).

Aturan pakai:

- Biru, putih, dan kuning tidak pernah menjadi warna teks di atas latar terang.
- Kuning maksimal satu bidang per layar. Kalau semuanya kuning, tidak ada yang penting.
- Warna rata. Tanpa gradien, transparansi, atau turunan warna baru.
- Status tidak boleh disampaikan dengan warna saja. Selalu ada tulisannya.
- Indikator fokus keyboard: garis luar 3 px `--tinta` dengan jarak 2 px. Di footer memakai `--kuning`.

## Tipografi

Satu keluarga huruf: **Schibsted Grotesk** (lisensi OFL), disimpan di situs sendiri lewat `@fontsource-variable/schibsted-grotesk`. Karakternya datang dari perbedaan ukuran yang ekstrem, bukan dari banyaknya jenis huruf.

| Peran | Ukuran | Tebal | Tinggi baris |
| :- | :- | :- | :- |
| Angka tanggal | `clamp(7rem, 24vw, 18rem)` | 700 | 0,8 |
| Nama himpunan di beranda | `clamp(2.25rem, 9vw, 8rem)` | 700 | 0,95 |
| Judul halaman | `clamp(2.25rem, 6vw, 4.5rem)` | 700 | 1,0 |
| Judul bagian | `1.75rem` | 600 | 1,2 |
| Isi artikel | `1.125rem` | 400 | 1,65 |
| Antarmuka | `1rem` | 400 atau 600 | 1,5 |
| Keterangan | `0.9375rem` | 400 | 1,45 |

- Lebar baris artikel maksimal 68 karakter.
- Huruf kapital biasa seperti dalam kalimat. Jangan memakai kapital semua, spasi huruf renggang, atau huruf monospace sebagai hiasan.
- Judul rata kiri. Batas bawah `2.25rem` (36 px) menjaga kata panjang seperti "Pengetahuan" atau "Pascasarjana" muat utuh dalam ruang 280 px pada layar 320 px (tepi 20 px) tanpa memotong kata di tengah atau meluber. Uji dengan nama himpunan yang panjang, misalnya "Himpunan Mahasiswa Matematika dan Ilmu Pengetahuan Alam", pada lebar 320 px.

## Tata letak

- Grid 12 kolom, lebar isi maksimal 1280 px, tepi 20 px di ponsel dan 48 px di desktop.
- Bidang warna membentang sampai tepi layar. Isinya mengikuti grid.
- Jarak memakai kelipatan 8. Antarbagian 64 px di ponsel dan 120 px di desktop.
- Sudut: 0 untuk bidang dan foto, 4 px untuk tombol dan kolom isian.
- Tanpa bayangan. Pemisah memakai bidang warna atau garis 1 px `--tinta`.
- Susunan tiap bagian sengaja berbeda. Kegiatan memakai angka besar, berita memakai baris teks, pengurus memakai daftar per divisi.

## Komponen

**Kegiatan terdekat.** Bidang kuning selebar layar. Angka tanggal di kiri, nama bulan di bawahnya, lalu judul, jam, tempat, dan tombol di kanan. Di ponsel, angka berada di atas.

**Baris kegiatan.** Tanggal di kolom kiri, judul dan tempat di tengah, foto kecil di kanan kalau ada. Tanpa foto, judul mengambil ruangnya. Dipisah garis, bukan kotak.

**Baris berita.** Judul dan tanggal. Hanya berita pertama yang menampilkan foto dan ringkasan.

**Pengurus.** Foto potret rasio 4:5 dengan nama dan jabatan di bawahnya. Kalau ada anggota satu divisi yang belum punya foto, seluruh divisi itu tampil sebagai daftar nama supaya tidak bolong-bolong.

**Foto dan label.** Foto memakai rasio asli di halaman detail dan 3:2 di daftar. Label di bawah foto, contoh isinya: "Kuliah lapangan, Kebun Raya, 14 September 2026. Foto: [nama]".

**Tombol.** Utama: latar kuning, teks tinta, garis tinta 1 px. Di atas bidang kuning, latarnya tinta dan teksnya putih. Kedua: hanya garis. Tinggi minimal 44 px. Teksnya kata kerja: "Daftar kegiatan", "Terbitkan".

**Header.** Nama singkat himpunan sebagai teks sampai logo tersedia. Di ponsel, tombol bertuliskan "Menu", bukan hanya ikon.

**Admin.** Token yang sama, tetapi lebih rapat dan tenang: latar putih, tanpa angka raksasa, tanpa bidang biru besar.

## Gerak

Hanya perubahan warna atau garis bawah selama 150 ms pada hover dan fokus. Tanpa animasi saat menggulir, angka menghitung naik, atau parallax. Ikuti `prefers-reduced-motion`.

## Suara tulisan

Tulis seperti pengurus menjelaskan kepada orang yang baru datang: fakta dulu, pendek, tanpa slogan.

| Hindari | Tulis |
| :- | :- |
| "Wadah inspirasi generasi unggul" | "Himpunan mahasiswa [jurusan] di FMIPA [kampus]." |
| "Jelajahi momen tak terlupakan kami" | "Kegiatan yang sudah selesai" |
| "Selengkapnya" berulang kali | Judulnya sendiri menjadi tautan |
| "Oops! Terjadi kesalahan" | "Berita gagal disimpan. Periksa koneksi, lalu coba lagi." |

## Larangan "AI slop"

Periksa setiap halaman terhadap daftar ini sebelum menutup tahap. Satu temuan berarti belum selesai.

- [ ] Gradien, kaca buram, cahaya neon, bercak warna kabur
- [ ] Deretan tiga kartu seragam dengan ikon, judul, dan dua baris teks
- [ ] Emoji atau ikon generik sebagai hiasan
- [ ] Label kecil berhuruf kapital di atas setiap judul
- [ ] Penomoran bagian 01, 02, 03 yang tidak punya arti urutan
- [ ] Statistik besar yang tidak diberikan pengurus
- [ ] Gambar buatan AI, foto stok, atau ilustrasi orang tanpa wajah
- [ ] Semua isi di tengah dengan kotak bersudut bulat dan berbayang
- [ ] Hiasan sains klise: atom, labu ukur, DNA, rumus acak di latar
- [ ] Teks yang tetap benar kalau nama himpunannya diganti organisasi lain

## Saat logo dan foto datang

- Logo: minta SVG atau PNG transparan minimal 1000 px, versi satu warna, dan versi berwarna. Uji di atas biru, putih, dan tinta.
- Kalau warna logo bentrok dengan palet, taruh logo di atas bidang putih. Jangan mengubah warna logo.
- Foto: utamakan orang yang sedang melakukan sesuatu. Satu foto kuat lebih berguna daripada sepuluh foto berbaris menghadap kamera.
- Pastikan orang di foto tidak keberatan dimuat, terutama anak-anak di kegiatan bakti sosial.
