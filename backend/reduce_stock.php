<?php
require 'koneksi.php';

// items berbentuk JSON: [{"id":1,"qty":2},{"id":4,"qty":1}]
$items = json_decode($_POST['items'] ?? '', true);
if (!is_array($items) || count($items) === 0) {
    balas(false, "Daftar barang kosong");
}

// Satu transaksi database: semua stok berkurang, atau tidak sama sekali.
$conn->begin_transaction();
$stmt = $conn->prepare("UPDATE produk SET stok = stok - ? WHERE id = ? AND stok >= ?");
foreach ($items as $item) {
    $id = (int) ($item['id'] ?? 0);
    $qty = (int) ($item['qty'] ?? 0);
    $stmt->bind_param("iii", $qty, $id, $qty);
    if ($qty <= 0 || !$stmt->execute() || $stmt->affected_rows !== 1) {
        $conn->rollback();
        balas(false, "Stok tidak cukup atau barang sudah dihapus. Muat ulang daftar produk.");
    }
}
balas($conn->commit(), "Gagal menyimpan stok");
?>
