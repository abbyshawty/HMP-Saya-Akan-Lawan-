import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { interval, Subject, timeout } from 'rxjs';
import { DexieService } from './dexie.service';

/** Folder berisi file PHP di server (lihat folder backend/). */
export const API_URL = 'https://ubaya.fun/hybrid/160424142/';

/** Jawaban PHP untuk tambah, ubah, hapus, dan kurangi stok. */
export interface Jawaban {
  result: string;
  message?: string;
}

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
  constructor(private http: HttpClient, private dex: DexieService) {
    // Sinkron otomatis: selama offline, server dicoba lagi tiap 10 detik.
    interval(10000).subscribe(() => {
      if (this.offline && !this.memuat) {
        this.muat();
      }
    });
  }

  /** Ambil dari server dan salin ke IndexedDB. Kalau gagal, pakai salinan terakhir. */
  muat(selesai: () => void = () => {}): void {
    this.memuat = true;
    this.berubah.next();
    const akhiri = () => {
      this.memuat = false;
      this.berubah.next();
      selesai();
    };
    this.http.get<Product[]>(API_URL + 'products.php').pipe(timeout(10000)).subscribe({
      next: (data) => {
        this.produk = data;
        this.offline = false;
        // Gagal menyalin tidak boleh membuang data yang sudah didapat dari server.
        this.dex.simpanProduk(data).catch((e) => console.error('Gagal menyimpan ke IndexedDB', e));
        akhiri();
      },
      error: () => {
        this.offline = true;
        this.dex.ambilProduk()
          .then((salinan) => { this.produk = salinan; })
          .catch(() => {})
          .then(akhiri);
      },
    });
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

  tambah(data: Omit<Product, 'id'>) {
    return this.kirim('new_product.php', { ...data });
  }

  /** lama = data saat form dibuka. Server menolak kalau datanya sudah diubah dari tempat lain. */
  ubah(id: number, data: Omit<Product, 'id'>, lama?: Product) {
    return this.kirim('update_product.php', { id, ...data, ...(lama && { lama: JSON.stringify(lama) }) });
  }

  hapus(id: number) {
    return this.kirim('delete_product.php', { id });
  }

  /** Satu permintaan untuk semua barang keranjang. */
  kurangiStok(items: { id: number; qty: number }[]) {
    return this.kirim('reduce_stock.php', { items: JSON.stringify(items) });
  }

  /** POST ke server. Pemanggil yang subscribe, memeriksa result, lalu memanggil muat(). */
  private kirim(file: string, data: Record<string, string | number>) {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    for (const [kunci, nilai] of Object.entries(data)) {
      body.set(kunci, String(nilai));
    }
    return this.http.post<Jawaban>(API_URL + file, body.toString(), { headers }).pipe(timeout(10000));
  }
}
