# SIMOBILE

Prototipe aplikasi kasir mobile untuk warung "Toko Makmur Jaya", dibuat dengan Ionic Angular. Pemilik warung bisa melihat ringkasan penjualan hari ini, mencari barang sambil mengetik, menambah dan mengubah data barang, lalu mencatat transaksi dari ponsel. Data produk dan transaksi disimpan di server lewat API PHP, dan salinan produk disimpan di perangkat supaya daftar produk tetap bisa dilihat tanpa internet. Lokasi cabang toko tampil di peta.

Proyek ini dikerjakan untuk UTS dan UAS mata kuliah Hybrid Mobile Programming, Universitas Surabaya (Gasal 2026/27), oleh tim empat orang dalam satu repo. Kode aplikasinya ada di folder `project_uts`: itu aplikasi UTS yang dilanjutkan menjadi UAS, jadi namanya tidak diganti supaya riwayat commit tetap utuh. Backend PHP ada di `backend`, dan dokumentasi di `docs`.

## Tampilan

Tangkapan layar diambil dari aplikasi yang berjalan, lebar 390 px.

| Dashboard | Produk dan pencarian | Detail produk |
|---|---|---|
| ![Dashboard mode terang](docs/screenshots/dashboard-terang.png) | ![Daftar produk dengan pencarian "ber"](docs/screenshots/produk-pencarian.png) | ![Detail produk](docs/screenshots/detail-produk.png) |

| Form dengan pesan error | Keranjang | Dashboard mode gelap |
|---|---|---|
| ![Form tambah barang dengan pesan error](docs/screenshots/form-error.png) | ![Keranjang](docs/screenshots/keranjang.png) | ![Dashboard mode gelap](docs/screenshots/dashboard-gelap.png) |

| Riwayat transaksi |
|---|
| ![Riwayat transaksi](docs/screenshots/riwayat.png) |

## Fitur yang berhasil diimplementasikan

Status ditentukan dari hasil klik langsung di browser (Edge, lebar 390 px), baik lewat `npm start` maupun build produksi.

| No | Fitur | Status | Catatan |
|---|---|---|---|
| 1 | Navigasi Tab (4 tab) dalam Drawer (Pengaturan, Tentang Aplikasi, Logout) | Berfungsi | Tab: Dashboard, Produk, Keranjang, Riwayat. Logout mengosongkan keranjang dan kembali ke Dashboard, karena belum ada login |
| 2 | Dashboard: jumlah produk, transaksi hari ini, produk terlaris | Berfungsi | "Transaksi hari ini" ditafsirkan sebagai total rupiah transaksi hari ini. Dihitung server lewat `ringkasan.php`, ada indikator memuat dan pesan error dengan tombol coba lagi |
| 3 | Pencarian produk real-time dengan `ngModel` | Berfungsi | Mencari di nama, kategori, jumlah stok (cocok sebagian, jadi `1` juga menemukan stok 10), dan kata `habis` untuk produk bernilai stok 0. Ada keadaan "Produk tidak ditemukan" |
| 4 | Detail produk lewat route parameter `:id` | Berfungsi | Menampilkan stok, harga beli, harga jual. Id yang tidak ada menampilkan pesan dan tombol kembali |
| 5 | Gambar default dan tombol tambah nonaktif saat stok 0 | Berfungsi | Gambar default berupa SVG di dalam kode. Klik "Tambah" tidak ikut membuka detail |
| 6 | Form tambah dan ubah produk (Reactive Form) dengan validasi per field | Berfungsi | Nama wajib, kategori wajib, harga bilangan bulat lebih dari 0, stok bilangan bulat tidak negatif, alamat foto boleh kosong. Isian yang sudah ada tidak hilang saat ada kesalahan |
| 7 | Logic data dipisah ke service | Berfungsi | 8 service: `ProductService`, `DexieService`, `KeranjangService`, `TransactionService`, `CabangService`, `FotoService`, `TemaService`, `AnimasiService` |
| 8 | Tema hijau-kuning dan mode gelap/terang | Berfungsi | Tombol mode gelap ada di Pengaturan dan di header Produk. Pilihan tema disimpan di Local Storage dan tetap ada setelah aplikasi dibuka ulang |
| 9 | Animasi (3) | Berfungsi | Muncul bertahap di detail produk, getar pada kolom form yang salah, kartu keranjang muncul dari bawah. Terbukti terpanggil lewat Web Animations API. Gerakannya belum ditonton langsung di perangkat |
| 10 | Keranjang dan konfirmasi transaksi | Berfungsi | Pilih pelanggan, lalu "Konfirmasi Transaksi" mengurangi stok dan menyimpan transaksi ke server. Kalau penyimpanan gagal setelah stok berkurang, transaksi ditahan di perangkat dan bisa dikirim ulang tanpa tercatat dua kali |
| 11 | Riwayat transaksi dan detailnya | Berfungsi | Daftar terbaru di atas diambil dari server. Detail menampilkan pelanggan dan barang dari satu JSON bersarang |
| 12 | Data dummy | Berfungsi | 11 produk, harga Rp 1.000 sampai Rp 65.000, stok 0 sampai 100 (dua produk stok 0), 5 kategori, 3 pelanggan, 3 cabang. Semuanya di `backend/produk.sql` dan `backend/transaksi.sql` |
| 13 | Web service untuk produk dan transaksi (UAS) | Berfungsi | Tidak ada lagi data di memori. Setiap pemanggilan API punya indikator memuat dan pesan error yang jelas |
| 14 | Peta cabang dengan Leaflet (UAS) | Berfungsi | Menu Peta Cabang di drawer. 3 marker dari `cabang.php`, klik marker atau baris daftar menampilkan nama, alamat, dan jam operasional. Saat server tidak bisa dihubungi, data cabang terakhir tampil dari Local Storage |
| 15 | CRUD produk lewat API (UAS) | Berfungsi | Tambah, ubah, dan hapus tersimpan di MySQL lewat PHP. Hapus meminta konfirmasi. Ubah ditolak kalau data produk sudah diubah dari tempat lain, supaya stok yang baru tidak tertimpa data lama |
| 16 | Local Storage (UAS) | Berfungsi | Menyimpan pilihan tema, isi keranjang yang belum di-checkout, transaksi yang menunggu dikirim ulang, dan salinan daftar cabang. Isi keranjang dan tema tetap ada setelah halaman dimuat ulang |
| 17 | Kamera untuk foto produk (UAS) | Belum diuji di perangkat | Form produk memakai Capacitor Camera. Kalau izin kamera ditolak atau pengambilan dibatalkan, muncul pesan dan form tetap bisa dipakai. Foto diunggah ke `upload_image.php` di folder hosting NRP 160424202, bukan di folder API produk |
| 18 | IndexedDB untuk mode offline (UAS) | Berfungsi | Daftar produk disalin ke IndexedDB dengan Dexie. Tanpa internet, daftar terakhir tampil dengan pemberitahuan, dan diambil ulang otomatis saat koneksi kembali. Lihat bagian Mode offline |
| 19 | PWA (UAS) | Berfungsi di build produksi | Manifest, service worker, dan halaman fallback "Tidak ada koneksi internet" dengan tombol Masuk mode offline. Ikon dan splash screen dirancang sendiri (motif barcode hijau-kuning): 8 ukuran ikon PNG, ikon SVG, ikon maskable, splash bawaan Android dari manifest, 9 gambar splash iPhone, dan splash di dalam aplikasi sampai Angular siap. Lihat bagian PWA |

### Batasan yang disengaja

- Saat offline, produk hanya bisa dilihat. Tambah, ubah, hapus, dan checkout ditolak dengan pesan. Dashboard dan Riwayat menampilkan pesan error, tidak ada salinan offline.
- Gambar peta berasal dari server OpenStreetMap dan butuh internet. Tanpa internet, marker dan daftar cabang tetap tampil, petanya abu-abu.
- Nama, alamat, dan koordinat tiga cabang adalah data contoh di Surabaya. Ganti di tabel `cabang` dengan data toko yang sebenarnya.
- Menu Logout belum terhubung ke login karena belum ada autentikasi.
- Ikon dan splash belum dicoba di HP Android atau iPhone sungguhan. Gambar splash iPhone hanya untuk 9 ukuran layar potret yang umum, dan layar lain memakai splash bawaan Safari.
- Membuka alamat dalam seperti `/produk` langsung di server (tanpa lewat alamat utama) menghasilkan 404, karena server belum mengarahkan semua alamat ke `index.html`. Setelah service worker aktif, ini tidak terjadi.
- Foto produk dari kamera tersimpan di folder hosting NRP 160424202. Kalau folder itu dipindah atau dibersihkan, foto produk tidak tampil.
- Belum diuji di perangkat Android atau iOS sungguhan.

## Teknologi

| Bagian | Versi |
|---|---|
| Ionic (`@ionic/angular`) | ^9.0.0 |
| Angular | 22.1.7 |
| TypeScript | ~6.0.0 |
| Node.js yang dipakai saat pengembangan | v24.21.0 |

## Instalasi

Syarat: Node.js dan npm, serta Git.

```bash
git clone https://github.com/abbyshawty/HMP-Saya-Akan-Lawan-.git
cd HMP-Saya-Akan-Lawan-/project_uts
npm install
```

## Backend (API produk)

PHP dan MySQL di hosting kelas. Berkasnya ada di folder `backend/`.

1. Buka http://ubaya.fun/phpmyadmin, login dengan akun hosting kelas (`hybrid_NRP`), pilih databasenya, lalu jalankan isi `backend/produk.sql` di tab SQL.
2. Salin `backend/config.example.php` menjadi `backend/config.php`, lalu isi username, password, dan nama database.
3. Jalankan isi `backend/transaksi.sql` di tab SQL yang sama, setelah `produk.sql`. Berkas ini membuat tabel `pelanggan`, `transaksi`, `transaksi_item`, dan `cabang` beserta isinya.
4. Upload semua berkas `.php` di `backend/` ke `/var/www/html/hybrid/160424142/` lewat WinSCP atau FileZilla (host `103.16.116.155`, port 22, user `hybrid_NRP`).
5. Buka https://ubaya.fun/hybrid/160424142/products.php. Hasilnya harus berupa JSON berisi 11 produk. Lalu buka `cabang.php`, hasilnya JSON berisi 3 cabang.

API yang dipakai aplikasi sekarang sudah online, jadi langkah di atas hanya perlu kalau memasang backend sendiri. Kalau memakai akun hosting lain, ganti juga `API_URL` di `project_uts/src/app/services/product.service.ts`.

| Endpoint | Metode | Parameter | Fungsi |
|---|---|---|---|
| `products.php` | GET | - | daftar produk |
| `new_product.php` | POST | nama, kategori, hargaBeli, hargaJual, stok, gambar | tambah |
| `update_product.php` | POST | id dan semua parameter di atas | ubah |
| `delete_product.php` | POST | id | hapus |
| `reduce_stock.php` | POST | items (JSON `[{"id":1,"qty":2}]`) | kurangi stok saat checkout |
| `pelanggan.php` | GET | - | daftar pelanggan untuk pilihan di Keranjang |
| `new_transaksi.php` | POST | kode (waktu dalam milidetik dan id pelanggan), pelanggan_id, items (JSON `[{"id":1,"nama":"Beras 5kg","harga":65000,"qty":2}]`) | simpan transaksi. Total dihitung server. Kode yang sama dikirim dua kali tidak membuat transaksi kedua |
| `transaksi.php` | GET | - | daftar ringkas transaksi, terbaru di atas |
| `transaksi_detail.php` | GET | id | satu transaksi dengan pelanggan dan barangnya (JSON bersarang) |
| `ringkasan.php` | GET | - | penjualan hari ini dan produk terlaris untuk Dashboard |
| `cabang.php` | GET | - | daftar cabang: nama, alamat, jam operasional, koordinat |

Contoh JSON bersarang dari `transaksi_detail.php?id=1`, dibaca aplikasi dengan interface `TransaksiDetail` di `transaction.service.ts`:

```json
{
  "id": 1,
  "tanggal": "2026-12-15T19:06:10+07:00",
  "total": 140500,
  "pelanggan": { "id": 1, "nama": "Bu Sari", "telepon": "081234567801", "alamat": "Jl. Raya Kalirungkut 12, Surabaya" },
  "items": [
    { "id": 1, "nama": "Beras 5kg", "harga": 65000, "qty": 2 },
    { "id": 4, "nama": "Indomie Goreng", "harga": 3500, "qty": 3 }
  ]
}
```

Id yang tidak ada dijawab `{"result": "fail", "message": "Transaksi tidak ditemukan"}`.

## Mode offline

Setiap daftar produk yang berhasil diambil disalin ke IndexedDB (Dexie, database `SimobileDB`). Kalau server tidak bisa dihubungi, aplikasi menampilkan salinan itu beserta pemberitahuan. Selama offline, server dicoba lagi tiap 10 detik, jadi daftar diperbarui sendiri saat koneksi kembali.

Cara mencoba: buka tab Produk sampai daftar muncul, lalu di DevTools pilih Network > Offline. Tambah, ubah, hapus, dan checkout ditolak dengan pesan saat offline.

## PWA

Aplikasi bisa dipasang ke layar utama dan punya halaman fallback saat dibuka tanpa internet. Service worker hanya aktif di build produksi, bukan di `npm start`.

1. Jalankan `npm run build`. Hasilnya di folder `www`.
2. Sajikan folder `www` lewat server web biasa, atau unggah isinya ke hosting. Versi tim ada di https://pwa160424142.ubaya.fun (isi `www` diunggah ke `/var/www/html/pwa/160424142/`).
3. Buka alamat utamanya sekali dengan internet, tunggu daftar produk muncul sekitar 10 detik, lalu matikan internet dan muat ulang. Halaman fallback tampil, dan tombol **Masuk mode offline** membuka daftar produk dari IndexedDB.
4. Di Chrome Android, menu titik tiga lalu **Instal aplikasi**. Di iPhone, Safari lalu **Tambah ke Layar Utama**.

Untuk demo, mulai dari alamat utama, bukan dari alamat dalam.

**Ikon dan splash.** Motifnya batang barcode karena aplikasi ini mencatat barang dan stok. Hijau `#2E7D32` dan kuning `#F4B400` mengikuti tema aplikasi, dan satu batang kuning menjadi aksen. Berkasnya:

| Berkas | Fungsi |
|---|---|
| `public/icons/icon-*.png`, `icon.svg` | ikon aplikasi. Ukuran 192 dan 512 juga dipakai sebagai ikon maskable, motifnya ada di zona aman |
| `public/manifest.webmanifest` | nama, `theme_color` dan `background_color` hijau. Android membuat splash dari warna latar ini ditambah ikon 512 |
| `public/splash/splash-*.png` | splash iPhone (`apple-touch-startup-image` di `index.html`) |
| `src/index.html` | `apple-touch-icon`, tag iOS, dan splash di dalam `<app-root>` yang diganti Angular saat siap |

## Menjalankan

```bash
npm start
```

Buka http://localhost:4200 di browser. Untuk tampilan ponsel, buka DevTools, aktifkan mode perangkat (Ctrl+Shift+M di Chrome), dan pilih lebar sekitar 390 px.

Build produksi (hasilnya masuk ke folder `www`):

```bash
npm run build
```

## Struktur proyek

Semua perintah npm dijalankan dari folder `project_uts`.

```text
project_uts/src/
  app/
    tabs/               halaman Tab dengan 4 tombol tab
    dashboard/          tab Dashboard
    produk/             tab Produk: daftar dan pencarian
    cart/               tab Keranjang
    transaksi/          tab Riwayat: daftar transaksi
    produk-detail/      detail produk (rute produk/:id)
    produk-form/        form tambah dan ubah produk
    transaksi-detail/   detail transaksi (rute transaksi/:id)
    pengaturan/         Pengaturan: tombol mode gelap
    cabang/             Peta Cabang (Leaflet), dibuka dari drawer
    tentang/            Tentang Aplikasi
    services/           service data (produk, transaksi, cabang, keranjang), IndexedDB (Dexie), foto, tema, dan animasi
    shared/             format rupiah, gambar default, validator form
  theme/variables.scss  palet warna terang dan gelap
  global.scss           gaya global
```

Penjelasan arsitektur dan alur data ada di [docs/arsitektur.md](docs/arsitektur.md).

## Keputusan desain

- **Tema:** hijau `#2E7D32` sebagai warna utama dan kuning `#F4B400` sebagai aksen (secondary dan warning, juga garis fokus keyboard di mode gelap). Merah `#C62828` hanya untuk pesan salah dan stok habis. Pasangan warna teks dan latar yang utama sudah dihitung rasio kontrasnya, semuanya di atas 4,5 : 1 di mode terang dan gelap.
- **Mode gelap:** `TemaService` menambah kelas `ion-palette-dark` pada elemen `html`. Kelas itu menimpa variabel warna di `variables.scss` dan mengaktifkan palet gelap bawaan Ionic. Pilihannya ditulis ke Local Storage (kunci `app_tema`) dan dibaca lagi saat aplikasi dibuka.
- **Target sentuh:** semua tombol dan nama produk di daftar setinggi minimal 44 px supaya mudah dipencet jari, diatur satu kali di `global.scss`.
- **Animasi:** muncul bertahap di detail produk supaya mata mengikuti urutan isi, getar pada kolom form yang salah supaya mata tertarik ke kolom itu, kartu keranjang muncul dari bawah saat tab dibuka. Semuanya dilewati kalau pengguna mengaktifkan `prefers-reduced-motion`.
- **Form:** harga dan stok memakai input teks, bukan `type="number"`, supaya huruf yang diketik tetap terbaca validator dan mendapat pesan, bukan dibuang diam-diam. Saat simpan gagal, form tidak dikosongkan dan semua kolom yang salah diberi pesan.

## Tim

| Anggota | Akun GitHub | NRP | Bagian |
|---|---|---|---|
| Michael | Freakdih | 160424018 | UTS: struktur navigasi, pencarian produk, riwayat transaksi. UAS: PWA (manifest, service worker, halaman fallback offline) dan model JSON bersarang untuk detail transaksi |
| Nadya | s160424202-star (juga memakai nama Nadyaaa) | 160424202 | UTS: dashboard, keranjang dan checkout. UAS: Local Storage untuk keranjang dan tema, kamera untuk foto produk |
| Velyn | Fellina-Ivanka | 160424184 | UTS: detail produk, form tambah dan ubah, animasi. UAS: API pelanggan, transaksi, dan ringkasan di backend, peta cabang dengan Leaflet, pencarian berdasarkan stok |
| Abby | abbyshawty | 160424142 | UTS: property dan event binding, Angular service, tema dan mode gelap. UAS: CRUD produk lewat API, IndexedDB untuk mode offline, ikon dan splash PWA |

Pembagian UAS disusun dari riwayat commit. Perbaikan lintas bagian (tampilan iPhone, target sentuh, README) dikerjakan Abby lewat Pull Request terpisah.

Aturan kerja tim ada di [docs/kontribusi.md](docs/kontribusi.md).

## Rencana berikutnya

- Autentikasi untuk menu Logout.
- Salinan offline untuk Dashboard dan Riwayat.
