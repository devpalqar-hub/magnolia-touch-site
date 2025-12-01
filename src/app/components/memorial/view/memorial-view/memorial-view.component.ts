import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MemorialService } from '../../../memorial/service/memorial.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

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
  addingGuestbook: boolean = false;
  showGuestForm: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private memorialService: MemorialService
  ) {}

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

          // Ensure guestBook exists
          if (!this.memorial.guestBook) {
            this.memorial.guestBook = [];
          }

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


addGuestBookEntry() {
  if (!this.guestName.trim() || !this.guestMessage.trim()) {
    alert("Please enter name and message.");
    return;
  }

  this.addingGuestbook = true;

  const payload = {
    first_name: this.guestName,
    last_name: "",
    email: "",
    phone: "",
    message: this.guestMessage
  };

  this.memorialService.addGuestBook(payload, this.slug).subscribe({
    next: (res: any) => {

      // Add to UI list
      this.memorial.guestBook.push({
        name: `${payload.first_name} ${payload.last_name}`.trim(),
        message: payload.message
      });

      // reset
      this.guestName = '';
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


}
