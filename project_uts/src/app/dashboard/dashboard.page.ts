import { Component, ChangeDetectorRef } from '@angular/core';
import { ProductService } from '../services/product.service';
import { RingkasanToko, TransactionService } from '../services/transaction.service';
import { formatRupiah } from '../shared/format';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  //styleUrls: ['./dashboard.page.scss'],
  standalone: false,
})
export class DashboardPage {
  rp = formatRupiah;
  ringkasan: RingkasanToko | null = null;
  memuatRingkasan = false;
  errorRingkasan = '';

  constructor(
    public productService: ProductService,
    private transactionService: TransactionService,
    private cd: ChangeDetectorRef
  ) {
    productService.berubah.pipe(takeUntilDestroyed()).subscribe(() => cd.markForCheck());
  }

  ionViewWillEnter() {
    this.cd.detectChanges();
    this.muatRingkasan();
  }

  muatRingkasan(): void {
    this.memuatRingkasan = true;
    this.errorRingkasan = '';
    this.cd.markForCheck();
    this.transactionService.ringkasan().subscribe({
      next: (data) => {
        this.ringkasan = data;
        this.memuatRingkasan = false;
        this.cd.markForCheck();
      },
      error: () => {
        // Angka lama dibuang, supaya yang tampil tidak terlihat seperti data terbaru.
        this.ringkasan = null;
        this.errorRingkasan = 'Ringkasan penjualan tidak bisa dimuat. Periksa koneksi internet, lalu coba lagi.';
        this.memuatRingkasan = false;
        this.cd.markForCheck();
      },
    });
  }

  get totalProduk(): number {
    return this.productService.getTotalProduk();
  }
}
