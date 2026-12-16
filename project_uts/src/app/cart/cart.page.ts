import { Component, ChangeDetectorRef } from '@angular/core';
import { AnimationController, AlertController } from '@ionic/angular';
import { KeranjangService, ItemKeranjang } from '../services/keranjang.service';
import { ItemTransaksi, Pelanggan, TransactionService } from '../services/transaction.service';
import { ProductService } from '../services/product.service';
import { formatRupiah } from '../shared/format';
import { timeout } from 'rxjs';

const KUNCI_TERTUNDA = 'app_transaksi_tertunda';

/** Data yang rusak diabaikan supaya halaman Keranjang tetap bisa dibuka. */
function bacaTertunda() {
  try {
    const data = JSON.parse(localStorage.getItem(KUNCI_TERTUNDA) ?? 'null');
    return Array.isArray(data?.items) ? data : null;
  } catch {
    return null;
  }
}

@Component({
  selector: 'app-cart',
  templateUrl: './cart.page.html',
  //styleUrls: ['./cart.page.scss'],
  standalone: false,
})
export class CartPage {
  rp = formatRupiah;
  memproses = false;
  daftarPelanggan: Pelanggan[] = [];
  pelangganId = 0;
  memuatPelanggan = false;
  errorPelanggan = '';
  /** kode mencegah transaksi tercatat dua kali kalau jawaban server hilang lalu dikirim ulang. */
  tertunda: { kode?: string; pelangganId: number; total: number; items: ItemTransaksi[] } | null =
    bacaTertunda();

  constructor(
    private animationCtrl: AnimationController,
    private alertController: AlertController,
    public keranjangService: KeranjangService,
    private transactionService: TransactionService,
    private productService: ProductService,
    private cd: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.muatPelanggan();
    this.cd.detectChanges();
  }

  muatPelanggan(): void {
    this.memuatPelanggan = true;
    this.errorPelanggan = '';
    this.cd.markForCheck();
    this.transactionService.pelangganList().pipe(timeout(10000)).subscribe({
      next: (data) => {
        this.daftarPelanggan = data;
        this.memuatPelanggan = false;
        this.cd.markForCheck();
      },
      error: () => {
        this.errorPelanggan = 'Gagal memuat daftar pelanggan. Periksa koneksi internet, lalu coba lagi.';
        this.memuatPelanggan = false;
        this.cd.markForCheck();
      },
    });
  }

  ionViewDidEnter() {
    this.animateCartCard();
  }

  get cartItems(): ItemKeranjang[] {
    return this.keranjangService.items;
  }

  get totalHarga(): number {
    return this.keranjangService.total();
  }

  tambahQty(item: ItemKeranjang) {
    this.keranjangService.ubahQty(item.id, 1);
  }

  kurangQty(item: ItemKeranjang) {
    this.keranjangService.ubahQty(item.id, -1);
  }

  async checkout() {
    if (this.memproses) {
      return;
    }
    if (this.tertunda) {
      const a = await this.alertController.create({
        header: 'Ada transaksi tertunda',
        message: 'Kirim ulang transaksi sebelumnya dulu.',
        buttons: ['OK'],
      });
      await a.present();
      return;
    }
    if (this.cartItems.length === 0) {
      const alert = await this.alertController.create({
        header: 'Keranjang Kosong',
        message: 'Silakan pilih produk terlebih dahulu.',
        buttons: ['OK'],
      });
      await alert.present();
      return;
    }
    if (this.pelangganId === 0) {
      const a = await this.alertController.create({
        header: 'Pelanggan belum dipilih.',
        message: 'Silahkan pilih pelanggan sebelum konfirmasi.',
        buttons: ['OK'],
      });
      await a.present();
      return;
    }


    // Map ItemKeranjang ke format yang dibutuhkan TransactionService
    const itemsForTransaction = this.cartItems.map(item => ({
      id: item.id,
      nama: item.nama,
      harga: item.harga,
      qty: item.qty,
    }));
    const total = this.totalHarga;

    // Stok dikurangi di server dulu. Kalau gagal, keranjang dibiarkan utuh.
    const pelangganId = this.pelangganId;
    this.memproses = true;
    this.cd.markForCheck();
    const gagal = (pesan: string) => {
      this.memproses = false;
      this.cd.markForCheck();
      this.tampilkan('Checkout Gagal', pesan);
    };
    this.productService.kurangiStok(itemsForTransaction.map(({ id, qty }) => ({ id, qty }))).subscribe({
      next: (jawaban) => {
        if (jawaban.result !== 'success') {
          gagal(jawaban.message ?? 'Server menolak data.');
          return;
        }
        // Stok sudah berkurang, jadi transaksinya dicatat dulu di perangkat sampai server menerimanya.
        this.tertunda = { kode: this.buatKode(pelangganId), pelangganId, total, items: itemsForTransaction };
        localStorage.setItem(KUNCI_TERTUNDA, JSON.stringify(this.tertunda));
        this.keranjangService.kosongkan();
        this.productService.muat();
        this.kirimUlang();
      },
      error: () => gagal('Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.'),
    });
  }

  /** Mengirim transaksi yang belum tersimpan. Stok tidak dikurangi lagi. */
  kirimUlang(): void {
    const t = this.tertunda;
    if (!t) {
      return;
    }
    // Transaksi tertunda dari versi lama belum punya kode.
    if (!t.kode) {
      t.kode = this.buatKode(t.pelangganId);
      localStorage.setItem(KUNCI_TERTUNDA, JSON.stringify(t));
    }
    this.memproses = true;
    this.cd.markForCheck();
    const belumTersimpan = () => {
      this.memproses = false;
      this.cd.markForCheck();
      this.tampilkan('Transaksi belum tersimpan',
        'Stok sudah dikurangi, tetapi transaksi belum diterima server. Tekan "Kirim ulang" di Keranjang saat koneksi baik.');
    };
    this.transactionService.simpanTransaksi(t.kode, t.pelangganId, t.items).subscribe({
      next: (jawaban) => {
        if (jawaban.result !== 'success') {
          belumTersimpan();
          return;
        }
        this.tertunda = null;
        localStorage.removeItem(KUNCI_TERTUNDA);
        this.memproses = false;
        this.cd.markForCheck();
        this.tampilkan('Checkout Berhasil!', 'Transaksi Anda telah disimpan.');
      },
      error: belumTersimpan,
    });
  }

  /** Waktu dalam milidetik ditambah id pelanggan, cukup unik untuk satu toko. */
  private buatKode(pelangganId: number): string {
    return Date.now() + '-' + pelangganId;
  }

  private async tampilkan(header: string, message: string): Promise<void> {
    const alert = await this.alertController.create({ header, message, buttons: ['OK'] });
    await alert.present();
  }

  animateCartCard() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    // Dibatasi ke app-cart karena halaman Tab lain tetap ada di DOM dan punya ion-card juga.
    const cardElement = document.querySelector('app-cart ion-card') as HTMLElement;
    if (cardElement) {
      const animation = this.animationCtrl
        .create()
        .addElement(cardElement)
        .duration(800)
        .iterations(1)
        .keyframes([
          { offset: 0, opacity: '0', transform: 'translateY(30px)' },
          { offset: 1, opacity: '1', transform: 'translateY(0px)' },
        ]);
      animation.play();
    }
  }
}
