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
    await this.transaction('rw', this.produk, async () => {
      await this.produk.clear();
      await this.produk.bulkPut(daftar);
    });
  }

  async ambilProduk(): Promise<Product[]> {
    return this.produk.toArray();
  }
}
