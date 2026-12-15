import { of, throwError } from 'rxjs';
import { TransaksiDetailPage } from './transaksi-detail.page';
import { TransaksiDetail } from '../services/transaction.service';

const detail: TransaksiDetail = {
  id: 7,
  tanggal: '2026-12-15T19:06:10+07:00',
  total: 130000,
  pelanggan: { id: 1, nama: 'Bu Sari', telepon: '0812', alamat: 'Jl. A' },
  items: [{ id: 1, nama: 'Beras 5kg', harga: 65000, qty: 2 }],
};

/** Halaman dibuat langsung dengan service tiruan, tanpa template. */
function buat(jawaban: () => unknown) {
  const trx = { transaksiDetail: vi.fn(jawaban) };
  const route = { params: of({ id: '7' }) };
  const cd = { markForCheck() {} };
  const page = new TransaksiDetailPage(route as any, trx as any, cd as any);
  page.ngOnInit();
  return { page, trx };
}

describe('TransaksiDetailPage', () => {
  it('meminta transaksi sesuai id di rute dan menyimpan JSON bersarangnya', () => {
    const { page, trx } = buat(() => of(detail));
    expect(trx.transaksiDetail).toHaveBeenCalledWith(7);
    expect(page.transaksi?.pelanggan.nama).toBe('Bu Sari');
    expect(page.transaksi?.items).toHaveLength(1);
    expect(page.memuat).toBe(false);
    expect(page.error).toBe('');
  });

  it('menampilkan pesan server kalau transaksi tidak ditemukan', () => {
    const { page } = buat(() => of({ result: 'fail', message: 'Transaksi tidak ditemukan' }));
    expect(page.transaksi).toBeUndefined();
    expect(page.error).toBe('Transaksi tidak ditemukan');
    expect(page.memuat).toBe(false);
  });

  it('memberi pesan koneksi saat server tidak bisa dihubungi', () => {
    const { page } = buat(() => throwError(() => new Error('putus')));
    expect(page.error).toContain('Gagal memuat transaksi');
    expect(page.memuat).toBe(false);
  });
});
