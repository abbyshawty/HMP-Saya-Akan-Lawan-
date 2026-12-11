import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { TransaksiRingkas, TransactionService } from '../services/transaction.service';
import { formatRupiah } from '../shared/format';

@Component({
  selector: 'app-transaksi',
  templateUrl: './transaksi.page.html',
  styleUrls: ['./transaksi.page.scss'],
  standalone: false,
})
export class TransaksiPage {
  daftar: TransaksiRingkas[] = [];
  error = '';
  rp = formatRupiah;

  constructor(private transactionService: TransactionService, private cd: ChangeDetectorRef) { }

  ionViewWillEnter(): void {
    this.muat();
  }

  muat(): void {
    this.error = '';
    this.transactionService.transaksiList().subscribe({
      next: (data) => {
        this.daftar = data;
        this.cd.markForCheck();
      },
      error: () => {
        this.error = 'Gagal memuat riwayat transaksi. Periksa koneksi internet, lalu coba lagi.';
        this.cd.markForCheck();
      },
    });
  }
}
