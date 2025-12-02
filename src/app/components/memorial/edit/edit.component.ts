import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
} from '@angular/core';

import {
  FormBuilder,
  FormGroup,
  FormArray,
  Validators,
  AbstractControl,
  ReactiveFormsModule
} from '@angular/forms';

import { CommonModule } from '@angular/common';
import { NgbDatepickerModule } from '@ng-bootstrap/ng-bootstrap';

import { ActivatedRoute, Router } from '@angular/router';

import { MemorialService } from '../service/memorial.service';
import { AlertService } from '../../../shared/alert/service/alert.service';
import { ConfirmationService } from '../../../shared/confirmation-modal/service/confirmation.service';
import { HeaderComponent } from '../../../shared/header/header.component';
import { FooterComponent } from '../../../shared/footer/footer.component';

@Component({
  selector: 'app-edit-memorial',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NgbDatepickerModule,
    HeaderComponent,
    FooterComponent
  ],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.css']
})
export class EditMemorialComponent implements OnInit, OnDestroy {

  memorialForm!: FormGroup;

  slug!: string;

  // Profile photo
  profilePhotoFile: File | null = null;      // new file (only if changed)
  profilePreviewUrl: string | null = null;   // for UI
  profileImageUrl: string | null = null;     // existing image URL from backend
  hasNewProfileImage = false;                // flag to know if user changed it

  // Gallery
  galleryLocalFiles: File[] = [];     // newly selected files
  galleryServerUrls: string[] = [];   // URLs already on server
  galleryPreviewUrls: string[] = [];  // mix of server + local previews

  readonly MAX_FILE_SIZE = 10 * 1024 * 1024;
  readonly ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];

  @ViewChild('profileFile') profileFileInput!: ElementRef;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private service: MemorialService,
    private alert: AlertService,
    private confirmService: ConfirmationService,
    private router: Router
  ) {}

  // ------------------------------------------------------------
  // INIT
  // ------------------------------------------------------------
  ngOnInit(): void {
    this.slug = this.route.snapshot.paramMap.get('slug')!;
    this.initForm();
    this.loadMemorial();
  }

  // ------------------------------------------------------------
  // FORM SETUP
  // ------------------------------------------------------------
  private initForm() {
    this.memorialForm = this.fb.group({
      fullName: ['', Validators.required],
      dob: [null, Validators.required],
      dop: [null, Validators.required],
      placeOfRest: ['', Validators.required],
      journey: ['', Validators.required],
      familyMembers: this.fb.array([]),
      lifeEvents: this.fb.array([])
    });
  }

  // ------------------------------------------------------------
  // LOAD EXISTING MEMORIAL TO EDIT
  // ------------------------------------------------------------
  private loadMemorial() {
    this.service.getMemorial(this.slug).subscribe({
      next: (res: any) => {
        const d = res?.data;
        if (!d) return;

        // PROFILE IMAGE (existing from backend)
        if (d.profile_image) {
          this.profileImageUrl = d.profile_image;
          this.profilePreviewUrl = d.profile_image;
          this.profilePhotoFile = null;
          this.hasNewProfileImage = false;
        }

        // BASIC INFO
        this.memorialForm.patchValue({
          fullName: d.fullName || d.firstName || '',
          dob: this.toPickerDate(d.born_date),
          dop: this.toPickerDate(d.death_date),
          placeOfRest: d.memorial_place || '',
          journey:
            // handle various shapes: object / array / typo "discription"
            d.biography?.description ||
            d.biography?.discription ||
            (Array.isArray(d.biography) ? d.biography[0]?.discription : '') ||
            ''
        });

        // FAMILY
        this.familyMembers.clear();
        if (d.family?.length) {
          d.family.forEach((f: any) =>
            this.familyMembers.push(
              this.fb.group({
                name: [f.name || '', Validators.required],
                relation: [f.relationship || '', Validators.required]
              })
            )
          );
        } else {
          this.addFamilyMember();
        }

        // EVENTS
        this.lifeEvents.clear();
        const events = d.events || d.Events || [];
        if (events.length) {
          events.forEach((e: any) =>
            this.lifeEvents.push(
              this.fb.group({
                year: [e.year || '', Validators.required],
                event: [e.event || '', Validators.required]
              })
            )
          );
        } else {
          this.addLifeEvent();
        }

        // GALLERY
        this.galleryPreviewUrls = [];
        this.galleryServerUrls = [];
        this.galleryLocalFiles = [];

        if (d.gallery?.length) {
          d.gallery.forEach((g: any) => {
            const url =
              typeof g === 'string'
                ? g
                : g.url || g.link || g.path;

            if (url) {
              this.galleryPreviewUrls.push(url);
              this.galleryServerUrls.push(url);
            }
          });
        }
      },
      error: (err) => {
        console.error('Failed to load memorial for edit', err);
        this.alert.showAlert({
          message: 'Failed to load memorial details',
          type: 'error',
          autoDismiss: true
        });
      }
    });
  }

  // ------------------------------------------------------------
  // FAMILY ARRAY
  // ------------------------------------------------------------
  get familyMembers(): FormArray {
    return this.memorialForm.get('familyMembers') as FormArray;
  }

  addFamilyMember() {
    this.familyMembers.push(
      this.fb.group({
        name: ['', Validators.required],
        relation: ['', Validators.required]
      })
    );
  }

  removeFamilyMember(i: number) {
    this.familyMembers.removeAt(i);
  }

  // ------------------------------------------------------------
  // EVENTS ARRAY
  // ------------------------------------------------------------
  get lifeEvents(): FormArray {
    return this.memorialForm.get('lifeEvents') as FormArray;
  }

  addLifeEvent() {
    this.lifeEvents.push(
      this.fb.group({
        year: ['', Validators.required],
        event: ['', Validators.required]
      })
    );
  }

  removeLifeEvent(i: number) {
    this.lifeEvents.removeAt(i);
  }

  // ------------------------------------------------------------
  // PROFILE IMAGE
  // ------------------------------------------------------------
  triggerProfileInput() {
    this.profileFileInput.nativeElement.click();
  }

  onPhotoSelected(ev: any) {
    const file = ev.target.files[0];
    if (!file) return;

    if (!this.ACCEPTED_TYPES.includes(file.type)) {
      this.alert.showAlert({ message: 'Invalid image format', type: 'error', autoDismiss: true });
      return;
    }

    if (file.size > this.MAX_FILE_SIZE) {
      this.alert.showAlert({ message: 'Max size 10MB', type: 'error', autoDismiss: true });
      return;
    }

    this.profilePhotoFile = file;
    this.hasNewProfileImage = true;

    const reader = new FileReader();
    reader.onload = (e: any) => this.profilePreviewUrl = e.target.result;
    reader.readAsDataURL(file);
  }

  // ------------------------------------------------------------
  // GALLERY
  // ------------------------------------------------------------
  onGalleryFilesSelected(ev: any) {
    const files: File[] = [...ev.target.files];

    files.forEach(file => {
      if (!this.ACCEPTED_TYPES.includes(file.type)) return;
      if (file.size > this.MAX_FILE_SIZE) return;

      this.galleryLocalFiles.push(file);

      const r = new FileReader();
      r.onload = (e: any) => this.galleryPreviewUrls.push(e.target.result);
      r.readAsDataURL(file);
    });
  }

  removeGalleryImage(i: number) {
    const img = this.galleryPreviewUrls[i];
    if (!img) return;

    const isServerImage = img.startsWith('http');

    if (isServerImage) {
      const idx = this.galleryServerUrls.indexOf(img);
      if (idx !== -1) this.galleryServerUrls.splice(idx, 1);
    } else {
      // approximate mapping local preview → local file
      let localIndex = -1;
      let localSeen = 0;
      for (let j = 0; j < this.galleryPreviewUrls.length; j++) {
        const url = this.galleryPreviewUrls[j];
        const isLocal = !url.startsWith('http');
        if (isLocal) {
          if (j === i) {
            localIndex = localSeen;
            break;
          }
          localSeen++;
        }
      }
      if (localIndex !== -1 && localIndex < this.galleryLocalFiles.length) {
        this.galleryLocalFiles.splice(localIndex, 1);
      }
    }

    this.galleryPreviewUrls.splice(i, 1);
  }

  // ------------------------------------------------------------
  // SAVE EDITS (PATCH)
  // ------------------------------------------------------------
  private sanitizeFamilyForPayload(raw: any[]): Array<{ name: string; relationship: string }> {
    if (!Array.isArray(raw)) return [];
    return raw
      .map(f => ({
        name: (f?.name ?? '').trim(),
        relationship: (f?.relation ?? f?.relationship ?? '').trim()
      }))
      .filter(f => f.name && f.relationship);
  }

  async saveEdits() {
    if (!this.memorialForm.valid) {
      this.memorialForm.markAllAsTouched();
      return;
    }

    const ok = await this.confirmService.confirm({
      title: 'Save Changes?',
      message: 'Your updates will overwrite the existing memorial.',
      confirmText: 'Save',
      cancelText: 'Cancel'
    });

    if (!ok) return;

    const v = this.memorialForm.value;
    const fd = new FormData();

    // BASIC
    fd.append('firstName', v.fullName || '');
    const born = this.formatDate(v.dob);
    const death = this.formatDate(v.dop);
    if (born) fd.append('born_date', born);
    if (death) fd.append('death_date', death);
    if (v.placeOfRest?.trim()) {
      fd.append('memorial_place', v.placeOfRest.trim());
    }

    // BIOGRAPHY
    if (v.journey?.trim()) {
      fd.append('biography', JSON.stringify([{ discription: v.journey.trim() }]));
    }

    // FAMILY (convert relation -> relationship)
    fd.append('family', JSON.stringify(
      this.sanitizeFamilyForPayload(v.familyMembers || [])
    ));

    // EVENTS
    fd.append('events', JSON.stringify(
      (v.lifeEvents || []).map((e: any) => ({
        year: e.year,
        event: e.event
      }))
    ));

    // PROFILE IMAGE: only send if NEW file selected
    if (this.hasNewProfileImage && this.profilePhotoFile) {
      fd.append('profile_image', this.profilePhotoFile, this.profilePhotoFile.name);
    }
    // (If you later decide backend needs existing URL, you can also append profile_image_url here.)

    // GALLERY
    fd.append('existing_gallery', JSON.stringify(this.galleryServerUrls));
    this.galleryLocalFiles.forEach(f => fd.append('gallery', f, f.name));

    this.service.updateProfile(this.slug, fd).subscribe({
      next: (res: any) => {
        this.alert.showAlert({
          message: 'Memorial updated successfully',
          type: 'success',
          autoDismiss: true
        });

        // sync profile image from response if present
        if (res?.draft?.profile_image) {
          this.profileImageUrl = res.draft.profile_image;
          this.profilePreviewUrl = res.draft.profile_image;
          this.profilePhotoFile = null;
          this.hasNewProfileImage = false;
        }

        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        console.error('Update memorial failed', err);
        this.alert.showAlert({
          message: 'Memorial update failed',
          type: 'error',
          autoDismiss: true
        });
      }
    });
  }

  // ------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------
  private toPickerDate(d: string) {
    if (!d) return null;
    const [y, m, day] = d.split('-').map(Number);
    return { year: y, month: m, day };
  }

  private formatDate(d: any): string {
    if (!d) return '';
    return `${d.year}-${('0' + d.month).slice(-2)}-${('0' + d.day).slice(-2)}`;
  }

  asFormGroup(c: AbstractControl) {
    return c as FormGroup;
  }

  ngOnDestroy() {}
}
