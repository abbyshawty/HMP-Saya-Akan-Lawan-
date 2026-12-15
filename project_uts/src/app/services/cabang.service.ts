import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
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
   * Kalau server gagal tapi ada salinan, salinan itu dipakai. Kalau tidak ada salinan, melempar Error.
   */
  async muat(): Promise<HasilCabang> {
    try {
      const daftar = await firstValueFrom(this.http.get<Cabang[]>(API_URL + 'cabang.php').pipe(timeout(10000)));
      try {
        localStorage.setItem(KUNCI_SALINAN, JSON.stringify(daftar));
      } catch {
        // Penyimpanan penuh tidak boleh membuat data dari server ikut gagal tampil.
      }
      return { daftar, dariSalinan: false };
    } catch {
      const salinan = this.bacaSalinan();
      if (salinan) {
        return { daftar: salinan, dariSalinan: true };
      }
      throw new Error('Data cabang tidak bisa dimuat. Periksa koneksi internet, lalu coba lagi.');
    }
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
