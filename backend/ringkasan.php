<?php
require 'koneksi.php';

// Angka untuk Dashboard, dihitung di database supaya aplikasi tidak perlu mengunduh seluruh riwayat.
$hariIni = date('Y-m-d');
$stmt = $conn->prepare("SELECT COALESCE(SUM(total), 0) AS total FROM transaksi WHERE DATE(tanggal) = ?");
$stmt->bind_param("s", $hariIni);
if (!$stmt->execute()) {
    http_response_code(500);
    balas(false, "Gagal membaca ringkasan");
}
$totalHariIni = (int) $stmt->get_result()->fetch_assoc()['total'];

$result = $conn->query(
    "SELECT nama FROM transaksi_item GROUP BY nama ORDER BY SUM(qty) DESC, nama LIMIT 1");
if (!$result) {
    http_response_code(500);
    balas(false, "Gagal membaca ringkasan");
}
$terlaris = $result->fetch_assoc();

echo json_encode([
    "totalHariIni" => $totalHariIni,
    "produkTerlaris" => $terlaris ? $terlaris['nama'] : null,
]);
$conn->close();
?>
