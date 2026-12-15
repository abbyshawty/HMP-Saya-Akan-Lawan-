import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './product.service';
import { adalahGagal, TransactionService, TransaksiDetail } from './transaction.service';

const detail: TransaksiDetail = {
  id: 7,
  tanggal: '2026-12-15T19:06:10+07:00',
  total: 140500,
  pelanggan: { id: 1, nama: 'Bu Sari', telepon: '0812', alamat: 'Jl. A' },
  items: [
    { id: 1, nama: 'Beras 5kg', harga: 65000, qty: 2 },
    { id: 4, nama: 'Indomie Goreng', harga: 3500, qty: 3 },
  ],
};

describe('TransactionService', () => {
  let service: TransactionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TransactionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('meminta detail transaksi dengan id di query string dan membaca JSON bersarang', async () => {
    const hasil = firstValueFrom(service.transaksiDetail(7));
    const req = http.expectOne((r) => r.url === API_URL + 'transaksi_detail.php');
    expect(req.request.params.get('id')).toBe('7');
    req.flush(detail);

    const data = await hasil;
    expect(adalahGagal(data)).toBe(false);
    if (!adalahGagal(data)) {
      expect(data.pelanggan.nama).toBe('Bu Sari');
      expect(data.items.map((i) => i.qty * i.harga)).toEqual([130000, 10500]);
    }
  });

  it('mengenali jawaban gagal untuk id yang tidak ada', async () => {
    const hasil = firstValueFrom(service.transaksiDetail(99));
    http.expectOne((r) => r.url === API_URL + 'transaksi_detail.php')
      .flush({ result: 'fail', message: 'Transaksi tidak ditemukan' });
    expect(adalahGagal(await hasil)).toBe(true);
  });

  it('mengirim transaksi sebagai form beserta kode, tanpa total dari klien', () => {
    service.simpanTransaksi('kode-123456', 2, detail.items).subscribe();
    const req = http.expectOne(API_URL + 'new_transaksi.php');
    const body = new URLSearchParams(req.request.body as string);
    expect(body.get('kode')).toBe('kode-123456');
    expect(body.get('pelanggan_id')).toBe('2');
    expect(JSON.parse(body.get('items')!)).toEqual(detail.items);
    expect(body.has('total')).toBe(false);
    req.flush({ result: 'success' });
  });

  it('membaca ringkasan toko dari server', async () => {
    const hasil = firstValueFrom(service.ringkasan());
    http.expectOne(API_URL + 'ringkasan.php').flush({ totalHariIni: 140500, produkTerlaris: null });
    expect(await hasil).toEqual({ totalHariIni: 140500, produkTerlaris: null });
  });
});
