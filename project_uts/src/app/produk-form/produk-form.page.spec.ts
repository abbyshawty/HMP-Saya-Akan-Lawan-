import { FormBuilder } from '@angular/forms';
import { of } from 'rxjs';
import { ProdukFormPage } from './produk-form.page';

const beras = { id: 1, nama: 'Beras 5kg', kategori: 'Sembako', hargaBeli: 58000, hargaJual: 65000, stok: 20, gambar: '' };
const jeda = () => new Promise((r) => setTimeout(r));

describe('ProdukFormPage: data diubah dari tempat lain', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('mengisi ulang form dengan data terbaru saat server menolak perubahan', async () => {
    const pesan: string[] = [];
    vi.stubGlobal('alert', (m: string) => pesan.push(m));
    let diServer = { ...beras };
    const service = {
      getProductById: () => diServer,
      muat: (selesai: () => void) => selesai(),
      ubah: vi.fn(() => {
        diServer = { ...beras, stok: 12 };
        return of({ result: 'error', message: 'Data sudah berubah' });
      }),
    };
    const router = { navigate: vi.fn() };
    const page = new ProdukFormPage(
      new FormBuilder(), { params: of({ id: '1' }) } as any, router as any, service as any,
      {} as any, {} as any, { markForCheck() {} } as any
    );
    page.ngOnInit();
    await jeda();
    page.form.patchValue({ nama: 'Beras Premium' });
    page.simpan();
    await jeda();

    expect(service.ubah).toHaveBeenCalledWith(1, expect.objectContaining({ nama: 'Beras Premium' }), beras);
    expect(page.form.getRawValue().stok).toBe('12');
    expect(pesan[0]).toContain('Data sudah berubah');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
