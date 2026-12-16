import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Product, ProductService, API_URL } from './product.service';
import { DexieService } from './dexie.service';

const beras: Product = { id: 1, nama: 'Beras 5kg', kategori: 'Sembako', hargaBeli: 58000, hargaJual: 65000, stok: 20, gambar: '' };

/** jsdom tidak punya IndexedDB, jadi diganti penyimpanan di memori. */
class DexiePalsu {
  isi: Product[] = [];
  async simpanProduk(daftar: Product[]) { this.isi = [...daftar]; }
  async ambilProduk() { return [...this.isi]; }
}

const jeda = () => new Promise((r) => setTimeout(r));
const putus = () => new ProgressEvent('error');

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;
  let dex: DexiePalsu;

  beforeEach(() => {
    dex = new DexiePalsu();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: DexieService, useValue: dex }],
    });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    http.verify();
  });

  /** Menjawab pemuatan awal yang dijalankan constructor. */
  async function muatAwal(daftar: Product[] = [beras]) {
    http.expectOne(API_URL + 'products.php').flush(daftar);
    await service.siap;
  }

  it('mengambil produk dari API lalu menyalinnya ke IndexedDB', async () => {
    await muatAwal();
    expect(service.getProducts()).toEqual([beras]);
    expect(dex.isi).toEqual([beras]);
    expect(service.offline).toBe(false);
    expect(service.memuat).toBe(false);
  });

  it('menampilkan salinan IndexedDB saat server tidak bisa dihubungi', async () => {
    dex.isi = [beras];
    http.expectOne(API_URL + 'products.php').error(putus());
    await service.siap;
    expect(service.getProducts()).toEqual([beras]);
    expect(service.offline).toBe(true);
    expect(service.memuat).toBe(false);
  });

  it('mengambil ulang otomatis saat koneksi kembali', async () => {
    await muatAwal([]);
    window.dispatchEvent(new Event('online'));
    http.expectOne(API_URL + 'products.php').flush([beras]);
    await jeda();
    expect(service.getProducts()).toEqual([beras]);
  });

  it('mengirim produk baru sebagai form POST lalu memuat ulang daftar', async () => {
    await muatAwal([]);
    const { id, ...data } = beras;
    const janji = service.tambah(data);
    const post = http.expectOne(API_URL + 'new_product.php');
    expect(post.request.method).toBe('POST');
    expect(new URLSearchParams(post.request.body).get('nama')).toBe('Beras 5kg');
    post.flush({ result: 'success' });
    await jeda();
    http.expectOne(API_URL + 'products.php').flush([beras]);
    await janji;
    expect(service.getProducts()).toEqual([beras]);
  });

  it('mengirim id saat mengubah dan menghapus', async () => {
    await muatAwal();
    const { id, ...data } = beras;
    for (const [file, aksi] of [
      ['update_product.php', () => service.ubah(1, data)],
      ['delete_product.php', () => service.hapus(1)],
    ] as const) {
      const janji = aksi();
      const post = http.expectOne(API_URL + file);
      expect(new URLSearchParams(post.request.body).get('id')).toBe('1');
      post.flush({ result: 'success' });
      await jeda();
      http.expectOne(API_URL + 'products.php').flush([beras]);
      await janji;
    }
  });

  it('meneruskan pesan error dari server', async () => {
    await muatAwal();
    const janji = service.hapus(1);
    http.expectOne(API_URL + 'delete_product.php').flush({ result: 'error', message: 'Gagal menghapus data' });
    await expect(janji).rejects.toThrow('Gagal menghapus data');
  });

  it('memberi pesan jelas saat server tidak bisa dihubungi waktu menyimpan', async () => {
    await muatAwal();
    const janji = service.hapus(1);
    http.expectOne(API_URL + 'delete_product.php').error(putus());
    await expect(janji).rejects.toThrow('Server tidak bisa dihubungi');
  });

  it('menolak perubahan saat offline tanpa memanggil server', async () => {
    await muatAwal();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(service.hapus(1)).rejects.toThrow('Tidak ada koneksi internet');
  });

  it('mengurangi stok semua barang keranjang dalam satu permintaan', async () => {
    await muatAwal();
    const janji = service.kurangiStok([{ id: 1, qty: 2 }, { id: 2, qty: 1 }]);
    const post = http.expectOne(API_URL + 'reduce_stock.php');
    expect(JSON.parse(new URLSearchParams(post.request.body).get('items')!)).toEqual([{ id: 1, qty: 2 }, { id: 2, qty: 1 }]);
    post.flush({ result: 'success' });
    await jeda();
    http.expectOne(API_URL + 'products.php').flush([beras]);
    await janji;
  });

  it('mengirim data lama saat mengubah supaya server bisa menolak data usang', async () => {
    await muatAwal();
    const { id, ...data } = beras;
    const janji = service.ubah(1, { ...data, stok: 25 }, beras);
    const post = http.expectOne(API_URL + 'update_product.php');
    expect(JSON.parse(new URLSearchParams(post.request.body).get('lama')!)).toEqual(beras);
    post.flush({ result: 'success' });
    await jeda();
    http.expectOne(API_URL + 'products.php').flush([beras]);
    await janji;
  });

  it('mencari berdasarkan nama, kategori, jumlah stok, dan kata "habis"', async () => {
    const gula: Product = { ...beras, id: 2, nama: 'Gula Pasir 1kg', kategori: 'Sembako', stok: 0 };
    const sabun: Product = { ...beras, id: 3, nama: 'Sabun Mandi', kategori: 'Kebersihan', stok: 35 };
    await muatAwal([beras, gula, sabun]);
    const nama = (k: string) => service.cariProduk(k).map((p) => p.nama);
    expect(nama('sabun')).toEqual(['Sabun Mandi']);
    expect(nama('SEMBAKO')).toEqual(['Beras 5kg', 'Gula Pasir 1kg']);
    expect(nama(' 35 ')).toEqual(['Sabun Mandi']);
    expect(nama('habis')).toEqual(['Gula Pasir 1kg']);
    expect(nama('zzz')).toEqual([]);
    expect(nama('')).toHaveLength(3);
  });
});
