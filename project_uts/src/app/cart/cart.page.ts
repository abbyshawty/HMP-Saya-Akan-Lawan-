import { Component, ChangeDetectorRef } from '@angular/core';
import { AnimationController, AlertController } from '@ionic/angular';
import { KeranjangService, ItemKeranjang } from '../services/keranjang.service';
import { TransactionService } from '../services/transaction.service';
import { ProductService } from '../services/product.service';
import { formatRupiah } from '../shared/format';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.page.html',
  //styleUrls: ['./cart.page.scss'],
  standalone: false,
})
export class CartPage {
  rp = formatRupiah;
  memproses = false;
  daftarPelanggan: any[] = [];
  pelangganId = 0;

  constructor(
    private animationCtrl: AnimationController,
    private alertController: AlertController,
    public keranjangService: KeranjangService,
    private transactionService: TransactionService,
    private productService: ProductService,
    private cd: ChangeDetectorRef
  ) { }

  ionViewWillEnter() {
    this.transactionService.pelangganList().subscribe({
      next: (data) => { this.daftarPelanggan = data; this.cd.markForCheck(); },
      error: () => { this.daftarPelanggan = []; this.cd.markForCheck(); }
    })
    this.cd.detectChanges();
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
    this.memproses = true;
    this.cd.markForCheck();
    try {
      await this.productService.kurangiStok(itemsForTransaction.map(({ id, qty }) => ({ id, qty })));
    } catch (e) {
      const gagal = await this.alertController.create({
        header: 'Checkout Gagal',
        message: (e as Error).message,
        buttons: ['OK'],
      });
      await gagal.present();
      return;
    } finally {
      this.memproses = false;
      this.cd.markForCheck();
    }

    this.transactionService.addTransaction(itemsForTransaction, total);
    this.transactionService.simpanTransaksi(this.pelangganId, total, itemsForTransaction).subscribe({
      next: (data) => {
        if (data.result !== 'success') {
          this.alertController.create({ header: 'Transaksi gagal disimpan', message: data.message, buttons: ['OK'] }).then(a => a.present());
        }
      },
      error: () => {
        this.alertController.create({ header: 'Transaksi gagal disimpan', message: 'Server tidak bisa dihubungi.', buttons: ['OK'] }).then(a => a.present());
      },
    });
    this.keranjangService.kosongkan();
    this.cd.markForCheck();

    const alert = await this.alertController.create({
      header: 'Checkout Berhasil!',
      message: 'Transaksi Anda telah disimpan.',
      buttons: ['OK'],
    });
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
