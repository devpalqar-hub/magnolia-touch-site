import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MemorialService } from '../service/memorial.service';
import { CommonModule } from '@angular/common';
import { FooterComponent } from "../../../shared/footer/footer.component";
import { HeaderComponent } from "../../../shared/header/header.component";

@Component({
  selector: 'app-memorial-success',
  standalone: true,
  imports: [CommonModule, RouterLink, FooterComponent, HeaderComponent],
  templateUrl: './memorial-success.component.html',
  styleUrls: ['./memorial-success.component.css']
})
export class MemorialSuccessComponent implements OnInit {

  slug?: string;
  qrUrl?: string;
  memorialUrl?: string;
  loading = true;
  errorMessage?: string;
  memorial: any = null;
  retryCount = 0;
  maxRetries = 5;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private service: MemorialService
  ) {}

  ngOnInit(): void {
  this.slug = this.cleanSlug(this.route.snapshot.queryParamMap.get('slug'));

  if (!this.slug) {
    this.errorMessage = "No memorial reference found";
    this.loading = false;
    return;
  }

  this.setupUrls();
  this.tryFetchQrWithRetry();
}


 setupUrls() {
  this.memorialUrl = `https://magnoliatouch.com/memorial/${this.slug}`;
  console.log("Memorial URL:", this.memorialUrl);
}

tryFetchQrWithRetry() {
  this.getQrFromServer();

  const interval = setInterval(() => {
    if (this.qrUrl) {
      clearInterval(interval);
      return;
    }

    if (this.retryCount >= this.maxRetries) {
      clearInterval(interval);
      console.warn("⚠️ QR not generated after retries.");
      return;
    }

    console.log("⏳ Retrying QR fetch...");
    this.retryCount++;
    this.getQrFromServer();

  }, 1500);
}


  getQrFromServer() {
  this.service.getQrByFilename(this.slug!).subscribe({
    next: (res: any) => {
      if (res?.data?.url) {
        this.qrUrl = res.data.url;
        this.loading = false;
        console.log("✔️ QR loaded from server:", this.qrUrl);
      } else {
        console.warn("⚠️ QR response missing url:", res);
      }
    },
    error: (err) => {
      console.error("❌ Failed to fetch QR:", err);
      this.loading = false;
    }
  });
}


//   generateQrCode() {
//   this.service.generateQr(this.memorialUrl!, this.slug!).subscribe({
//     next: (res: any) => {
//       if (res?.url) {
//         this.qrUrl = res.url;
//         console.log("✔️ QR generated:", this.qrUrl);
//       }
//     },
//     error: (err) => {
//       console.error("❌ QR generate failed:", err);
//     }
//   });
// }

  
  verifyQrImage() {
    if (!this.qrUrl) return;
    
    const img = new Image();
    img.onload = () => console.log("✅ QR image verified");
    img.onerror = () => {
      console.error("❌ QR not found:", this.qrUrl);
    };
    img.src = this.qrUrl;
  }
  
  private cleanSlug(slugParam: string | null): string | undefined {
    if (!slugParam) return undefined;
    return slugParam.split('?')[0].split('&')[0].trim() || undefined;
  }

  downloadQR() {
  if (!this.qrUrl || !this.slug) return;
  this.service.downloadQrImage(this.qrUrl, `memorial-qr-${this.slug}.png`);
}



  copyLink() {
    if (!this.memorialUrl) return;
    navigator.clipboard.writeText(this.memorialUrl);
    alert("Memorial link copied!");
  }

  shareMemorial() {
    if (navigator.share && this.memorialUrl) {
      navigator.share({
        title: "Memorial Page",
        text: "Visit this memorial page",
        url: this.memorialUrl
      });
    } else {
      this.copyLink();
    }
  }

  viewMemorial() {
    if (this.slug) {
      this.router.navigate(['/memorial', this.slug]);
    }
  }


}