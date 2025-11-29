import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MemorialService } from '../service/memorial.service';
import { AlertService } from '../../../shared/alert/service/alert.service';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.css']
})
export class PaymentComponent implements OnInit {
  paymentMethod: string = '';
  payload: any;
  selectedAddress: any = null;
  slug: string | null = null;
  loading: boolean = false;

  constructor(
    private router: Router,
    private service: MemorialService,
    private alertService: AlertService
  ) {
    const nav = this.router.getCurrentNavigation();
    this.payload = nav?.extras.state;

    console.log("=== PAYMENT COMPONENT DEBUG ===");
    console.log("Full payload:", this.payload);
    console.log("================================");
  }

  ngOnInit(): void {
    this.slug = this.extractSlug();
    this.selectedAddress = this.payload?.selectedAddress || null;

    console.log("Payment initialized with:", {
      slug: this.slug,
      selectedAddress: this.selectedAddress,
      hasPayload: !!this.payload
    });

    if (!this.slug) {
      console.error("No slug found in payment component");
      this.alertService.showAlert({
        message: 'Error: Missing memorial reference',
        type: 'error',
        autoDismiss: true
      });
      this.router.navigate(['/memorial-create']);
      return;
    }

    if (!this.selectedAddress) {
      console.error("No address found in payment component");
      this.alertService.showAlert({
        message: 'Error: Missing delivery address',
        type: 'error',
        autoDismiss: true
      });
      this.router.navigate(['/memorial-summary']);
      return;
    }

    this.verifyMemorialExists();
  }

  private extractSlug(): string | null {
    if (this.payload?.slug) {
      console.log("✅ Slug from payload:", this.payload.slug);
      return this.payload.slug;
    }

    const storedSlug = localStorage.getItem('last_memorial_slug');
    if (storedSlug) {
      console.log("Slug from localStorage:", storedSlug);
      return storedSlug;
    }

    console.error("No slug found");
    return null;
  }

  verifyMemorialExists() {
    console.log("Verifying memorial exists:", this.slug);
    
    this.service.getMemorial(this.slug!).subscribe({
      next: (res: any) => {
        console.log("Memorial verified, ready for payment:", res?.data);
      },
      error: (err) => {
        console.error(" Memorial not found:", err);
        
        if (err.status === 404) {
          this.alertService.showAlert({
            message: 'Memorial draft not found. Please create it again.',
            type: 'error',
            autoDismiss: true
          });
          this.router.navigate(['/memorial-create']);
        }
      }
    });
  }

  initiatePayment() {
    if (!this.selectedAddress?.deli_address_id) {
      this.alertService.showAlert({
        message: 'Please select a delivery address',
        type: 'error',
        autoDismiss: true
      });
      return;
    }

    if (!this.slug) {
      console.error(" Missing slug for payment");
      this.alertService.showAlert({
        message: 'Error: Missing memorial reference',
        type: 'error',
        autoDismiss: true
      });
      return;
    }

    const baseUrl = window.location.origin;
    const successUrl = `${baseUrl}/memorial-success?slug=${this.slug}`;
    const cancelUrl = `${baseUrl}/payment`;

    const body = {
      slug: this.slug,
      shippingaddressId: this.selectedAddress.deli_address_id,
      successUrl: successUrl,
      cancelUrl: cancelUrl
    };

    console.log("Initiating payment with:", body);

    this.loading = true;

    this.service.submitDraft(body).subscribe({
      next: (res: any) => {
        console.log("✅ Payment response:", res);
        this.loading = false;

        const paymentUrl = 
          res?.paymentUrl || 
          res?.payment_url || 
          res?.booking?.checkout_url ||
          res?.checkout_url;

        if (paymentUrl) {
          console.log("➡️ Redirecting to:", paymentUrl);
          window.location.href = paymentUrl;
        } else {
          console.error("No payment URL in response:", res);
          this.alertService.showAlert({
            message: 'Payment link not received from server',
            type: 'error',
            autoDismiss: true
          });
        }
      },
      error: (err) => {
        console.error("Payment initiation failed:", err);
        this.loading = false;

        const errorMessage = err.error?.message || 
                           err.message || 
                           'Failed to initiate payment';

        this.alertService.showAlert({
          message: errorMessage,
          type: 'error',
          autoDismiss: true
        });
      }
    });
  }
}