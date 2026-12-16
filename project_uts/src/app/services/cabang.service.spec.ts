import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_URL } from './product.service';
import { Cabang, CabangService } from './cabang.service';

const pusat: Cabang = {
  id: 1, nama: 'Pusat', alamat: 'Jl. A', jamOperasional: '07.00 - 21.00 WIB', lat: -7.3274, lon: 112.7716,
};

describe('CabangService', () => {
  let service: CabangService;
  let http: HttpTestingController;

  // Node 26 tidak menyediakan localStorage di lingkungan tes.
  beforeEach(() => {
    const isi = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => isi.get(k) ?? null,
      setItem: (k: string, v: string) => isi.set(k, v),
      removeItem: (k: string) => isi.delete(k),
    });
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CabangService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    http.verify();
  });

  const muat = () =>
    new Promise((selesai, gagal) => service.muat(selesai, gagal));

  it('mengambil cabang dari API dan menyimpan salinannya', async () => {
    const hasil = muat();
    http.expectOne(API_URL + 'cabang.php').flush([pusat]);
    expect(await hasil).toEqual({ daftar: [pusat], dariSalinan: false });
    expect(JSON.parse(localStorage.getItem('app_cabang')!)).toEqual([pusat]);
  });

  it('memakai salinan terakhir saat server tidak bisa dihubungi', async () => {
    const pertama = muat();
    http.expectOne(API_URL + 'cabang.php').flush([pusat]);
    await pertama;

    const kedua = muat();
    http.expectOne(API_URL + 'cabang.php').error(new ProgressEvent('error'));
    expect(await kedua).toEqual({ daftar: [pusat], dariSalinan: true });
  });

  it('memberi pesan yang jelas kalau server gagal dan belum ada salinan', async () => {
    const hasil = muat();
    http.expectOne(API_URL + 'cabang.php').error(new ProgressEvent('error'));
    await expect(hasil).rejects.toContain('Data cabang tidak bisa dimuat');
  });

  it('mengabaikan salinan yang rusak', async () => {
    localStorage.setItem('app_cabang', '{bukan json');
    const hasil = muat();
    http.expectOne(API_URL + 'cabang.php').error(new ProgressEvent('error'));
    await expect(hasil).rejects.toContain('Data cabang tidak bisa dimuat');
  });
});
