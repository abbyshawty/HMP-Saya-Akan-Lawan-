import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './product.service';

export interface ItemTransaksi {
  id: number;
  nama: string;
  harga: number;
  qty: number;
}

export interface Pelanggan { id: number; nama: string; telepon: string; alamat: string; }
export interface TransaksiRingkas { id: number; tanggal: string; total: number; }
export interface TransaksiDetail { id: number; tanggal: string; total: number; pelanggan: Pelanggan; items: ItemTransaksi[]; }

export interface Transaction {
  id: number;
  tanggal: Date;
  items: ItemTransaksi[];
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private transactions: Transaction[] = [];

  constructor(private http: HttpClient) { }

  getTransactions(): Transaction[] {
    return this.transactions;
  }

  addTransaction(items: ItemTransaksi[], total: number) {
    const newTransaction: Transaction = {
      id: this.transactions.length + 1,
      tanggal: new Date(),
      items: [...items],
      total: total
    };
    this.transactions.push(newTransaction);
  }

  getById(id: number): Transaction | undefined {
    return this.transactions.find(t => t.id === id);
  }

    private hariIni(t: Transaction): boolean {
    return t.tanggal.toDateString() === new Date().toDateString();
  }

  getTotalTransaksiHariIni(): number {
    return this.transactions
      .filter(t => this.hariIni(t))
      .reduce((sum, t) => sum + t.total, 0);
  }

  getProdukTerlaris(): string {
    const jumlah: { [nama: string]: number } = {};
    for (const t of this.transactions) {
      for (const i of t.items) {
        jumlah[i.nama] = (jumlah[i.nama] || 0) + i.qty;
      }
    }

    let terlaris = '-';
    let terbanyak = 0;
    for (const nama in jumlah) {
      if (jumlah[nama] > terbanyak) {
        terbanyak = jumlah[nama];
        terlaris = nama;
      }
    }
    return terlaris;
  }

  transaksiList(): Observable<any> {
    return this.http.get(API_URL + 'transaksi.php');
  }

  transaksiDetail(id: number): Observable<any> {
    return this.http.get(API_URL + 'transaksi_detail.php?id=' + id);
  }

  pelangganList(): Observable<any> {
    return this.http.get(API_URL + 'pelanggan.php');
  }

  simpanTransaksi(pelangganId: number, total: number, items: ItemTransaksi[]): Observable<any> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('pelanggan_id', pelangganId.toString());
    body.set('total', total.toString());
    body.set('items', JSON.stringify(items));
    return this.http.post(API_URL + 'new_transaksi.php', body.toString(), { headers });
  }
}
