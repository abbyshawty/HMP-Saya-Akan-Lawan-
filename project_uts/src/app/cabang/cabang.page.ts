import { ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import * as L from 'leaflet';
import { Cabang, CabangService } from '../services/cabang.service';

/** Tengah Surabaya, dipakai sebelum data cabang datang. */
const PUSAT_AWAL: L.LatLngTuple = [-7.2575, 112.7521];

/** Gambar marker disimpan di assets, jadi ikut ter-cache oleh PWA. */
const IKON = L.icon({
  iconUrl: 'assets/penanda-cabang.svg',
  iconSize: [30, 42],
  iconAnchor: [15, 41],
  popupAnchor: [0, -36],
});

@Component({
  selector: 'app-cabang',
  templateUrl: './cabang.page.html',
  styleUrls: ['./cabang.page.scss'],
  standalone: false,
})
export class CabangPage implements OnDestroy {
  @ViewChild('peta', { static: true }) wadahPeta!: ElementRef<HTMLElement>;

  daftar: Cabang[] = [];
  memuat = false;
  error = '';
  dariSalinan = false;
  petaGagal = false;

  private peta?: L.Map;
  private markerPerCabang = new Map<number, L.Marker>();

  constructor(private cabangService: CabangService, private cd: ChangeDetectorRef) { }

  /** Peta dibuat setelah halaman terlihat, karena Leaflet menghitung ukuran dari wadahnya. */
  ionViewDidEnter(): void {
    this.siapkanPeta();
    this.muat();
  }

  muat(): void {
    this.memuat = true;
    this.error = '';
    this.cd.markForCheck();
    this.cabangService.muat(
      (hasil) => {
        this.daftar = hasil.daftar;
        this.dariSalinan = hasil.dariSalinan;
        this.gambarMarker();
        this.memuat = false;
        this.cd.markForCheck();
      },
      (pesan) => {
        this.error = pesan;
        this.memuat = false;
        this.cd.markForCheck();
      },
    );
  }

  /** Dipanggil saat baris cabang diketuk: peta bergeser ke marker dan membuka infonya. */
  fokus(cabang: Cabang): void {
    const marker = this.markerPerCabang.get(cabang.id);
    if (!this.peta || !marker) {
      return;
    }
    this.peta.flyTo(marker.getLatLng(), 16);
    marker.openPopup();
  }

  ngOnDestroy(): void {
    this.peta?.remove();
  }

  private siapkanPeta(): void {
    if (this.peta) {
      this.peta.invalidateSize();
      return;
    }
    this.peta = L.map(this.wadahPeta.nativeElement).setView(PUSAT_AWAL, 12);
    const ubin = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });
    ubin.on('tileerror', () => {
      this.petaGagal = true;
      this.cd.markForCheck();
    });
    ubin.on('tileload', () => {
      if (this.petaGagal) {
        this.petaGagal = false;
        this.cd.markForCheck();
      }
    });
    ubin.addTo(this.peta);
  }

  private gambarMarker(): void {
    const peta = this.peta;
    if (!peta) {
      return;
    }
    this.markerPerCabang.forEach((m) => m.remove());
    this.markerPerCabang.clear();
    let jumlahLat = 0;
    let jumlahLon = 0;
    for (const c of this.daftar) {
      if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) {
        continue;
      }
      const marker = L.marker([c.lat, c.lon], { icon: IKON, title: c.nama, alt: c.nama })
        .bindPopup(this.isiPopup(c));
      marker.addTo(peta);
      this.markerPerCabang.set(c.id, marker);
      jumlahLat += c.lat;
      jumlahLon += c.lon;
    }
    // Peta dipusatkan di tengah-tengah semua cabang.
    const n = this.markerPerCabang.size;
    if (n > 0) {
      peta.setView([jumlahLat / n, jumlahLon / n], n === 1 ? 15 : 12);
    }
  }

  /** Dibuat dari elemen DOM dengan textContent, supaya teks dari server tidak pernah dibaca sebagai HTML. */
  private isiPopup(c: Cabang): HTMLElement {
    const kotak = document.createElement('div');
    const nama = document.createElement('strong');
    nama.textContent = c.nama;
    const alamat = document.createElement('p');
    alamat.textContent = c.alamat;
    const jam = document.createElement('p');
    jam.textContent = 'Jam operasional: ' + c.jamOperasional;
    kotak.append(nama, alamat, jam);
    return kotak;
  }
}
