<?php
require 'koneksi.php';

$result = $conn->query("SELECT * FROM produk ORDER BY id");
if (!$result) {
    // Jangan balas array kosong, nanti aplikasi menimpa salinan offline-nya dengan daftar kosong.
    http_response_code(500);
    balas(false, "Gagal membaca data produk");
}
$data = [];
while ($row = $result->fetch_assoc()) {
    // mysqli mengembalikan string, sedangkan aplikasi butuh angka.
    foreach (['id', 'hargaBeli', 'hargaJual', 'stok'] as $kolom) {
        $row[$kolom] = (int) $row[$kolom];
    }
    $data[] = $row;
}
echo json_encode($data);
$conn->close();
?>
