CREATE TABLE `produk` (
  `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `nama` varchar(100) NOT NULL,
  `kategori` varchar(30) NOT NULL,
  `hargaBeli` int NOT NULL,
  `hargaJual` int NOT NULL,
  `stok` int NOT NULL,
  `gambar` varchar(500) NOT NULL DEFAULT ''
);

INSERT INTO `produk` (`id`, `nama`, `kategori`, `hargaBeli`, `hargaJual`, `stok`) VALUES
(1, 'Beras 5kg', 'Sembako', 58000, 65000, 20),
(2, 'Minyak Goreng 1L', 'Sembako', 14000, 17000, 35),
(3, 'Gula Pasir 1kg', 'Sembako', 15000, 18000, 0),
(4, 'Indomie Goreng', 'Makanan', 2800, 3500, 100),
(5, 'Teh Botol 450ml', 'Minuman', 3500, 5000, 48),
(6, 'Aqua 600ml', 'Minuman', 2500, 4000, 60),
(7, 'Sabun Mandi Lifebuoy', 'Kebersihan', 3000, 4500, 25),
(8, 'Sampo Sachet', 'Kebersihan', 400, 1000, 0),
(9, 'Kopi Kapal Api', 'Minuman', 1200, 2000, 80),
(10, 'Telur Ayam 1kg', 'Sembako', 26000, 30000, 15),
(11, 'Rokok Surya 12', 'Lainnya', 24000, 27000, 12);
