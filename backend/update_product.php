<?php
require 'koneksi.php';

$id = (int) ($_POST['id'] ?? 0);
[$nama, $kategori, $hargaBeli, $hargaJual, $stok, $gambar] = ambilDataProduk();
$stmt = $conn->prepare(
    "UPDATE produk SET nama=?, kategori=?, hargaBeli=?, hargaJual=?, stok=?, gambar=? WHERE id=?");
$stmt->bind_param("ssiiisi", $nama, $kategori, $hargaBeli, $hargaJual, $stok, $gambar, $id);
balas($stmt->execute(), "Gagal update data");
?>
