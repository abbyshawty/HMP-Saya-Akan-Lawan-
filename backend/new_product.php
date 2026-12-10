<?php
require 'koneksi.php';

[$nama, $kategori, $hargaBeli, $hargaJual, $stok, $gambar] = ambilDataProduk();
$stmt = $conn->prepare(
    "INSERT INTO produk (nama, kategori, hargaBeli, hargaJual, stok, gambar) VALUES (?, ?, ?, ?, ?, ?)");
$stmt->bind_param("ssiiis", $nama, $kategori, $hargaBeli, $hargaJual, $stok, $gambar);
balas($stmt->execute(), "Gagal simpan data");
?>
