<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Headers: *");

// Tanggal transaksi dibuat di PHP, supaya "hari ini" mengikuti zona waktu toko, bukan zona waktu server MySQL.
date_default_timezone_set("Asia/Jakarta");

// Query yang gagal mengembalikan false, bukan melempar exception, supaya bisa dibalas dalam JSON.
mysqli_report(MYSQLI_REPORT_OFF);

// Kredensial database dipisah supaya password tidak ikut ke repo.
require 'config.php';

$conn = new mysqli("localhost", $dbUser, $dbPass, $dbName);
if ($conn->connect_error) {
    http_response_code(500);
    die(json_encode(["result" => "error", "message" => "Koneksi database gagal"]));
}
$conn->set_charset("utf8mb4");

function balas($berhasil, $pesanGagal) {
    echo json_encode($berhasil ? ["result" => "success"] : ["result" => "error", "message" => $pesanGagal]);
    exit;
}

// Kolom bilangan dari mysqli berupa string, sedangkan aplikasi butuh angka.
function keAngka(array $row, array $kolom) {
    foreach ($kolom as $k) {
        $row[$k] = (int) $row[$k];
    }
    return $row;
}

// Format ISO 8601 beserta zona waktu supaya terbaca sama di semua browser.
function tanggalIso($datetime) {
    return (new DateTime($datetime))->format('c');
}

// Server memeriksa ulang isian, karena API bisa dipanggil tanpa lewat aplikasi.
function ambilDataProduk() {
    $nama = trim($_POST['nama'] ?? '');
    $kategori = trim($_POST['kategori'] ?? '');
    $hargaBeli = (int) ($_POST['hargaBeli'] ?? 0);
    $hargaJual = (int) ($_POST['hargaJual'] ?? 0);
    $stok = (int) ($_POST['stok'] ?? -1);
    $gambar = trim($_POST['gambar'] ?? '');
    if ($nama === '' || $kategori === '' || $hargaBeli <= 0 || $hargaJual <= 0 || $stok < 0) {
        balas(false, "Data produk tidak lengkap atau tidak valid");
    }
    return [$nama, $kategori, $hargaBeli, $hargaJual, $stok, $gambar];
}
?>
