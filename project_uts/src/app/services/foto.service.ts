import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class FotoService {
  constructor(private http: HttpClient) {}

  uploadImage(p_name: string, p_base64: string) {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();
    body.set('name', p_name.toString());
    body.set('base64', p_base64.toString());
    const urlEncodedData = body.toString();
    return this.http.post("https://ubaya.fun/hybrid/160424202/upload_image.php", urlEncodedData, { headers });
  }
}