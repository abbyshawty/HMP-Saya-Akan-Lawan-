import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { adalahGagal, TransactionService, TransaksiDetail } from '../services/transaction.service';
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
  memuat = false;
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
      this.id = Number(params['id']);
      this.muat();
    });
  }

  muat(): void {
    this.error = '';
    this.transaksi = undefined;
    this.memuat = true;
    this.cd.markForCheck();
    this.transactionService.transaksiDetail(this.id).subscribe({
      next: (data) => {
        if (adalahGagal(data)) {
          this.error = data.message;
        } else {
          this.transaksi = data;
        }
        this.memuat = false;
        this.cd.markForCheck();
      },
      error: () => {
        this.error = 'Gagal memuat transaksi. Periksa koneksi internet, lalu coba lagi.';
        this.memuat = false;
        this.cd.markForCheck();
      },
    });
  }
}