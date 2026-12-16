# Arsitektur

Aplikasi memakai Ionic Angular dengan NgModule. Tiap halaman punya modul dan rute sendiri yang dimuat saat dibutuhkan (lazy loading). Aturan utamanya: **halaman hanya menampilkan data dan menangkap aksi pengguna, semua pengelolaan data ada di service.**

Aplikasi berjalan tanpa `zone.js`. Karena itu halaman di dalam Tab memanggil `detectChanges()` pada `ionViewWillEnter()` supaya tampilan ikut berubah saat tab dibuka lagi.

## Halaman dan service

Panah menunjukkan komponen yang meng-inject service lewat constructor.

```mermaid
flowchart LR
  subgraph Halaman
    App["Drawer (AppComponent)"]
    Dashboard
    Produk
    Detail["Detail produk"]
    Form["Form produk"]
    Keranjang
    Riwayat
    RincianTransaksi["Detail transaksi"]
    Pengaturan
    Cabang["Peta Cabang"]
  end
  subgraph Service
    ProductService
    KeranjangService
    TransactionService
    TemaService
    AnimasiService
    CabangService
  end
  App --> KeranjangService
  Dashboard --> ProductService
  Dashboard --> TransactionService
  Produk --> ProductService
  Produk --> KeranjangService
  Produk --> TemaService
  Detail --> ProductService
  Detail --> KeranjangService
  Detail --> AnimasiService
  Form --> ProductService
  Form --> AnimasiService
  Keranjang --> KeranjangService
  Keranjang --> TransactionService
  Keranjang --> ProductService
  Riwayat --> TransactionService
  RincianTransaksi --> TransactionService
  Pengaturan --> TemaService
  Cabang --> CabangService
```

Semua service ada di `project_uts/src/app/services/` dan memakai `providedIn: 'root'`.

| Service | Tanggung jawab |
|---|---|
| `ProductService` | Memuat daftar produk dari `products.php`, mencari, dan mengirim tambah, ubah, hapus, serta pengurangan stok ke API. Menyimpan status memuat dan offline, dan mencoba server lagi tiap 10 detik selama offline. |
| `DexieService` | Menyalin daftar produk ke IndexedDB (database `SimobileDB`) dan membacanya saat server tidak bisa dihubungi. |
| `FotoService` | Mengunggah foto produk dari kamera ke `upload_image.php`. |
| `KeranjangService` | Menyimpan isi keranjang, menjaga jumlah tidak melebihi stok, dan menghitung total dan jumlah barang. |
| `TransactionService` | Memanggil API pelanggan, transaksi, detail transaksi (JSON bersarang), ringkasan Dashboard, dan simpan transaksi. Tidak menyimpan data sendiri. |
| `CabangService` | Mengambil daftar cabang dari `cabang.php` dan menyimpan salinan terakhir di Local Storage untuk saat server tidak bisa dihubungi. |
| `TemaService` | Menyimpan status mode gelap dan memasang atau melepas kelas `ion-palette-dark` pada elemen `html`. |
| `AnimasiService` | Membungkus `AnimationController` untuk animasi muncul bertahap, getar, dan membesar, dan melewatinya bila `prefers-reduced-motion` aktif. |

Berkas bersama di `project_uts/src/app/shared/`: `format.ts` (format rupiah dan gambar default) dan `validators.ts` (aturan validasi form).

## Navigasi

Rute dibagi dua. Halaman utama berada di dalam halaman Tab (`tabs/tabs-routing.module.ts`), halaman lain berdiri sendiri di `app-routing.module.ts`. `AppComponent` membungkus semuanya dengan `ion-menu` (Drawer) berisi Peta Cabang, Pengaturan, Tentang Aplikasi, dan Logout. Setiap halaman Tab punya `ion-menu-button` untuk membuka Drawer, dan Pengaturan serta Tentang Aplikasi punya tombol kembali.

| Alamat | Halaman | Di dalam Tab |
|---|---|---|
| `/` dan alamat yang tidak dikenal | diarahkan ke `/dashboard` | - |
| `/dashboard` | Dashboard | ya |
| `/produk` | Daftar produk dan pencarian | ya |
| `/cart` | Keranjang | ya |
| `/transaksi` | Riwayat transaksi | ya |
| `/produk/:id` | Detail produk | tidak |
| `/produk-form` | Form tambah produk | tidak |
| `/produk-form/:id` | Form ubah produk | tidak |
| `/transaksi/:id` | Detail transaksi | tidak |
| `/cabang` | Peta Cabang | tidak |
| `/pengaturan` | Pengaturan | tidak |
| `/tentang` | Tentang Aplikasi | tidak |

Id yang tidak ada (misalnya `/produk/999`) menampilkan pesan "tidak ditemukan" dengan tombol kembali.

## Alur checkout

Urutan di bawah mengikuti `cart.page.ts`, tombol "Konfirmasi Transaksi". Pelanggan harus dipilih lebih dulu.

```mermaid
sequenceDiagram
  participant K as Halaman Keranjang
  participant P as ProductService
  participant T as TransactionService
  participant C as KeranjangService
  K->>P: kurangiStok(barang) lewat reduce_stock.php
  K->>K: simpan transaksi tertunda (dengan kode unik) di Local Storage
  K->>C: kosongkan()
  K->>T: simpanTransaksi(kode, pelanggan, barang) lewat new_transaksi.php
  K->>K: hapus transaksi tertunda, tampilkan "Checkout Berhasil!"
```

Stok dikurangi lebih dulu, jadi kalau `new_transaksi.php` gagal, transaksinya tetap tersimpan di perangkat dan tombol "Kirim ulang" muncul di Keranjang. Kodenya dibuat sekali, dan server menolak kode ganda dengan jawaban sukses, jadi kirim ulang setelah jawaban server hilang tidak mencatat transaksi dua kali.

Riwayat dan Dashboard selalu membaca ulang dari server saat halamannya dibuka. Penjualan hari ini dan produk terlaris dihitung di database oleh `ringkasan.php`.

## Data produk dan mode offline

`ProductService` adalah satu-satunya pintu data produk. Alurnya:

1. `muat()` mengambil `products.php`. Kalau berhasil, daftar dipakai dan disalin ke IndexedDB lewat `DexieService`.
2. Kalau gagal (server mati atau tanpa internet), daftar dibaca dari IndexedDB, dan `offline` bernilai benar sehingga halaman menampilkan pemberitahuan.
3. Event `online` pada `window` memanggil `muat()` lagi, itulah sinkronisasi otomatisnya.
4. Tambah, ubah, hapus, dan kurangi stok lewat `kirim()`. Saat offline, `kirim()` menolak dengan pesan tanpa memanggil server. Setelah berhasil, daftar dimuat ulang.
5. Saat mengubah produk, aplikasi mengirim juga data lama yang dibaca waktu form dibuka. `update_product.php` mengunci barisnya dan menolak perubahan kalau datanya sudah berbeda.

## PWA

`@angular/service-worker` aktif di build produksi (`ngsw-config.json`). Manifest ada di `project_uts/public/manifest.webmanifest`, ikon di `public/icons/` dan gambar splash iPhone di `public/splash/`. Splash di dalam aplikasi adalah markup di dalam `<app-root>` pada `index.html`, yang otomatis diganti saat Angular selesai dimuat. Saat aplikasi dibuka tanpa internet, `app.component` menampilkan halaman "Tidak ada koneksi internet" dengan tombol untuk masuk ke mode offline, yang membuka daftar produk dari IndexedDB.

## Kamera

Form produk memanggil `Camera.getPhoto` dari Capacitor. Kalau izin ditolak atau pengambilan dibatalkan, form menampilkan pesan dan tetap bisa dipakai. Foto yang diambil dikirim lewat `FotoService`, lalu alamat gambarnya disimpan di kolom `gambar` produk.

## Peta cabang

`CabangPage` membuat peta Leaflet setelah halaman terlihat (`ionViewDidEnter`), karena Leaflet menghitung ukuran dari wadahnya. Ubin peta dari OpenStreetMap. Marker memakai `L.icon` dengan gambar `assets/penanda-cabang.svg`, yang ikut di-cache PWA setelah pernah tampil. Isi popup dibuat dari elemen DOM dengan `textContent`, bukan string HTML, supaya teks dari server tidak dibaca sebagai HTML. Data cabang diambil lewat `CabangService`, dan salinan terakhirnya disimpan di Local Storage.

## Tema dan mode gelap

Palet warna ada di `project_uts/src/theme/variables.scss`: variabel Ionic untuk mode terang di `:root`, dan penimpaan untuk mode gelap di bawah kelas `.ion-palette-dark`. `project_uts/src/global.scss` mengimpor `dark.class.css` bawaan Ionic dan menambah gaya global (bar atas, tombol, kartu, garis fokus keyboard).

Mode gelap diaktifkan oleh `TemaService.atur()`, yang menambah atau melepas kelas `ion-palette-dark` pada elemen `html`. Tombolnya ada di halaman Pengaturan dan di header halaman Produk. Pilihannya ditulis ke Local Storage (kunci `app_tema`) dan dibaca lagi saat aplikasi dibuka.

## Data dummy

Data awal ada di `backend/produk.sql` dan `backend/transaksi.sql`: 11 produk dalam 5 kategori (Sembako, Makanan, Minuman, Kebersihan, Lainnya). Harga jual dari Rp 1.000 sampai Rp 65.000, stok dari 0 sampai 100, dan dua produk berstok 0 (Gula Pasir 1kg dan Sampo Sachet). Semua produk tanpa alamat foto, jadi memakai gambar default. Selain itu ada 3 pelanggan dan 3 cabang contoh.
