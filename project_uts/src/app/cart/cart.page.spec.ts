import { of, throwError } from 'rxjs';
import { CartPage } from './cart.page';

const barang = { id: 1, nama: 'Beras 5kg', harga: 65000, stok: 20, qty: 2 };

/** Halaman dibuat langsung dengan service tiruan, tanpa template. */
function buat(sim: () => any) {
  const keranjang = {
    items: [{ ...barang }],
    total: () => 130000,
    kosongkan() { this.items = []; },
  };
  const trx = {
    simpanTransaksi: vi.fn(sim),
    pelangganList: vi.fn(() => of([{ id: 1, nama: 'Bu Sari' }])),
  };
  const produk = { kurangiStok: vi.fn(() => of({ result: 'success' })), muat: vi.fn() };
  const pesan: string[] = [];
  const alert = { create: async (o: any) => { pesan.push(o.header); return { present: async () => {} }; } };
  const cd = { markForCheck() {}, detectChanges() {} };
  const page = new CartPage({} as any, alert as any, keranjang as any, trx as any, produk as any, cd as any);
  page.pelangganId = 1;
  return { page, keranjang, trx, produk, pesan };
}

describe('CartPage checkout', () => {
  // Node 26 tidak menyediakan localStorage di lingkungan tes.
  beforeEach(() => {
    const isi = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => isi.get(k) ?? null,
      setItem: (k: string, v: string) => isi.set(k, v),
      removeItem: (k: string) => isi.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('menyatakan berhasil hanya setelah transaksi tersimpan', async () => {
    const t = buat(() => of({ result: 'success' }));
    await t.page.checkout();
    expect(t.pesan).toEqual(['Checkout Berhasil!']);
    expect(t.page.tertunda).toBeNull();
    expect(t.keranjang.items).toEqual([]);
  });

  it('menahan transaksi yang gagal disimpan, lalu mengirim ulang tanpa mengurangi stok lagi', async () => {
    let gagal = true;
    const t = buat(() => (gagal ? throwError(() => new Error('putus')) : of({ result: 'success' })));
    await t.page.checkout();
    expect(t.pesan).toEqual(['Transaksi belum tersimpan']);
    expect(t.page.tertunda?.total).toBe(130000);

    gagal = false;
    await t.page.kirimUlang();
    expect(t.produk.kurangiStok).toHaveBeenCalledTimes(1);
    expect(t.pesan.at(-1)).toBe('Checkout Berhasil!');
    expect(t.page.tertunda).toBeNull();
  });

  it('memakai kode yang sama saat mengirim ulang, supaya server tidak mencatat dua transaksi', async () => {
    let gagal = true;
    const t = buat(() => (gagal ? throwError(() => new Error('putus')) : of({ result: 'success' })));
    await t.page.checkout();
    gagal = false;
    await t.page.kirimUlang();
    const [kode1, pelanggan1, items1] = t.trx.simpanTransaksi.mock.calls[0] as unknown[];
    const [kode2, pelanggan2, items2] = t.trx.simpanTransaksi.mock.calls[1] as unknown[];
    expect(kode1).toMatch(/^\d{13}-1$/);
    expect(kode2).toBe(kode1);
    expect([pelanggan2, items2]).toEqual([pelanggan1, items1]);
  });

  it('memberi kode pada transaksi tertunda dari versi lama sebelum mengirimnya', async () => {
    localStorage.setItem('app_transaksi_tertunda', JSON.stringify({ pelangganId: 1, total: 130000, items: [barang] }));
    const t = buat(() => of({ result: 'success' }));
    await t.page.kirimUlang();
    expect((t.trx.simpanTransaksi.mock.calls[0] as unknown[])[0]).toMatch(/^\d{13}-1$/);
  });

  it('tetap mengingat transaksi tertunda setelah aplikasi dibuka ulang', async () => {
    await buat(() => of({ result: 'error', message: 'x' })).page.checkout();
    expect(buat(() => of({})).page.tertunda?.pelangganId).toBe(1);
  });

  it('menolak transaksi baru selama masih ada yang tertunda', async () => {
    const t = buat(() => throwError(() => new Error('putus')));
    await t.page.checkout();
    t.keranjang.items = [{ ...barang }];
    await t.page.checkout();
    expect(t.produk.kurangiStok).toHaveBeenCalledTimes(1);
  });

  it('memberi pesan saat daftar pelanggan gagal dimuat', () => {
    const t = buat(() => of({}));
    t.trx.pelangganList.mockReturnValue(throwError(() => new Error('putus')));
    t.page.muatPelanggan();
    expect(t.page.errorPelanggan).toContain('Gagal memuat');
    expect(t.page.memuatPelanggan).toBe(false);
  });
});
