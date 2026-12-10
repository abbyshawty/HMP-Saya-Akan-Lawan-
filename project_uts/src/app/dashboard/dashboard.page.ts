import { Component, ChangeDetectorRef } from '@angular/core';
import { ProductService } from '../services/product.service';
import { TransactionService } from '../services/transaction.service';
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

  constructor(
    public productService: ProductService,
    private transactionService: TransactionService,
    private cd: ChangeDetectorRef
  ) {
    productService.berubah.pipe(takeUntilDestroyed()).subscribe(() => cd.markForCheck());
  }

  ionViewWillEnter() {
    this.cd.detectChanges();
  }

  get totalProduk(): number {
    return this.productService.getTotalProduk();
  }

  get totalTransaksiHariIni(): number {
    return this.transactionService.getTotalTransaksiHariIni();
  }

  get produkTerlaris(): string {
    return this.transactionService.getProdukTerlaris();
  }
}
