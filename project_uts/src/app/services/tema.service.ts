import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class TemaService {
  gelap = false;

  // Membaca pilihan tema dari Local Storage saat service dibuat
  constructor() {
    const tersimpan = localStorage.getItem('app_tema') ?? 'terang';
    this.atur(tersimpan == 'gelap');
  }

  /** Kelas ion-palette-dark di <html> mengaktifkan penimpaan warna di variables.scss. */
  atur(gelap: boolean): void {
    this.gelap = gelap;
    document.documentElement.classList.toggle('ion-palette-dark', gelap);
    localStorage.setItem('app_tema', gelap ? 'gelap' : 'terang'); 
  }

  balik(): void {
    this.atur(!this.gelap);
  }
}
