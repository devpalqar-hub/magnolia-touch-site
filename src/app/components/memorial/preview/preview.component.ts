import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './preview.component.html',
  styleUrls: ['./preview.component.css']
})
export class PreviewComponent {
  @Input() memorialForm!: FormGroup;
  @Input() profilePreview: string | null = null;
  @Input() galleryPreviews: string[] = [];

  // helpers for template
  get fullName() {
    return this.memorialForm?.get('fullName')?.value || this.memorialForm?.get('firstName')?.value || '';
  }

  get dob() {
    const d = this.memorialForm?.get('dob')?.value;
    return d ? this.formatDate(d) : '';
  }

  get dop() {
    const d = this.memorialForm?.get('dop')?.value;
    return d ? this.formatDate(d) : '';
  }

  get placeOfRest() {
    return this.memorialForm?.get('placeOfRest')?.value || this.memorialForm?.get('location')?.value || '';
  }

  get journey() {
    return this.memorialForm?.get('journey')?.value || '';
  }

  get familyMembers(): any[] {
    return this.memorialForm?.get('familyMembers')?.value || [];
  }

  get lifeEvents(): any[] {
    return this.memorialForm?.get('lifeEvents')?.value || [];
  }

  private formatDate(d: any): string {
    // Accepts either {year,month,day} or string yyyy-mm-dd
    if (!d) return '';
    if (typeof d === 'string') return d;
    if (d.year) {
      const mm = String(d.month).padStart(2, '0');
      const dd = String(d.day).padStart(2, '0');
      return `${dd}-${mm}-${d.year}`;
    }
    return '';
  }
}
