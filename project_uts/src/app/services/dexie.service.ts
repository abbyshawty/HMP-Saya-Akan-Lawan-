import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import type { Product } from './product.service';

/** Salinan daftar produk di IndexedDB, dipakai saat server tidak bisa dihubungi. */
@Injectable({ providedIn: 'root' })
export class DexieService extends Dexie {
  produk: Dexie.Table<Product, number>;

  constructor() {
    super('SimobileDB');
    // id dari server menjadi primary key, jadi tidak memakai ++id.
    this.version(1).stores({ produk: 'id, nama' });
    this.produk = this.table('produk');
  }

  /** Salinan lama diganti seluruhnya supaya barang yang sudah dihapus di server ikut hilang. */
  async simpanProduk(daftar: Product[]): Promise<void> {
    await this.produk.clear();
    for (const barang of daftar) {
      await this.produk.add(barang);
    }
  }

  async ambilProduk(): Promise<Product[]> {
    return this.produk.toArray();
  }
}
