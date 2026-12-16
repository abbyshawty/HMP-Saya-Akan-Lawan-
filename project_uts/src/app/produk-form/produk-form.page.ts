import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Product, ProductService } from '../services/product.service';
import { AnimasiService } from '../services/animasi.service';
import { hargaValid, stokValid, tidakKosong, urlFotoValid } from '../shared/validators';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { FotoService } from '../services/foto.service';

type NamaKolom = 'nama' | 'kategori' | 'hargaBeli' | 'hargaJual' | 'stok' | 'gambar';

@Component({
  selector: 'app-produk-form',
  templateUrl: './produk-form.page.html',
  styleUrls: ['./produk-form.page.scss'],
  standalone: false,
})
export class ProdukFormPage implements OnInit {
  form: FormGroup;

  idUbah: number | null = null;
  tidakDitemukan = false;
  base64: any;
  imageType: string = 'URL';
  mengunggah = false;
  menyimpan = false;
  /** true selama data barang yang mau diubah belum tersedia, supaya tidak tersimpan sebagai barang baru. */
  menunggu = false;
  /** Data barang persis seperti saat dimuat ke form. */
  private asal?: Product;

  private pesanPerKolom: Record<NamaKolom, Record<string, string>> = {
    nama: { required: 'Nama barang wajib diisi.' },
    kategori: { required: 'Pilih salah satu kategori.' },
    hargaBeli: {
      required: 'Harga beli wajib diisi.',
      bukanAngka: 'Harga beli harus berupa angka, tanpa huruf, titik, atau koma.',
      lebihDariNol: 'Harga beli harus lebih dari 0.',
    },
    hargaJual: {
      required: 'Harga jual wajib diisi.',
      bukanAngka: 'Harga jual harus berupa angka, tanpa huruf, titik, atau koma.',
      lebihDariNol: 'Harga jual harus lebih dari 0.',
    },
    stok: {
      required: 'Stok wajib diisi. Isi 0 kalau barang sedang habis.',
      bukanAngka: 'Stok harus berupa bilangan bulat, tanpa huruf, titik, atau koma.',
      negatif: 'Stok tidak boleh negatif.',
    },
    gambar: { urlTidakValid: 'Alamat foto harus diawali http:// atau https://.' },
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    public productService: ProductService,
    private animasiService: AnimasiService,
    private fotoService: FotoService,
    private cdr: ChangeDetectorRef
  ) {
    // FormGroup dibuat di constructor, bukan di deklarasi field, karena this.fb belum ada saat field diisi.
    // Harga dan stok memakai input teks supaya huruf yang diketik tetap terbaca validator dan bisa diberi pesan.
    this.form = this.fb.nonNullable.group({
      nama: ['', [Validators.required, tidakKosong]],
      kategori: ['', [Validators.required]],
      hargaBeli: ['', [Validators.required, hargaValid]],
      hargaJual: ['', [Validators.required, hargaValid]],
      stok: ['', [Validators.required, stokValid]],
      gambar: ['', [urlFotoValid]],
    });
  }

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      if (params['id'] === undefined) {
        return;
      }
      this.menunggu = true;
      this.productService.muat(() => {
        this.menunggu = false;
        const produk = this.productService.getProductById(Number(params['id']));
        if (produk) {
          this.isiForm(produk);
        } else {
          this.tidakDitemukan = true;
        }
        this.cdr.markForCheck();
      });
    });
  }

  private isiForm(produk: Product): void {
    this.idUbah = produk.id;
    this.asal = { ...produk };
    this.form.patchValue({
      nama: produk.nama,
      kategori: produk.kategori,
      hargaBeli: String(produk.hargaBeli),
      hargaJual: String(produk.hargaJual),
      stok: String(produk.stok),
      gambar: produk.gambar,
    });
    this.cdr.markForCheck();
  }

  /** Setelah gagal menyimpan: kalau datanya ternyata sudah berubah di server, tampilkan yang terbaru. */
  private muatUlangJikaBerubah(): void {
    this.productService.muat(() => {
      const baru = this.productService.getProductById(this.idUbah!);
      if (baru && JSON.stringify(baru) !== JSON.stringify(this.asal)) {
        this.isiForm(baru);
      }
    });
  }

  /** Pesan hanya muncul untuk kolom yang sudah disentuh dan salah, supaya kolom lain tidak ikut dimarahi. */
  pesanError(kolom: NamaKolom): string {
    const kontrol = this.form.controls[kolom];
    if (!kontrol.invalid || !(kontrol.touched || kontrol.dirty) || !kontrol.errors) {
      return '';
    }
    const kunci = Object.keys(kontrol.errors)[0];
    return this.pesanPerKolom[kolom][kunci] ?? 'Isian ini belum benar.';
  }

  async captureImage() {
    try {
      const image = await Camera.getPhoto({
        quality: 50,
        resultType: CameraResultType.Base64,
        source: CameraSource.Camera,
      });
      const base64Image = 'data:image/png;base64,' + image.base64String;
      this.base64 = base64Image;
      this.form.patchValue({ gambar: '' });
      this.cdr.markForCheck();
    } catch (e) {
      alert("Kamera tidak bisa dipakai. Izin akses kamera ditolak atau pengambilan foto dibatalkan.");
    }
  }

  simpan(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      setTimeout(() => this.animasiService.getarSebentar('app-produk-form ion-item.salah'));
      return;
    }
    const nilai = this.form.getRawValue();
    const data = {
      nama: nilai.nama.trim(),
      kategori: nilai.kategori,
      hargaBeli: Number(nilai.hargaBeli),
      hargaJual: Number(nilai.hargaJual),
      stok: Number(nilai.stok),
      gambar: nilai.gambar.trim(),
    };

    if (this.imageType == 'Camera' && this.base64) {
      this.mengunggah = true;
      this.fotoService.uploadImage(data.nama, this.base64).subscribe({
        next: (response: any) => {
          this.mengunggah = false;
          if (response.result === 'success') {
            data.gambar = "https://ubaya.fun/hybrid/160424202/images/" + encodeURIComponent(data.nama) + ".png";
            this.simpanData(data);
          } else {
            alert("Foto gagal diunggah: " + response.error);
          }
          this.cdr.markForCheck();
        },
        error: () => {
          this.mengunggah = false;
          alert("Foto gagal diunggah. Periksa koneksi internet lalu coba lagi.");
          this.cdr.markForCheck();
        },
      });
    } else {
      this.simpanData(data);
    }
  }

  private simpanData(data: Omit<Product, 'id'>): void {
    this.menyimpan = true;
    this.cdr.markForCheck();
    const gagal = (pesan: string) => {
      this.menyimpan = false;
      if (this.idUbah !== null) {
        this.muatUlangJikaBerubah();
      }
      alert(pesan);
      this.cdr.markForCheck();
    };
    const permintaan = this.idUbah !== null
      ? this.productService.ubah(this.idUbah, data, this.asal)
      : this.productService.tambah(data);
    permintaan.subscribe({
      next: (jawaban) => {
        if (jawaban.result !== 'success') {
          gagal(jawaban.message ?? 'Server menolak data.');
          return;
        }
        this.productService.muat(() => {
          this.menyimpan = false;
          this.router.navigate(['/produk']);
          this.cdr.markForCheck();
        });
      },
      error: () => gagal('Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.'),
    });
  }
}
