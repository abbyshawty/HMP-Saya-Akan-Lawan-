<?php
require 'koneksi.php';

$id = (int) ($_POST['id'] ?? 0);
[$nama, $kategori, $hargaBeli, $hargaJual, $stok, $gambar] = ambilDataProduk();
// Tolak kalau data di database sudah tidak sama dengan yang dibaca aplikasi (misalnya stoknya
// berkurang karena dijual di cabang lain), supaya tidak tertimpa nilai lama.
$conn->begin_transaction();
if (isset($_POST['lama'])) {
    $lama = json_decode($_POST['lama'], true);
    $cek = $conn->prepare("SELECT * FROM produk WHERE id=? FOR UPDATE");
    $cek->bind_param("i", $id);
    $cek->execute();
    $kini = $cek->get_result()->fetch_assoc();
    foreach (['nama', 'kategori', 'hargaBeli', 'hargaJual', 'stok', 'gambar'] as $kolom) {
        if (!$kini || (string) $kini[$kolom] !== (string) ($lama[$kolom] ?? '')) {
            $conn->rollback();
            balas(false, "Data sudah berubah atau dihapus dari tempat lain. Periksa data terbaru, lalu simpan lagi.");
        }
    }
}

$stmt = $conn->prepare(
    "UPDATE produk SET nama=?, kategori=?, hargaBeli=?, hargaJual=?, stok=?, gambar=? WHERE id=?");
$stmt->bind_param("ssiiisi", $nama, $kategori, $hargaBeli, $hargaJual, $stok, $gambar, $id);
balas($stmt->execute() && $conn->commit(), "Gagal update data");
?>
