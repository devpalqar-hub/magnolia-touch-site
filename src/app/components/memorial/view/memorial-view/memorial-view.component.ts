import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MemorialService } from '../../../memorial/service/memorial.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-memorial-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './memorial-view.component.html',
  styleUrls: ['./memorial-view.component.css']
})
export class MemorialViewComponent implements OnInit {

  slug!: string;
  memorial: any = null;
  loading = true;
  errorMsg: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private memorialService: MemorialService
  ) {}

  ngOnInit(): void {
    
    this.slug = this.route.snapshot.paramMap.get('slug')!;
    
    console.log("🔍 Memorial View - Loading slug:", this.slug);
    console.log("📡 Will call API with: ?code=" + this.slug);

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
        console.log("Memorial response:", res);
        
        if (res?.data) {
          this.memorial = res.data;
          console.log("Loaded:", this.memorial.firstName, this.memorial.lastName);
        } else {
          this.errorMsg = "Memorial data not found in response";
        }
        
        this.loading = false;
      },
      error: (err) => {
        console.error("Memorial load error:", err);
        console.error("Status:", err.status);
        console.error("Message:", err.error?.message);
        
        this.errorMsg = err?.error?.message || "Unable to load memorial.";
        this.loading = false;
      }
    });
  }
}