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

const putus = () => new ProgressEvent('error');

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;
  let dex: DexiePalsu;

  beforeEach(() => {
    vi.useFakeTimers();
    dex = new DexiePalsu();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: DexieService, useValue: dex }],
    });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  /** Jeda supaya .then dari IndexedDB sempat jalan. */
  const jeda = () => vi.advanceTimersByTimeAsync(0);

  async function muatAwal(daftar: Product[] = [beras]) {
    service.muat();
    http.expectOne(API_URL + 'products.php').flush(daftar);
    await jeda();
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
    const selesai = vi.fn();
    service.muat(selesai);
    http.expectOne(API_URL + 'products.php').error(putus());
    await jeda();
    expect(service.getProducts()).toEqual([beras]);
    expect(service.offline).toBe(true);
    expect(service.memuat).toBe(false);
    expect(selesai).toHaveBeenCalled();
  });

  it('mengirim produk baru sebagai form POST', () => {
    const { id, ...data } = beras;
    let hasil = '';
    service.tambah(data).subscribe((j) => (hasil = j.result));
    const post = http.expectOne(API_URL + 'new_product.php');
    expect(post.request.method).toBe('POST');
    expect(new URLSearchParams(post.request.body).get('nama')).toBe('Beras 5kg');
    post.flush({ result: 'success' });
    expect(hasil).toBe('success');
  });

  it('mengirim id saat mengubah dan menghapus, serta data lama saat mengubah', () => {
    const { id, ...data } = beras;
    service.ubah(1, { ...data, stok: 25 }, beras).subscribe();
    service.hapus(1).subscribe();
    const ubah = new URLSearchParams(http.expectOne(API_URL + 'update_product.php').request.body);
    expect(ubah.get('id')).toBe('1');
    expect(JSON.parse(ubah.get('lama')!)).toEqual(beras);
    expect(new URLSearchParams(http.expectOne(API_URL + 'delete_product.php').request.body).get('id')).toBe('1');
  });

  it('mengurangi stok semua barang keranjang dalam satu permintaan', () => {
    service.kurangiStok([{ id: 1, qty: 2 }, { id: 2, qty: 1 }]).subscribe();
    const post = http.expectOne(API_URL + 'reduce_stock.php');
    expect(JSON.parse(new URLSearchParams(post.request.body).get('items')!)).toEqual([{ id: 1, qty: 2 }, { id: 2, qty: 1 }]);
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

  it('mencoba server lagi tiap 10 detik hanya selama offline', async () => {
    await muatAwal([]);
    await vi.advanceTimersByTimeAsync(10000);
    http.expectNone(API_URL + 'products.php');

    service.muat();
    http.expectOne(API_URL + 'products.php').error(putus());
    await jeda();
    await vi.advanceTimersByTimeAsync(10000);
    http.expectOne(API_URL + 'products.php').flush([beras]);
    expect(service.offline).toBe(false);
    expect(service.getProducts()).toEqual([beras]);
  });
});
