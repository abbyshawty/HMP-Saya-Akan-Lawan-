<?php
require 'koneksi.php';

// items berbentuk JSON: [{"id":1,"qty":2},{"id":4,"qty":1}]
$items = json_decode($_POST['items'] ?? '', true);
if (!is_array($items) || count($items) === 0) {
    balas(false, "Daftar barang kosong");
}

// Semua barang diperiksa dulu, supaya stok tidak berkurang sebagian saja.
$cek = $conn->prepare("SELECT id FROM produk WHERE id = ? AND stok >= ?");
foreach ($items as $item) {
    $id = (int) ($item['id'] ?? 0);
    $qty = (int) ($item['qty'] ?? 0);
    $cek->bind_param("ii", $id, $qty);
    if ($qty <= 0 || !$cek->execute() || !$cek->get_result()->fetch_assoc()) {
        balas(false, "Stok tidak cukup atau barang sudah dihapus. Muat ulang daftar produk.");
    }
}

$stmt = $conn->prepare("UPDATE produk SET stok = stok - ? WHERE id = ? AND stok >= ?");
foreach ($items as $item) {
    $id = (int) ($item['id'] ?? 0);
    $qty = (int) ($item['qty'] ?? 0);
    $stmt->bind_param("iii", $qty, $id, $qty);
    if (!$stmt->execute() || $stmt->affected_rows !== 1) {
        balas(false, "Gagal menyimpan stok");
    }
}
balas(true, "");
?>
