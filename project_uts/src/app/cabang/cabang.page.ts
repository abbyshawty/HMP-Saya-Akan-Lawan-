import { ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import * as L from 'leaflet';
import { Cabang, CabangService } from '../services/cabang.service';

/** Tengah Surabaya, dipakai sebelum data cabang datang. */
const PUSAT_AWAL: L.LatLngTuple = [-7.2575, 112.7521];

/**
 * Marker berupa SVG di dalam kode, bukan berkas PNG, supaya tetap tampil saat offline dan tidak
 * bergantung pada alamat gambar bawaan Leaflet yang rusak setelah di-bundle.
 */
const IKON = L.divIcon({
  className: 'penanda-cabang',
  html:
    '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="42" viewBox="0 0 30 42" aria-hidden="true">' +
    '<path d="M15 1C7.3 1 1 7.2 1 14.8 1 25 15 41 15 41s14-16 14-26.2C29 7.2 22.7 1 15 1z" fill="#2E7D32" stroke="#ffffff" stroke-width="2"/>' +
    '<circle cx="15" cy="15" r="5.5" fill="#F4B400"/></svg>',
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
  private lapisMarker = L.layerGroup();
  private markerPerCabang = new Map<number, L.Marker>();

  constructor(private cabangService: CabangService, private cd: ChangeDetectorRef) { }

  /** Peta dibuat setelah halaman terlihat, karena Leaflet menghitung ukuran dari wadahnya. */
  ionViewDidEnter(): void {
    this.siapkanPeta();
    this.muat();
  }

  async muat(): Promise<void> {
    this.memuat = true;
    this.error = '';
    this.cd.markForCheck();
    try {
      const hasil = await this.cabangService.muat();
      this.daftar = hasil.daftar;
      this.dariSalinan = hasil.dariSalinan;
      this.gambarMarker();
    } catch (e) {
      this.error = (e as Error).message;
    }
    this.memuat = false;
    this.cd.markForCheck();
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
    this.lapisMarker.addTo(this.peta);
  }

  private gambarMarker(): void {
    const peta = this.peta;
    if (!peta) {
      return;
    }
    this.lapisMarker.clearLayers();
    this.markerPerCabang.clear();
    for (const c of this.daftar) {
      if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) {
        continue;
      }
      const marker = L.marker([c.lat, c.lon], { icon: IKON, title: c.nama, alt: c.nama })
        .bindPopup(this.isiPopup(c));
      marker.addTo(this.lapisMarker);
      this.markerPerCabang.set(c.id, marker);
    }
    const titik = [...this.markerPerCabang.values()].map((m) => m.getLatLng());
    if (titik.length === 1) {
      peta.setView(titik[0], 15);
    } else if (titik.length > 1) {
      peta.fitBounds(L.latLngBounds(titik), { padding: [40, 40] });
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
