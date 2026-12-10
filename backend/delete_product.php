<?php
require 'koneksi.php';

$id = (int) ($_POST['id'] ?? 0);
$stmt = $conn->prepare("DELETE FROM produk WHERE id=?");
$stmt->bind_param("i", $id);
balas($stmt->execute(), "Gagal menghapus data");
?>
