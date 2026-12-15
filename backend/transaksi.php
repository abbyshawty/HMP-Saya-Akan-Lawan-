<?php
require 'koneksi.php';

// Daftar ringkas, terbaru di atas. Rincian barang ada di transaksi_detail.php.
$result = $conn->query(
    "SELECT t.id, t.tanggal, t.total, p.nama AS pelanggan
     FROM transaksi t JOIN pelanggan p ON p.id = t.pelanggan_id
     ORDER BY t.tanggal DESC, t.id DESC");
if (!$result) {
    http_response_code(500);
    balas(false, "Gagal membaca data transaksi");
}
$data = [];
while ($row = $result->fetch_assoc()) {
    $row = keAngka($row, ['id', 'total']);
    $row['tanggal'] = tanggalIso($row['tanggal']);
    $data[] = $row;
}
echo json_encode($data);
$conn->close();
?>
