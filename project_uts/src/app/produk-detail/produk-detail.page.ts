import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Product, ProductService } from '../services/product.service';
import { KeranjangService } from '../services/keranjang.service';
import { AnimasiService } from '../services/animasi.service';
import { formatRupiah, GAMBAR_BAWAAN } from '../shared/format';

@Component({
  selector: 'app-produk-detail',
  templateUrl: './produk-detail.page.html',
  styleUrls: ['./produk-detail.page.scss'],
  standalone: false,
})
export class ProdukDetailPage implements OnInit {
  idProduk = 0;
  menghapus = false;
  pesan = '';
  fotoBawaan = GAMBAR_BAWAAN;
  rp = formatRupiah;

  constructor(
    private route: ActivatedRoute,
    public productService: ProductService,
    private keranjangService: KeranjangService,
    private animasiService: AnimasiService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    productService.berubah.pipe(takeUntilDestroyed()).subscribe(() => cdr.markForCheck());
  }

  /** Dibaca dari service tiap kali, jadi ikut berubah setelah data dimuat atau diubah. */
  get produk(): Product | undefined {
    return this.productService.getProductById(this.idProduk);
  }

  ngOnInit(): void {
    // Parameter :id dari URL /produk/:id. Memakai subscribe supaya halaman ikut berubah kalau id berubah.
    this.route.params.subscribe((params) => {
      this.idProduk = Number(params['id']);
      this.pesan = '';
    });
  }

  /** Animasi 1: foto dan isi detail muncul bergantian saat halaman dibuka. */
  ionViewDidEnter(): void {
    this.animasiService.munculBertahap('app-produk-detail .foto, app-produk-detail .isi > *');
  }

  untungPerBuah(): number {
    return this.produk ? this.produk.hargaJual - this.produk.hargaBeli : 0;
  }

  /** Model produk memakai hargaJual, KeranjangService memakai harga. */
  tambahKeKeranjang(): void {
    if (!this.produk) {
      return;
    }
    const p = this.produk;
    const hasil = this.keranjangService.tambah({ id: p.id, nama: p.nama, harga: p.hargaJual, stok: p.stok });
    if (hasil === 'ok') {
      this.pesan = p.nama + ' masuk keranjang. Isi keranjang: ' + this.keranjangService.jumlahSatuan() + ' barang.';
    } else if (hasil === 'melebihi-stok') {
      this.pesan = 'Stok ' + p.nama + ' hanya ' + p.stok + ', semuanya sudah di keranjang.';
    } else {
      this.pesan = 'Stok ' + p.nama + ' habis.';
    }
  }

  async hapus(): Promise<void> {
    const p = this.produk;
    if (!p || !confirm('Hapus ' + p.nama + ' dari daftar produk?')) {
      return;
    }
    this.menghapus = true;
    this.cdr.markForCheck();
    try {
      await this.productService.hapus(p.id);
      this.keranjangService.hapus(p.id);
      this.router.navigate(['/produk']);
    } catch (e) {
      alert((e as Error).message);
    }
    this.menghapus = false;
    this.cdr.markForCheck();
  }

  /** Foto yang gagal dimuat diganti gambar bawaan. */
  gantiKeBawaan(event: Event): void {
    const gambar = event.target as HTMLImageElement;
    if (gambar.src !== this.fotoBawaan) {
      gambar.src = this.fotoBawaan;
    }
  }
}
