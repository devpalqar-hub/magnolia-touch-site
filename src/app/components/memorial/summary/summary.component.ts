import { CommonModule } from '@angular/common';
import { Component, OnInit, TemplateRef } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MemorialService } from '../service/memorial.service';
import { AlertService } from '../../../shared/alert/service/alert.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../../core/interceptor/auth.service';

@Component({
  selector: 'app-summary-mem',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './summary.component.html',
  styleUrl: './summary.component.css'
})
export class SummaryComponent implements OnInit {

  payload: any;
  serviceMethod: string = 'online';
  cemetery = { no: '', name: '', cityState: '' };
  profilePhotoUrl: string = '';
  addresses: any[] = [];
  addressForm: FormGroup;
  selectedAddress: any = null;
  loading = false;
  slug: string | null = null;

  constructor(
    private router: Router,
    private service: MemorialService,
    private alertService: AlertService,
    private modalService: NgbModal,
    private fb: FormBuilder,
    private authService: AuthService
  ) {
    const nav = this.router.getCurrentNavigation();
    this.payload = nav?.extras.state;

    this.addressForm = this.fb.group({
      Name: ['', Validators.required],
      street: ['', Validators.required],
      town_or_city: ['', Validators.required],
      country: ['', Validators.required],
      postcode: ['', Validators.required],
      phone: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]]
    });
  }

  ngOnInit(): void {

    this.slug = this.extractSlug();
    
    console.log("=== SUMMARY COMPONENT DEBUG ===");
    console.log("Full payload:", this.payload);
    console.log("Extracted slug:", this.slug);
    console.log("================================");

    if (!this.slug) {
      console.error("CRITICAL: No slug found in summary component");
      this.alertService.showAlert({
        message: 'Error: Missing memorial reference. Please try again.',
        type: 'error',
        autoDismiss: true
      });
    
      return;
    }

    if (!this.payload) {
      console.error(" No payload received");
      return;
    }

    const { form, profilePhoto, galleryPhotos, profilePhotoUrl } = this.payload;

  
    if (profilePhoto instanceof File) {
      this.profilePhotoUrl = URL.createObjectURL(profilePhoto);
    } else if (profilePhotoUrl) {
      this.profilePhotoUrl = profilePhotoUrl;
    } else {
      this.profilePhotoUrl = "/assets/placeholder-profile.png";
    }

    this.loadAddress();
  }
  private extractSlug(): string | null {
    
    if (this.payload?.slug) {
      console.log("✅ Slug found in payload.slug:", this.payload.slug);
      return this.payload.slug;
    }

    
    const storedSlug = localStorage.getItem('last_memorial_slug');
    if (storedSlug) {
      console.log("⚠️ Slug found in localStorage (fallback):", storedSlug);
      return storedSlug;
    }

    
    const urlSegments = this.router.url.split('/');
    const slugFromUrl = urlSegments[urlSegments.length - 1];
    if (slugFromUrl && slugFromUrl !== 'memorial-summary') {
      console.log("⚠️ Slug found in URL (fallback):", slugFromUrl);
      return slugFromUrl;
    }

    console.error("No slug found in any source");
    return null;
  }

  ngOnDestroy(): void {
    if (this.profilePhotoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.profilePhotoUrl);
    }
  }

  loadAddress() {
    this.service.getAddress().subscribe({
      next: (res: any) => {
        this.addresses = res;
        if (this.addresses.length > 0) {
          this.selectedAddress = this.addresses[0];
        }
        console.log("Addresses loaded:", this.addresses.length);
      },
      error: (err) => {
        console.error("Error loading addresses:", err);
        this.alertService.showAlert({
          message: 'Failed to load addresses',
          type: 'error',
          autoDismiss: true
        });
      }
    });
  }

  openAddressModal(modalTemplate: TemplateRef<any>) {
    const buttonElement = document.activeElement as HTMLElement;
    buttonElement.blur();

    this.modalService.open(modalTemplate, { centered: true, backdrop: 'static' });
  }

  saveAddress() {
    if (!this.addressForm.valid) {
      this.alertService.showAlert({
        message: 'Please fill all required fields',
        type: 'error',
        autoDismiss: true
      });
      return;
    }

    this.service.addAddress(this.addressForm.value).subscribe({
      next: () => {
        this.alertService.showAlert({
          message: 'Address saved successfully',
          type: 'success',
          autoDismiss: true
        });
        this.loadAddress();
        this.modalService.dismissAll();
        this.addressForm.reset();
      },
      error: (err) => {
        this.alertService.showAlert({
          message: err.error?.message || 'Failed to save address',
          type: 'error',
          autoDismiss: true
        });
      }
    });
  }

  goToPayment() {
    
    if (!this.selectedAddress) {
      this.alertService.showAlert({
        message: 'Please select a delivery address',
        type: 'error',
        autoDismiss: true
      });
      return;
    }


    if (!this.slug) {
      console.error(" No slug found — cannot continue to payment");
      this.alertService.showAlert({
        message: 'Error: Missing memorial reference',
        type: 'error',
        autoDismiss: true
      });
      return;
    }

    console.log("➡️ Navigating to payment with:", {
      slug: this.slug,
      addressId: this.selectedAddress.deli_address_id
    });

  
    this.router.navigate(['/payment'], {
      state: {
        ...this.payload,
        slug: this.slug,  
        selectedAddress: this.selectedAddress
      }
    });
  }

 
proceedToPayment() {
  // Validate address
  if (!this.selectedAddress?.deli_address_id) {
    this.alertService.showAlert({
      message: 'Please select a delivery address',
      type: 'error',
      autoDismiss: true
    });
    return;
  }

  // Validate slug
  if (!this.slug) {
    console.error("❌ Missing slug for payment");
    this.alertService.showAlert({
      message: 'Error: Missing memorial reference',
      type: 'error',
      autoDismiss: true
    });
    return;
  }

  // Construct success and cancel URLs
  const baseUrl = window.location.origin;
  const successUrl = `${baseUrl}/memorial-success?slug=${this.slug}`;
  const cancelUrl = `${baseUrl}/memorial-summary`;

  const body = {
    slug: this.slug,
    shippingaddressId: this.selectedAddress.deli_address_id,
    successUrl: successUrl,  
    cancelUrl: cancelUrl     
  };

  console.log("Sending to submitDraft:", body);

  this.loading = true;

  this.service.submitDraft(body).subscribe({
    next: (res: any) => {
      console.log("Payment response:", res);
      
      if (res?.payment_url) {
        window.location.href = res.payment_url;
      } else if (res?.booking?.checkout_url) {
        window.location.href = res.booking.checkout_url;
      } else {
        console.error(" No payment URL in response:", res);
        this.alertService.showAlert({
          message: 'Payment link not received from server',
          type: 'error',
          autoDismiss: true
        });
      }
      
      this.loading = false;
    },
    error: (err) => {
      console.error("Payment submission failed:", err);
      this.loading = false;
      
      this.alertService.showAlert({
        message: err.error?.message || 'Failed to initiate payment',
        type: 'error',
        autoDismiss: true
      });
    }
  });
}
}