import { ChangeDetectorRef, Component } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular/lazy';
import { KeranjangService } from './services/keranjang.service';
import { TemaService } from './services/tema.service';
import { defineCustomElements } from '@ionic/pwa-elements/loader';
import { ProductService } from './services/product.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  fallbackOffline = false;

  constructor(
    private alertController: AlertController,
    private router: Router,
    private keranjangService: KeranjangService,
    private temaService: TemaService,
    private productService: ProductService,
    private cdr: ChangeDetectorRef
  ) {
    defineCustomElements(window);
    this.productService.siap.then(() => {
      if (this.productService.offline) {
        this.fallbackOffline = true;
        this.cdr.markForCheck();
      }
    });
  }

  /** Belum ada login di UTS, jadi Logout mengosongkan keranjang lalu kembali ke Dashboard. */
  async konfirmasiLogout(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Logout',
      message: 'Keranjang akan dikosongkan. Lanjutkan?',
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Logout',
          role: 'confirm',
          handler: () => {
            this.keranjangService.kosongkan();
            this.router.navigateByUrl('/dashboard');
          },
        },
      ],
    });
    await alert.present();
  }

  masukModeOffline() {
    this.fallbackOffline = false;
  }
}
