import { Injectable } from '@angular/core';
import { environment } from '../../../../environment/environment';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/interceptor/auth.service';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MemorialService {

  private BaseUrl = `${environment.apiUrl}/memories`
  private UserUrl = `${environment.apiUrl}/user`
  private StripeUrl = `${environment.apiUrl}/stripe`

  constructor(
    private http: HttpClient, private auth: AuthService
  ) { }

  createMemorial(itm: any) {
    return this.http.post(`${this.BaseUrl}/create-memorial-profile`, itm)
  }

  getMemorial(code: string) {
    return this.http.get(`${this.BaseUrl}?code=${code}`)
  }

  addGuestBook(itm: any, code: any) {
    return this.http.post(`${this.BaseUrl}/add-guestbook?code=${code}`, itm)
  }

  deleteGuestBook(code: string, id: any) {
    return this.http.get(`${this.BaseUrl}/delete-guestmessages?code=${code}&id=${id}`)
  }

  updateGuestBookStatus(code: string, id: any) {
    return this.http.patch(`${this.BaseUrl}/approve-guestmessages?code=${code}&id=${id}`, {})
  }

  approveGuestBook(code: any, page: number, limit: number) {
    return this.http.get(`${this.BaseUrl}/guestmessages?code=${code}&page=${page}&limit=${limit}`)
  }

  UnApproveGuestBook(code: any, page: number, limit: number) {
    return this.http.get(`${this.BaseUrl}/unapproved-guestmessages?code=${code}&page=${page}&limit=${limit}`)
  }

  deleteGalleryImage() {
    return this.http.delete(`${environment.apiUrl}/gallery/draft`)
  }

  getAddress() {
    return this.http.get(`${this.UserUrl}/get-user-address`)
  }

  addAddress(itm: any) {
    return this.http.post(`${this.UserUrl}/create-user-address`, itm)
  }

  updateAddress(id: any, itm: any){
    return this.http.patch(`${this.UserUrl}/update-user-address/${id}`, itm)
  }

  deleteAddress(id:any){
    return this.http.delete(`${this.UserUrl}/delete-user-address/${id}`)
  }

  createPayment(itm: any){
    return this.http.post(`${this.StripeUrl}/create-payment-intent`, itm)
  }

  saveDraft(formData: FormData | any) {
  return this.http.post(`${this.BaseUrl}/save-draft`, formData);
  }

  getDraft(slug: string) {
    return this.http.get(`${this.BaseUrl}/get-draft/${slug}`);
  }



addBiography(slug: string, description: string) {
  return this.http.post(`${environment.apiUrl}/biography/${slug}`, {
    description
  });
}

updateBiography(slug: string, description: string) {
  return this.http.patch(`${environment.apiUrl}/biography/${slug}`, {
    description
  });
}

getBiography(slug: string) {
  return this.http.get(`${environment.apiUrl}/biography/${slug}`);
}

submitDraft(body: any) {
  const email = this.auth.getUserEmail();

  return this.http.post(
    `${environment.apiUrl}/memories/submit-draft?email=${email}`,
    body
  );
}

generateQr(finalMemorialUrl: string, filename: string) {
  const url = `${environment.apiUrl}/qr/generate?link=${encodeURIComponent(finalMemorialUrl)}`;

  const body = {
    link: finalMemorialUrl,
    filename: filename
  };

  return this.http.post(url, body, {
    headers: {
      Authorization: `Bearer ${this.auth.getToken()}`
    }
  });
}


getQrByFilename(filename: string) {
  return this.http.get(`${environment.apiUrl}/qr/${filename}`, {
    headers: {
      Authorization: `Bearer ${this.auth.getToken()}`
    }
  }  
  )
}

downloadQrImage(qrUrl: string, filename: string) {
  fetch(qrUrl)
    .then(res => res.blob())
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);
    })
    .catch(err => console.error('QR download failed:', err));
}


updateProfile(slug: string, formData: FormData) {
  return this.http.patch(
    `${this.BaseUrl}/update/profile?slug=${slug}`,
    formData
  );
}

}
