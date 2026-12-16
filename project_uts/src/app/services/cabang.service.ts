import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';
import { API_URL } from './product.service';

export interface Cabang {
  id: number;
  nama: string;
  alamat: string;
  jamOperasional: string;
  lat: number;
  lon: number;
}

export interface HasilCabang {
  daftar: Cabang[];
  /** true berarti server tidak bisa dihubungi dan yang tampil adalah salinan terakhir di perangkat. */
  dariSalinan: boolean;
}

const KUNCI_SALINAN = 'app_cabang';

@Injectable({ providedIn: 'root' })
export class CabangService {
  constructor(private http: HttpClient) { }

  /**
   * Ambil dari server dan simpan salinannya di Local Storage.
   * Kalau server gagal tapi ada salinan, salinan itu dipakai. Kalau tidak ada salinan, gagal() dipanggil.
   */
  muat(selesai: (hasil: HasilCabang) => void, gagal: (pesan: string) => void): void {
    this.http.get<Cabang[]>(API_URL + 'cabang.php').pipe(timeout(10000)).subscribe({
      next: (daftar) => {
        try {
          localStorage.setItem(KUNCI_SALINAN, JSON.stringify(daftar));
        } catch {
          // Penyimpanan penuh tidak boleh membuat data dari server ikut gagal tampil.
        }
        selesai({ daftar, dariSalinan: false });
      },
      error: () => {
        const salinan = this.bacaSalinan();
        if (salinan) {
          selesai({ daftar: salinan, dariSalinan: true });
        } else {
          gagal('Data cabang tidak bisa dimuat. Periksa koneksi internet, lalu coba lagi.');
        }
      },
    });
  }

  private bacaSalinan(): Cabang[] | null {
    try {
      const mentah = localStorage.getItem(KUNCI_SALINAN);
      const data = mentah ? JSON.parse(mentah) : null;
      return Array.isArray(data) && data.length > 0 ? data : null;
    } catch {
      return null;
    }
  }
}
