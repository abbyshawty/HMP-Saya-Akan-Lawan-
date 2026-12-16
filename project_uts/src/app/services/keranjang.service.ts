import { Injectable } from '@angular/core';

export interface ProdukKeranjang {
  id: number;
  nama: string;
  harga: number;
  stok: number;
}

export interface ItemKeranjang extends ProdukKeranjang {
  qty: number;
}

export type HasilTambah = 'ok' | 'habis' | 'melebihi-stok';

@Injectable({ providedIn: 'root' })
export class KeranjangService {
  items: ItemKeranjang[] = [];

  // Membaca keranjang dari Local Storage saat service pertama kali dibuat
  constructor() {
    this.items = this.baca();
  }

  /** Data yang rusak tidak boleh membuat aplikasi gagal dibuka: baris yang tidak utuh dibuang. */
  private baca(): ItemKeranjang[] {
    try {
      const data = JSON.parse(localStorage.getItem('app_keranjang') ?? '[]');
      return Array.isArray(data)
        ? data.filter((i) => [i?.id, i?.harga, i?.stok, i?.qty].every(Number.isFinite))
        : [];
    } catch {
      return [];
    }
  }

  //Menyimpan isi keranjang ke Local Storage
  simpan(): void {
    localStorage.setItem('app_keranjang', JSON.stringify(this.items));
  }


  tambah(produk: ProdukKeranjang): HasilTambah {
    if (produk.stok === 0) {
      return 'habis';
    }
    const ada = this.items.find((i) => i.id === produk.id);
    if (ada) {
      if (ada.qty >= produk.stok) {
        return 'melebihi-stok';
      }
      ada.qty++;
    } else {
      this.items.push({ ...produk, qty: 1 });
    }
    this.simpan();
    return 'ok';
  }

  /** delta +1 atau -1. Turun sampai 0 menghapus barang dari keranjang. */
  ubahQty(id: number, delta: number): void {
    const item = this.items.find((i) => i.id === id);
    if (!item) {
      return;
    }
    const baru = item.qty + delta;
    if (baru <= 0) {
      this.hapus(id);
    } else if (baru <= item.stok) {
      item.qty = baru;
      this.simpan();
    }
  }

  hapus(id: number): void {
    const index = this.items.findIndex((i) => i.id === id);
    if (index !== -1) {
      this.items.splice(index, 1);
      this.simpan();
    }
  }

  subtotal(item: ItemKeranjang): number {
    return item.harga * item.qty;
  }

  total(): number {
    return this.items.reduce((jumlah, i) => jumlah + this.subtotal(i), 0);
  }

  jumlahSatuan(): number {
    return this.items.reduce((jumlah, i) => jumlah + i.qty, 0);
  }

  kosongkan(): void {
    this.items.length = 0;
    localStorage.removeItem('app_keranjang');
  }
}
