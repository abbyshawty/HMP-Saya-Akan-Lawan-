import { KeranjangService } from './keranjang.service';
import { CartPage } from '../cart/cart.page';

const barang = { id: 1, nama: 'Beras 5kg', harga: 65000, stok: 20, qty: 2 };

describe('Local Storage keranjang yang rusak', () => {
  // Node 26 tidak menyediakan localStorage di lingkungan tes.
  const isi = new Map<string, string>();
  beforeEach(() => {
    isi.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => isi.get(k) ?? null,
      setItem: (k: string, v: string) => isi.set(k, v),
      removeItem: (k: string) => isi.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each(['{rusak', '{}', 'null', '"teks"'])('mulai dengan keranjang kosong kalau isinya %s', (rusak) => {
    isi.set('app_keranjang', rusak);
    expect(new KeranjangService().items).toEqual([]);
  });

  it('membuang baris yang rusak dan mempertahankan yang utuh', () => {
    isi.set('app_keranjang', JSON.stringify([null, { nama: 'tanpa angka' }, barang]));
    expect(new KeranjangService().items).toEqual([barang]);
  });

  it('halaman Keranjang tetap bisa dibuat kalau transaksi tertunda rusak', () => {
    isi.set('app_transaksi_tertunda', '{rusak');
    const kosong = {} as any;
    expect(new CartPage(kosong, kosong, kosong, kosong, kosong, kosong).tertunda).toBeNull();
  });
});
