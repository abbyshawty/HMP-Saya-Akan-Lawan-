import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Transaction, TransactionService, TransaksiDetail } from '../services/transaction.service';
import { formatRupiah } from '../shared/format';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-transaksi-detail',
  templateUrl: './transaksi-detail.page.html',
  styleUrls: ['./transaksi-detail.page.scss'],
  standalone: false,
})
export class TransaksiDetailPage implements OnInit {
  transaksi: TransaksiDetail | undefined;
  error = '';
  rp = formatRupiah;
  private id = 0;

  constructor(
    private route: ActivatedRoute,
    private transactionService: TransactionService,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      this.id = params['id'];
      this.muat();
    });
  }

  muat(): void {
    this.error = '';
    this.transaksi = undefined;
    this.transactionService.transaksiDetail(this.id).subscribe({
      next: (data) => {
        if (data.result === 'fail') {
          this.error = data.message;
        } else {
          this.transaksi = data;
        }
        this.cd.markForCheck();
      },
      error: () => {
        this.error = 'Gagal memuat transaksi. Periksa koneksi internet, lalu coba lagi.';
        this.cd.markForCheck();
      },
    });
  }
}