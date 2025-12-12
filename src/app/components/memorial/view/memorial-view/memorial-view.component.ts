import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MemorialService } from '../../../memorial/service/memorial.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertService } from '../../../../shared/alert/service/alert.service'; 
import { ConfirmationService } from '../../../../shared/confirmation-modal/service/confirmation.service';

@Component({
  selector: 'app-memorial-view',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './memorial-view.component.html',
  styleUrls: ['./memorial-view.component.css']
})
export class MemorialViewComponent implements OnInit {

  slug!: string;
  memorial: any = null;
  loading = true;
  errorMsg: string | null = null;

  // Guestbook input fields
  guestName: string = '';
  guestMessage: string = '';
  guestEmail: string = '';
  guestPhone: string = '';
  addingGuestbook: boolean = false;
  showGuestForm: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private memorialService: MemorialService,
    private alertService: AlertService,
    private confirmationService: ConfirmationService 
  ) {}

  // isOwner = false;

  ngOnInit(): void {
    this.slug = this.route.snapshot.paramMap.get('slug')!;
    if (!this.slug) {
      this.errorMsg = "No memorial reference provided";
      this.loading = false;
      return;
    }
    this.loadMemorial();
  }

  loadMemorial() {
    this.memorialService.getMemorial(this.slug).subscribe({
      next: (res: any) => {
        if (res?.data) {
          this.memorial = res.data;

          // Biography fix
          if (this.memorial.biography) {
            if (Array.isArray(this.memorial.biography) && this.memorial.biography.length > 0) {
              this.memorial.biography = this.memorial.biography[0];
            }
          }

          this.loadApprovedGuestbooks();

          // Ensure guestBook exists
        const items = res?.data?.guestBookItems;
        this.memorial.guestBook = (items || []).filter((gb: any) => gb.is_approved === true);

        } else {
          this.errorMsg = "Memorial data not found";
        }

        this.loading = false;
      },
      error: (err) => {
        this.errorMsg = err?.error?.message || "Unable to load memorial.";
        this.loading = false;
      }
    });
  }

  // ⭐ Add Guestbook Entry

  toggleGuestForm() {
  this.showGuestForm = !this.showGuestForm;
}


loadApprovedGuestbooks() {

  if (!this.memorial) return;

  this.memorialService.approveGuestBook(this.slug, 1, 100)
    .subscribe({
      next: (res: any) => {

        const items = res?.data?.guestBookItems || [];

        // Store only approved guestbook entries
        this.memorial.guestBook = items.filter(
          (gb: any) => gb.is_approved === true
        );

      },
      error: (err) => console.error(err)
    });
}



addGuestBookEntry() {
  if (!this.guestName.trim() || !this.guestMessage.trim()) {
    alert("Please enter name and message.");
    return;
  }

  // if (this.guestEmail && !this.guestEmail.includes("@")) {
  //   alert("Enter a valid email.");
  //   return;
  // }

  // if (this.guestPhone && this.guestPhone.length < 7) {
  //   alert("Enter a valid phone number.");
  //   return;
  // }


  

  const payload = {
    first_name: this.guestName,
    last_name: "",
    email: this.guestEmail,
    phone: this.guestPhone,
    message: this.guestMessage
  };

  this.addingGuestbook = true;

  this.memorialService.addGuestBook(payload, this.slug).subscribe({
    next: (res: any) => {

      const entry = res.data;
      // Add to UI list
      this.memorial.guestBook.push({
        guestbook_id: entry.guestbookitems_id,
        first_name: entry.first_name,
        email: entry.email,
        phone: entry.phone,
        message: entry.message,
        date: entry.date,
        is_approved: entry.is_approved,
      });

      // reset
      this.guestName = '';
      this.guestEmail = '',
      this.guestPhone = '',
      this.guestMessage = '';
      this.showGuestForm = false;
      this.addingGuestbook = false;
    },
    error: (err) => {
      console.error("Guestbook API Error:", err);
      alert("Failed to post message.");
      this.addingGuestbook = false;
    }
  });
}

async deleteGuestbookEntry(id: number) {
  const confirmed = await this.confirmationService.confirm({
    title: 'Delete Guestbook Entry',
    message: 'Are you sure you want to delete this guestbook entry?',
    confirmText: 'Delete',
    cancelText: 'Cancel'
  });

  if (!confirmed) return;

  this.memorialService.deleteGuestBook(this.slug, id).subscribe({
    next: () => {
      // Remove from UI
      this.memorial.guestBook = this.memorial.guestBook.filter(
        (gb: any) => gb.guestbookitems_id !== id
      );

      this.alertService.showAlert({
            message: 'Guest book entry deleted successfully',
            type: 'success',
            autoDismiss: true,
            duration: 3000
          });
    },
    error: (err) => {
      console.error("Delete failed:", err);
      this.alertService.showAlert({
            message: 'Guest book entry delete failed',
            type: 'error',
            autoDismiss: true,
            duration: 3000
          });
    }
  });
}



}
