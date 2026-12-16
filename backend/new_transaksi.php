<?php
require 'koneksi.php';

// Stok sudah dikurangi lewat reduce_stock.php. Berkas ini hanya mencatat transaksinya.
// kode: UUID dari aplikasi. Kalau jawaban server hilang di jalan lalu aplikasi mengirim ulang,
// kode yang sama dijawab sukses tanpa membuat transaksi kedua.
$kode = trim($_POST['kode'] ?? '');
$pelangganId = (int) ($_POST['pelanggan_id'] ?? 0);
$items = json_decode($_POST['items'] ?? '', true);

if (!preg_match('/^[A-Za-z0-9-]{8,36}$/', $kode)) {
    balas(false, "Kode transaksi tidak valid");
}
if ($pelangganId <= 0) {
    balas(false, "Pelanggan belum dipilih");
}
if (!is_array($items) || count($items) === 0) {
    balas(false, "Daftar barang kosong");
}

// Total dihitung server dari barang yang dikirim, bukan dipercaya dari aplikasi.
$total = 0;
$baris = [];
foreach ($items as $item) {
    $produkId = (int) ($item['id'] ?? 0);
    $nama = trim($item['nama'] ?? '');
    $harga = (int) ($item['harga'] ?? 0);
    $qty = (int) ($item['qty'] ?? 0);
    if ($produkId <= 0 || $nama === '' || $harga <= 0 || $qty <= 0) {
        balas(false, "Data barang tidak valid");
    }
    $total += $harga * $qty;
    $baris[] = [$produkId, $nama, $harga, $qty];
}

$cek = $conn->prepare("SELECT id FROM pelanggan WHERE id = ?");
$cek->bind_param("i", $pelangganId);
$cek->execute();
if (!$cek->get_result()->fetch_assoc()) {
    balas(false, "Pelanggan tidak ditemukan");
}

// Kode sudah ada berarti transaksi ini sudah tersimpan sebelumnya.
$cek = $conn->prepare("SELECT id FROM transaksi WHERE kode = ?");
$cek->bind_param("s", $kode);
$cek->execute();
if ($cek->get_result()->fetch_assoc()) {
    balas(true, "");
}

$tanggal = date('Y-m-d H:i:s');
$stmt = $conn->prepare("INSERT INTO transaksi (kode, pelanggan_id, tanggal, total) VALUES (?, ?, ?, ?)");
$stmt->bind_param("sisi", $kode, $pelangganId, $tanggal, $total);
if (!$stmt->execute()) {
    balas(false, "Gagal menyimpan transaksi");
}
$transaksiId = $conn->insert_id;

$stmt = $conn->prepare("INSERT INTO transaksi_item (transaksi_id, produk_id, nama, harga, qty) VALUES (?, ?, ?, ?, ?)");
foreach ($baris as [$produkId, $nama, $harga, $qty]) {
    $stmt->bind_param("iisii", $transaksiId, $produkId, $nama, $harga, $qty);
    if (!$stmt->execute()) {
        // Transaksi yang barangnya tidak lengkap dihapus lagi, supaya bisa dikirim ulang.
        foreach (["DELETE FROM transaksi_item WHERE transaksi_id = ?", "DELETE FROM transaksi WHERE id = ?"] as $sql) {
            $hapus = $conn->prepare($sql);
            $hapus->bind_param("i", $transaksiId);
            $hapus->execute();
        }
        balas(false, "Gagal menyimpan barang transaksi");
    }
}
balas(true, "");
?>
