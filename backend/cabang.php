<?php
require 'koneksi.php';

$result = $conn->query("SELECT id, nama, alamat, jam_operasional AS jamOperasional, lat, lon FROM cabang ORDER BY id");
if (!$result) {
    http_response_code(500);
    balas(false, "Gagal membaca data cabang");
}
$data = [];
while ($row = $result->fetch_assoc()) {
    $row['id'] = (int) $row['id'];
    // DECIMAL dari mysqli berupa string, sedangkan Leaflet butuh angka.
    $row['lat'] = (float) $row['lat'];
    $row['lon'] = (float) $row['lon'];
    $data[] = $row;
}
echo json_encode($data);
$conn->close();
?>
