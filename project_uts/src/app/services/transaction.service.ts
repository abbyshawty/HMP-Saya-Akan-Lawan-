import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, timeout } from 'rxjs';
import { API_URL } from './product.service';

export interface ItemTransaksi {
  id: number;
  nama: string;
  harga: number;
  qty: number;
}

export interface Pelanggan {
  id: number;
  nama: string;
  telepon: string;
  alamat: string;
}

/** Satu baris di daftar riwayat (transaksi.php). */
export interface TransaksiRingkas {
  id: number;
  /** ISO 8601, contoh "2026-12-15T19:06:10+07:00". */
  tanggal: string;
  total: number;
  pelanggan: string;
}

/** JSON bersarang dari transaksi_detail.php: pelanggan berupa objek, items berupa array. */
export interface TransaksiDetail {
  id: number;
  tanggal: string;
  total: number;
  pelanggan: Pelanggan;
  items: ItemTransaksi[];
}

/** Jawaban transaksi_detail.php kalau id tidak ada. */
export interface JawabanGagal {
  result: 'fail' | 'error';
  message: string;
}

export interface JawabanSimpan {
  result: 'success' | 'error';
  message?: string;
}

export interface RingkasanToko {
  totalHariIni: number;
  /** null kalau belum ada transaksi. */
  produkTerlaris: string | null;
}

const BATAS_WAKTU_MS = 10000;

/** Semua data transaksi ada di server. Service ini hanya memanggil API, tidak menyimpan salinan. */
@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  constructor(private http: HttpClient) { }

  transaksiList(): Observable<TransaksiRingkas[]> {
    return this.http.get<TransaksiRingkas[]>(API_URL + 'transaksi.php').pipe(timeout(BATAS_WAKTU_MS));
  }

  transaksiDetail(id: number): Observable<TransaksiDetail | JawabanGagal> {
    return this.http.get<TransaksiDetail | JawabanGagal>(API_URL + 'transaksi_detail.php', { params: { id } })
      .pipe(timeout(BATAS_WAKTU_MS));
  }

  pelangganList(): Observable<Pelanggan[]> {
    return this.http.get<Pelanggan[]>(API_URL + 'pelanggan.php').pipe(timeout(BATAS_WAKTU_MS));
  }

  ringkasan(): Observable<RingkasanToko> {
    return this.http.get<RingkasanToko>(API_URL + 'ringkasan.php').pipe(timeout(BATAS_WAKTU_MS));
  }

  /** kode dibuat sekali per transaksi, jadi kirim ulang dengan kode yang sama tidak menggandakan transaksi. */
  simpanTransaksi(kode: string, pelangganId: number, items: ItemTransaksi[]): Observable<JawabanSimpan> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('kode', kode);
    body.set('pelanggan_id', pelangganId.toString());
    body.set('items', JSON.stringify(items));
    return this.http.post<JawabanSimpan>(API_URL + 'new_transaksi.php', body.toString(), { headers })
      .pipe(timeout(BATAS_WAKTU_MS));
  }
}

/** Dipakai halaman detail untuk membedakan jawaban gagal dari data transaksi. */
export function adalahGagal(jawaban: TransaksiDetail | JawabanGagal): jawaban is JawabanGagal {
  return 'result' in jawaban;
}
