<?php
require 'koneksi.php';

// JSON bersarang: satu transaksi berisi objek pelanggan dan array items.
$id = (int) ($_GET['id'] ?? 0);

$stmt = $conn->prepare(
    "SELECT t.id, t.tanggal, t.total, p.id AS pelanggan_id, p.nama, p.telepon, p.alamat
     FROM transaksi t JOIN pelanggan p ON p.id = t.pelanggan_id
     WHERE t.id = ?");
$stmt->bind_param("i", $id);
if (!$stmt->execute()) {
    http_response_code(500);
    balas(false, "Gagal membaca transaksi");
}
$t = $stmt->get_result()->fetch_assoc();
if (!$t) {
    echo json_encode(["result" => "fail", "message" => "Transaksi tidak ditemukan"]);
    exit;
}

$stmt = $conn->prepare("SELECT produk_id AS id, nama, harga, qty FROM transaksi_item WHERE transaksi_id = ? ORDER BY id");
$stmt->bind_param("i", $id);
if (!$stmt->execute()) {
    http_response_code(500);
    balas(false, "Gagal membaca rincian transaksi");
}
$items = [];
$hasil = $stmt->get_result();
while ($row = $hasil->fetch_assoc()) {
    $items[] = keAngka($row, ['id', 'harga', 'qty']);
}

echo json_encode([
    "id" => (int) $t['id'],
    "tanggal" => tanggalIso($t['tanggal']),
    "total" => (int) $t['total'],
    "pelanggan" => [
        "id" => (int) $t['pelanggan_id'],
        "nama" => $t['nama'],
        "telepon" => $t['telepon'],
        "alamat" => $t['alamat'],
    ],
    "items" => $items,
]);
$conn->close();
?>
