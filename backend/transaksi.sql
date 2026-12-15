-- Jalankan setelah produk.sql. Semua tabel memakai InnoDB karena transaksi database dan foreign key.

CREATE TABLE `pelanggan` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `nama` varchar(100) NOT NULL,
  `telepon` varchar(20) NOT NULL,
  `alamat` varchar(200) NOT NULL
) ENGINE=InnoDB;

-- kode dibuat aplikasi (UUID) untuk satu transaksi. UNIQUE supaya kirim ulang tidak menggandakan transaksi.
CREATE TABLE `transaksi` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `kode` varchar(36) NOT NULL UNIQUE,
  `pelanggan_id` int NOT NULL,
  `tanggal` datetime NOT NULL,
  `total` int NOT NULL,
  FOREIGN KEY (`pelanggan_id`) REFERENCES `pelanggan` (`id`)
) ENGINE=InnoDB;

-- nama dan harga disalin saat transaksi, jadi riwayat tidak berubah kalau produknya diubah atau dihapus.
CREATE TABLE `transaksi_item` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `transaksi_id` int NOT NULL,
  `produk_id` int NOT NULL,
  `nama` varchar(100) NOT NULL,
  `harga` int NOT NULL,
  `qty` int NOT NULL,
  FOREIGN KEY (`transaksi_id`) REFERENCES `transaksi` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `cabang` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `nama` varchar(100) NOT NULL,
  `alamat` varchar(200) NOT NULL,
  `jam_operasional` varchar(60) NOT NULL,
  `lat` decimal(9,6) NOT NULL,
  `lon` decimal(9,6) NOT NULL
) ENGINE=InnoDB;

INSERT INTO `pelanggan` (`id`, `nama`, `telepon`, `alamat`) VALUES
(1, 'Bu Sari', '081234567801', 'Jl. Raya Kalirungkut 12, Surabaya'),
(2, 'Pak Hendra', '081234567802', 'Jl. Rungkut Madya 45, Surabaya'),
(3, 'Warung Bu Tini', '081234567803', 'Jl. Tenggilis Mejoyo 8, Surabaya');

-- Koordinat dan alamat contoh di Surabaya. Ganti dengan data cabang yang sebenarnya.
INSERT INTO `cabang` (`id`, `nama`, `alamat`, `jam_operasional`, `lat`, `lon`) VALUES
(1, 'Toko Makmur Jaya - Pusat', 'Jl. Raya Kalirungkut, Rungkut, Surabaya', '07.00 - 21.00 WIB', -7.3274, 112.7716),
(2, 'Toko Makmur Jaya - Cabang Tenggilis', 'Jl. Tenggilis Mejoyo, Tenggilis Mejoyo, Surabaya', '07.00 - 20.00 WIB', -7.3190, 112.7690),
(3, 'Toko Makmur Jaya - Cabang Wonokromo', 'Jl. Raya Wonokromo, Wonokromo, Surabaya', '08.00 - 21.00 WIB', -7.3040, 112.7370);
