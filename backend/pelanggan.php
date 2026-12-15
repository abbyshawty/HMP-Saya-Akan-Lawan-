<?php
require 'koneksi.php';

$result = $conn->query("SELECT id, nama, telepon, alamat FROM pelanggan ORDER BY nama");
if (!$result) {
    http_response_code(500);
    balas(false, "Gagal membaca data pelanggan");
}
$data = [];
while ($row = $result->fetch_assoc()) {
    $data[] = keAngka($row, ['id']);
}
echo json_encode($data);
$conn->close();
?>
