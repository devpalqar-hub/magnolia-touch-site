import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MemorialService } from '../service/memorial.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-memorial-success',
  standalone: true,
  imports: [CommonModule],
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
    const slugParam = this.route.snapshot.queryParamMap.get('slug');
    this.slug = this.cleanSlug(slugParam);

    console.log("🎉 Memorial Success - Slug:", this.slug);

    if (!this.slug) {
      this.errorMessage = "No memorial reference found";
      this.loading = false;
      return;
    }

    this.setupUrls();
  }


  setupUrls() {
    const baseUrl = window.location.origin;
    this.memorialUrl = `${baseUrl}/page/${this.slug}`;
    this.qrUrl = `https://api.magnoliatouch.com/qr/${this.slug}.png`;
    
    console.log("🔗 Memorial URL:", this.memorialUrl);
    console.log("🖼️ QR URL:", this.qrUrl);
  }

  generateQrCode() {
    if (!this.memorialUrl || !this.slug) {
      this.loading = false;
      return;
    }

    this.service.generateQr(this.memorialUrl, this.slug).subscribe({
      next: (res: any) => {
        console.log("✅ QR generated:", res);
        const fname = res?.data?.filename || this.slug;
        const cleanFname = fname.split('?')[0].split('&')[0];
        this.qrUrl = `https://api.magnoliatouch.com/qr/${cleanFname}.png`;
        this.loading = false;
        this.verifyQrImage();
      },
      error: (err) => {
        console.warn("⚠️ QR generation failed, using default:", err);
        this.loading = false;
      }
    });
  }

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
    if (!this.qrUrl) return;
    const a = document.createElement('a');
    a.href = this.qrUrl;
    a.download = `memorial-qr-${this.slug}.png`;
    a.click();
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