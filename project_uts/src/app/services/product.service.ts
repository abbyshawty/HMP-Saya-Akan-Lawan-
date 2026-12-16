import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom, Subject, timeout } from 'rxjs';
import { DexieService } from './dexie.service';

/** Folder berisi file PHP di server (lihat folder backend/). */
export const API_URL = 'https://ubaya.fun/hybrid/160424142/';

export interface Product {
  id: number;
  nama: string;
  kategori: string;
  hargaBeli: number;
  hargaJual: number;
  stok: number;
  gambar: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  kategori: string[] = ['Sembako', 'Makanan', 'Minuman', 'Kebersihan', 'Lainnya'];

  produk: Product[] = [];
  memuat = false;
  /** true berarti daftar yang tampil adalah salinan dari IndexedDB. */
  offline = false;
  /** Aplikasi berjalan tanpa zone.js, jadi halaman diberi tahu lewat sini untuk markForCheck(). */
  readonly berubah = new Subject<void>();
  /** Selesai setelah pemuatan pertama, dari server maupun dari IndexedDB. */
  readonly siap: Promise<void>;

  constructor(private http: HttpClient, private dex: DexieService) {
    this.siap = this.muat();
    // Sinkron otomatis begitu koneksi kembali.
    window.addEventListener('online', () => this.muat());
    window.addEventListener('offline', () => {
      this.offline = true;
      this.berubah.next();
    });
  }

  /** Ambil dari server dan salin ke IndexedDB. Kalau gagal, pakai salinan terakhir. */
  async muat(): Promise<void> {
    this.memuat = true;
    this.berubah.next();
    try {
      this.produk = await firstValueFrom(this.http.get<Product[]>(API_URL + 'products.php').pipe(timeout(10000)));
      this.offline = false;
      // Gagal menyalin tidak boleh membuang data yang sudah didapat dari server.
      await this.dex.simpanProduk(this.produk).catch((e) => console.error('Gagal menyimpan ke IndexedDB', e));
    } catch {
      this.offline = true;
      this.produk = await this.dex.ambilProduk().catch(() => this.produk);
    }
    this.memuat = false;
    this.berubah.next();
  }

  getProducts(): Product[] {
    return this.produk;
  }

  getProductById(id: number): Product | undefined {
    return this.produk.find(p => p.id === id);
  }

  getTotalProduk(): number {
    return this.produk.length;
  }

  cariProduk(keyword: string) {
    const k = keyword.trim().toLowerCase();
    return this.produk.filter(p =>
      p.nama.toLowerCase().includes(k) ||
      p.kategori.toLowerCase().includes(k) ||
      p.stok.toString().includes(k) ||
      (k === 'habis' && p.stok === 0)
    );
  }

  tambah(data: Omit<Product, 'id'>): Promise<void> {
    return this.kirim('new_product.php', { ...data });
  }

  /** lama = data saat form dibuka. Server menolak kalau datanya sudah diubah dari tempat lain. */
  ubah(id: number, data: Omit<Product, 'id'>, lama?: Product): Promise<void> {
    return this.kirim('update_product.php', { id, ...data, ...(lama && { lama: JSON.stringify(lama) }) });
  }

  hapus(id: number): Promise<void> {
    return this.kirim('delete_product.php', { id });
  }

  /** Satu permintaan untuk semua barang, supaya stok tidak berkurang sebagian saja kalau gagal. */
  kurangiStok(items: { id: number; qty: number }[]): Promise<void> {
    return this.kirim('reduce_stock.php', { items: JSON.stringify(items) });
  }

  /** POST ke server, lalu muat ulang daftar. Melempar Error berisi pesan yang bisa ditampilkan. */
  private async kirim(file: string, data: Record<string, string | number>): Promise<void> {
    if (!navigator.onLine) {
      throw new Error('Tidak ada koneksi internet. Perubahan belum disimpan, coba lagi saat online.');
    }
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    for (const [kunci, nilai] of Object.entries(data)) {
      body.set(kunci, String(nilai));
    }
    let jawaban: { result: string; message?: string };
    try {
      jawaban = await firstValueFrom(
        this.http.post<{ result: string; message?: string }>(API_URL + file, body.toString(), { headers }).pipe(timeout(10000))
      );
    } catch {
      throw new Error('Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.');
    }
    if (jawaban.result !== 'success') {
      throw new Error(jawaban.message ?? 'Server menolak data.');
    }
    await this.muat();
  }
}
