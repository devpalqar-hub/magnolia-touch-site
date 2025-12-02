import { Component, OnDestroy, OnInit, AfterViewInit, ViewChild, ElementRef, } from '@angular/core';
import { FormBuilder,AbstractControl, FormGroup, FormArray, Validators, ReactiveFormsModule, } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NgbDatepickerModule, NgbModal, } from '@ng-bootstrap/ng-bootstrap';
import { HeaderComponent } from '../../../shared/header/header.component';
import { FooterComponent } from '../../../shared/footer/footer.component';
import { StepProgressComponent } from '../../../shared/step-progress/step-progress.component';
import { AuthService } from '../../../core/interceptor/auth.service';
import { MemorialService } from '../service/memorial.service';
import { AlertService } from '../../../shared/alert/service/alert.service';
import { ConfirmationService } from '../../../shared/confirmation-modal/service/confirmation.service';
import { Router } from '@angular/router';
import { LoginComponent } from '../../login/login.component';
import { ActivatedRoute } from '@angular/router';
import { Subject, debounceTime, takeUntil } from 'rxjs';
import { PreviewComponent } from '../preview/preview.component';

@Component({
selector: 'app-create',
standalone: true,
imports: [
  CommonModule,
  ReactiveFormsModule,
  NgbDatepickerModule,
  HeaderComponent,
  StepProgressComponent,
  FooterComponent,
  PreviewComponent,
],
templateUrl: './create.component.html',
styleUrls: ['./create.component.css'],
})
export class CreateComponent implements OnInit, AfterViewInit, OnDestroy {
step = 1;
stepNumber = 1;
memorialForm: FormGroup;
profilePhotoFile: File | null = null;
profileImageUrl: string | null = null;
profilePreviewUrl: string | null = null;
draftSlug: string | null = null;
private currentSlug: string | null = null;
private autoSave$ = new Subject<void>();
private destroy$ = new Subject<void>();
private isLoadingDraft = false;
private isInitialDraftLoaded = false;
private hasNewProfileImage = false;

minDob = { year: 1900, month: 1, day: 1};
maxDob = this.getToday();
minDop = { year: 1900, month:1, day:1 };
maxDop = this.getToday(); 

// Step 4 gallery state
galleryLocalFiles: File[] = [];
galleryServerUrls: string[] = [];
galleryPreviewUrls: string[] = [];
readonly MAX_FILE_SIZE = 10 * 1024 * 1024;
readonly ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];
readonly PLACEHOLDER_IMAGE = '/mnt/data/f94ae12b-601d-4fe5-a30e-1a9fedebc5b7.png';


@ViewChild('profileFile') profileFileInput!: ElementRef;

constructor(
  private fb: FormBuilder,
  private authService: AuthService,
  private service: MemorialService,
  private alertService: AlertService,
  private modalService: NgbModal,
  private router: Router,
  private confirmationService: ConfirmationService,
  private route: ActivatedRoute,
) {
  this.memorialForm = this.fb.group({
    fullName: ['', Validators.required],
    dob: [null, Validators.required],
    dop: [null, Validators.required],
    placeOfRest: ['', Validators.required],
    profilePhoto: [null],
    journey: ['', Validators.required],
    familyMembers: this.fb.array([]),
    lifeEvents: this.fb.array([]),
  });

  // Auto Save on change
  this.autoSave$
    .pipe(debounceTime(1500), takeUntil(this.destroy$))
    .subscribe(() => {
      if (!this.isLoadingDraft) {
        this.saveDraft();
      }
    });
}

getToday() {
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate()
  };
}


onDobSelect(date: any) {
  this.minDop = date; // DOP cannot be before DOB
  const dopControl = this.memorialForm.get('dop');
  
  if (dopControl?.value) {
    const dop = dopControl.value;
    if (
      dop.year < date.year ||
      (dop.year === date.year && dop.month < date.month) ||
      (dop.year === date.year && dop.month === date.month && dop.day < date.day)
    ) {
      dopControl.setValue(null);
    }
  }
}


get familyMembers(): FormArray {
  return this.memorialForm.get('familyMembers') as FormArray;
}

createFamilyMember(): FormGroup {
  return this.fb.group({
    name: ['', Validators.required],
    relation: ['', Validators.required]
  });
}

addFamilyMember() {
  this.familyMembers.push(this.createFamilyMember());
}

addFamilyMemberWithData(data: any) {
  this.familyMembers.push(
    this.fb.group({
      name: [data.name ?? '', Validators.required],
      relation: [data.relationship ?? '', Validators.required]
    })
  );
}

async removeFamilyMember(index: number) {
  const confirmed = await this.confirmationService.confirm({
    title: 'Remove Member',
    message: 'Are you sure you want to remove this family member?',
    confirmText: 'Yes',
    cancelText: 'No'
  });

  if (confirmed) {
    this.familyMembers.removeAt(index);
    if (this.familyMembers.length === 0) {
      this.addFamilyMember();
    }
  }
}

get lifeEvents(): FormArray {
  return this.memorialForm.get('lifeEvents') as FormArray;
}

createLifeEvent(): FormGroup {
  return this.fb.group({
    year: ['', Validators.required],
    event: ['', Validators.required],
  });
}

addLifeEvent() {
  this.lifeEvents.push(this.createLifeEvent());
}

removeLifeEvent(index: number) {
  this.lifeEvents.removeAt(index);
  if (this.lifeEvents.length === 0) {
    this.addLifeEvent();
  }
}

ngOnInit() {
  this.validateStoredSlug();

  this.route.paramMap.subscribe(params => {
    const slug = params.get('slug');

    if (!slug) {
      const stored = this.getValidStoredSlug();
      if (stored) {
        this.router.navigate(['/memorial-create', stored], { replaceUrl: true });
        return;
      }
    }

    // *** FIX: Don't reload if it's the same slug we already have ***
    if (slug && slug !== this.currentSlug) {
      this.currentSlug = slug;
      this.loadDraft(slug);
    } else if (slug) {
      // Just update currentSlug without reloading
      this.currentSlug = slug;
    }
  });
}

ngAfterViewInit() {
  setTimeout(() => {
    this.memorialForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.isLoadingDraft) return;
        this.autoSave$.next();
      });
  }, 100);
}

private validateStoredSlug(): void {
  const storedSlug = localStorage.getItem('last_memorial_slug');
  const storedUserEmail = localStorage.getItem('memorial_user');
  const currentUserEmail = this.authService?.getUser()?.email ?? null;
  const routeSlug = this.route.snapshot.paramMap.get('slug');

  if (currentUserEmail && storedSlug && routeSlug && storedUserEmail !== currentUserEmail) {
    console.log('Different user detected — clearing stored slug');
    localStorage.removeItem('last_memorial_slug');
    localStorage.removeItem('memorial_user');
  }
}

private getValidStoredSlug(): string | null {
  const storedSlug = localStorage.getItem('last_memorial_slug');
  const storedUserEmail = localStorage.getItem('memorial_user');
  const currentUserEmail = this.authService?.getUser()?.email ?? null;

  if (storedSlug && storedUserEmail === currentUserEmail) {
    return storedSlug;
  }

  return null;
}

private calculateCurrentStep(draft: any): number {
  
  const hasBasicInfo = draft.fullName && draft.born_date && draft.death_date && draft.memorial_place;
  if (!hasBasicInfo) return 1;

  const hasJourney = draft.biography?.description || (draft.biography && draft.biography[0]?.discription);
  if (!hasJourney) return 2;

  const hasFamily = draft.family && draft.family.length > 0;
  if (!hasFamily) return 3;

  const hasEvents = draft.events && draft.events.length > 0;
  if (!hasEvents) return 4;

  return 5;
}

private isInitialLoad = true;

private async loadDraft(slug: string): Promise<void> {
  this.isLoadingDraft = true;
  this.isInitialLoad = true;

  this.service.getDraft(slug).subscribe({
    next: async (response: any) => {
      if (response?.draft) {
        const draft = response.draft;

        if (draft.slug) {
          this.currentSlug = draft.slug;
        }

        // Validate draft ownership
        const currentUserEmail = this.authService?.getUser()?.email ?? null;
        if (draft.owner_id && currentUserEmail && draft.owner_id !== currentUserEmail) {
          this.clearStorageAndRedirect();
          return;
        }

        if (draft.owner_id) {
          localStorage.setItem("memorial_user", draft.owner_id);
        }

        /* ------------------------------------------
         FIXED: PROFILE IMAGE - NO MORE FETCH/CONVERSION
         -------------------------------------------*/
        // Simply store the URL - don't try to convert to File
        if (draft.profile_image) {
          this.profileImageUrl = draft.profile_image;
          this.profilePreviewUrl = draft.profile_image;
          this.hasNewProfileImage = false; // Existing image from server
          this.profilePhotoFile = null; // Clear local file
        } else {
          this.profileImageUrl = null;
          this.profilePreviewUrl = null;
          this.profilePhotoFile = null;
          this.hasNewProfileImage = false;
        }

        // ... rest of your loadDraft code (gallery, form patching, etc.)
        setTimeout(() => {
          this.isInitialLoad = false;
        }, 200);

        this.loadGalleryFromDraft(draft);

        this.memorialForm.patchValue(
          {
            fullName: draft.fullName || draft.firstName || "",
            dob: this.parseAPIDate(draft.born_date),
            dop: this.parseAPIDate(draft.death_date),
            placeOfRest: draft.memorial_place ?? "",
            journey:
              draft.biography?.description ||
              (draft.biography && draft.biography[0]?.discription) ||
              "",
          },
          { emitEvent: false }
        );

        // family members
        this.familyMembers.clear();
        if (draft.family?.length) {
          draft.family.forEach((f: any) => this.addFamilyMemberWithData(f));
        } else {
          this.addFamilyMember();
        }

        // life events
        this.lifeEvents.clear();
        if (draft.events?.length) {
          draft.events.forEach((ev: any) => {
            this.lifeEvents.push(
              this.fb.group({
                year: ev.year || "",
                event: ev.event || "",
              })
            );
          });
        } else {
          this.addLifeEvent();
        }

        this.step = this.calculateCurrentStep(draft);
        this.stepNumber = this.step;
      }

      setTimeout(() => {
        this.isLoadingDraft = false;
      }, 150);
    },

    error: (error) => {
      this.isLoadingDraft = false;
      if (error?.status === 403 || error?.status === 404) {
        this.clearStorageAndRedirect();
      }
    }
  });
}



private clearStorageAndRedirect(): void {
  localStorage.removeItem('last_memorial_slug');
  localStorage.removeItem('memorial_user');
  this.currentSlug = null;
  this.router.navigate(['/memorial-create'], { replaceUrl: true });
}

nextStep() {
  let valid = false;

  switch (this.step) {
    case 1:
      valid =
        !!this.memorialForm.get('fullName')?.valid &&
        !!this.memorialForm.get('dob')?.valid &&
        !!this.memorialForm.get('dop')?.valid &&
        !!this.memorialForm.get('placeOfRest')?.valid;
      break;

    case 2:
      valid = !!this.memorialForm.get('journey')?.valid;
      break;

    case 3:
      valid =
        this.familyMembers.length > 0 &&
        (this.familyMembers.controls as FormGroup[]).every(
          (m: FormGroup) => m.valid
        );
      break;

    case 4:
      valid = true;
      break;

    case 5:
      valid =
        this.lifeEvents.length > 0 &&
        (this.lifeEvents.controls as FormGroup[]).every(
          (e: FormGroup) => e.valid
        );
      break;

    default:
      valid = true;
  }

  if (!valid) {
    switch (this.step) {
      case 1:
        ['fullName', 'dob', 'dop', 'placeOfRest'].forEach((c) =>
          this.memorialForm.get(c)?.markAsTouched()
        );
        break;

      case 2:
        this.memorialForm.get('journey')?.markAsTouched();
        break;

      case 3:
        (this.familyMembers.controls as FormGroup[]).forEach(
          (m: FormGroup) => m.markAllAsTouched()
        );
        break;

      case 5:
        (this.lifeEvents.controls as FormGroup[]).forEach(
          (e: FormGroup) => e.markAllAsTouched()
        );
        break;
    }
    return;
  }

  if (this.step === 2 && this.familyMembers.length === 0) {
    this.addFamilyMember();
  }

  if (this.step < 6) {
    this.step++;
    this.stepNumber = this.step;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (this.step === 6) {
    this.step = 7;
    this.stepNumber = 7;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

prevStep() {
  if (this.step > 1) {
    this.step--;
    this.stepNumber = this.step;
  }
}

markAllTouched() {
  Object.values(this.memorialForm.controls).forEach((c) =>
    c.markAsTouched()
  );
}

hasError(control: string, error: string) {
  const c = this.memorialForm.get(control);
  return c?.touched && c?.hasError(error);
}

triggerProfileInput() {
  this.profileFileInput.nativeElement.click();
}

onPhotoSelected(event: any) {
  const file = event.target.files[0];
  if (!file) return;

  const error = this.validateFile(file);
  if (error) {
    this.alertService.showAlert({
      message: error,
      type: 'error',
      autoDismiss: true
    });
    return;
  }

  this.profilePhotoFile = file;
  this.hasNewProfileImage = true; // Mark as NEW image

  const reader = new FileReader();
  reader.onload = (e: any) => {
    this.profilePreviewUrl = e.target.result;

    // Trigger autosave
    setTimeout(() => {
      this.autoSave$.next();
    }, 300);
  };

  reader.onerror = () => {
    this.alertService.showAlert({
      message: 'Failed to read image file',
      type: 'error',
      autoDismiss: true
    });
    this.profilePhotoFile = null;
    this.hasNewProfileImage = false;
  };
  reader.readAsDataURL(file);
}

onGalleryFilesSelected(event: any) {
  const files: FileList = event.target.files;
  if (!files?.length) return;
  this.processSelectedFiles(Array.from(files));

  event.target.value = '';
}

onGalleryDrop(event: DragEvent) {
  event.preventDefault();
  event.stopPropagation();

  const files = Array.from(event.dataTransfer?.files || []);
  if (!files.length) return;
  this.processSelectedFiles(files);
}

onDragOver(event: DragEvent) {
  event.preventDefault();
  event.stopPropagation();
}

readonly MAX_GALLERY_IMAGES = 20; 

private processSelectedFiles(files: File[]) {
  const totalAfterAdd = this.galleryPreviewUrls.length + files.length;
  
  if (totalAfterAdd > this.MAX_GALLERY_IMAGES) {
    this.alertService.showAlert({
      message: `Maximum ${this.MAX_GALLERY_IMAGES} images allowed in gallery`,
      type: 'error',
      autoDismiss: true
    });
    return;
  }

  for (let file of files) {
    const error = this.validateFile(file);
    if (error) {
      this.alertService.showAlert({
        message: error,
        type: 'error',
        autoDismiss: true
      });
      continue;
    }

    // Avoid duplicates
    if (this.galleryLocalFiles.some(f => f.name === file.name && f.size === file.size)) {
      continue;
    }

    this.galleryLocalFiles.push(file);

    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.galleryPreviewUrls.push(e.target.result);

        this.autoSave$.next();
      
    };
    reader.onerror = () => {
  
      const idx = this.galleryLocalFiles.indexOf(file);
      if (idx > -1) this.galleryLocalFiles.splice(idx, 1);
    };
    reader.readAsDataURL(file);
  }
}

private validateFile(file: File): string | null {
  if (!this.ACCEPTED_TYPES.includes(file.type)) {
    return 'Invalid file type. Only PNG or JPG allowed.';
  }
  if (file.size > this.MAX_FILE_SIZE) {
    return 'File too large. Maximum 10MB per image.';
  }
  return null;
}

removeGalleryImage(index: number) {
  const img = this.galleryPreviewUrls[index];
  if (!img) return;

  const isServerUrl = img.startsWith('http://') || img.startsWith('https://');

  if (isServerUrl) {
  
    const serverIndex = this.galleryServerUrls.indexOf(img);
    if (serverIndex > -1) {
      this.galleryServerUrls.splice(serverIndex, 1);
    }
  } else {

    let localFileIndex = -1;
    let localCount = 0;
    
    for (let i = 0; i <= index; i++) {
      const preview = this.galleryPreviewUrls[i];
      if (preview && !preview.startsWith('http://') && !preview.startsWith('https://')) {
        if (i === index) {
          localFileIndex = localCount;
          break;
        }
        localCount++;
      }
    }

    if (localFileIndex >= 0 && localFileIndex < this.galleryLocalFiles.length) {
      this.galleryLocalFiles.splice(localFileIndex, 1);
    }
  }

  this.galleryPreviewUrls.splice(index, 1);

  if (this.isInitialDraftLoaded) {
    this.autoSave$.next();
  }
}

private loadGalleryFromDraft(draft: any) {
  console.log(' Loading gallery from draft...');

  this.galleryLocalFiles = [];
  this.galleryServerUrls = [];
  this.galleryPreviewUrls = [];

  if(!draft.gallery || !Array.isArray(draft.gallery)) {
    return;
  }

  console.log('  - Draft has', draft.gallery.length, 'gallery items');

  draft.gallery.forEach((item: any) => {
    const url = 
      item?.url || item?.link || item?.path ||
      (typeof item === 'string' ? item : null);

    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      this.galleryServerUrls.push(url);
      this.galleryPreviewUrls.push(url);
    }
  });

  console.log(' Gallery loaded:', {
    existingGalleryUrls: this.galleryServerUrls.length,
    galleryPreviews: this.galleryPreviewUrls.length
  });
}

private sanitizeFamilyForPayload(
  familyArray: any[]
): Array<{ name: string; relationship: string }> {
  if (!Array.isArray(familyArray)) return [];

  return familyArray
    .map(f => ({
      name: (f?.name ?? "").trim(),
      relationship: (f?.relation ?? f?.relationship ?? "").trim(),
    }))
    .filter(f => f.name.length > 0 && f.relationship.length > 0);
}

private saveDraft() {
  try {
    const v = this.memorialForm.value;

    const hasBasicInfo = v.fullName && v.dob && v.dop && v.placeOfRest;
    const hasMediaChanges = this.hasNewProfileImage || 
                           this.galleryLocalFiles.length > 0 ||
                           this.galleryServerUrls.length > 0;
    const hasContent = v.journey || 
                      (v.familyMembers && v.familyMembers.length > 0) ||
                      (v.lifeEvents && v.lifeEvents.length > 0);

    if (!hasBasicInfo && !hasMediaChanges && !hasContent) {
      console.log('⏭️ Skipping autosave - no content');
      return;
    }

    const fd = new FormData();

    // Basic info
    fd.append("firstName", v.fullName || "");

    const bornDate = this.formatDate(v.dob);
    const deathDate = this.formatDate(v.dop);

    if (bornDate) fd.append("born_date", bornDate);
    if (deathDate) fd.append("death_date", deathDate);

    if (v.placeOfRest?.trim()) {
      fd.append("memorial_place", v.placeOfRest.trim());
    }

    // Biography
    if (v.journey?.trim()) {
      fd.append("biography", JSON.stringify([
        { discription: v.journey.trim() }
      ]));
    }

    const sanitizedFamily = this.sanitizeFamilyForPayload(v.familyMembers || []);
    fd.append("family", JSON.stringify(sanitizedFamily));
    
    const events = (v.lifeEvents || []).map((e: any) => ({ year: e.year, event: e.event }));
    fd.append("events", JSON.stringify(events));

    // *** CRITICAL FIX: Only send profile_image if user uploaded a NEW one ***
    if (this.hasNewProfileImage && this.profilePhotoFile instanceof File) {
      fd.append("profile_image", this.profilePhotoFile, this.profilePhotoFile.name);
      console.log("📤 Sending NEW profile image");
    } else if (this.profileImageUrl) {
      console.log("✅ Using existing server image:", this.profileImageUrl);
      // Send the existing image URL so backend knows to keep it
      fd.append("profile_image_url", this.profileImageUrl);
    }

    // Gallery handling
    fd.append("existing_gallery", JSON.stringify(this.galleryServerUrls));
    this.galleryLocalFiles.forEach((file) => {
      fd.append("gallery", file, file.name);
    });

    if (this.currentSlug) fd.append("slug", this.currentSlug);

    console.log("🚀 Sending autosave request", {
      hasNewProfileImage: this.hasNewProfileImage,
      hasExistingProfileImage: !!this.profileImageUrl,
      profilePhotoFile: !!this.profilePhotoFile,
      profileImageUrl: this.profileImageUrl,
      profilePreviewUrl: this.profilePreviewUrl,
      newGalleryFiles: this.galleryLocalFiles.length,
      existingGalleryUrls: this.galleryServerUrls.length
    });

    this.service.saveDraft(fd).subscribe({
      next: (res) => this.handleDraftSuccess(res),
      error: (err) => this.handleDraftError(err),
    });
  } catch (e) {
    console.error("Draft save exception", e);
  }
}

// ===== MODIFIED: handleDraftSuccess - Reset flag after save =====
private handleDraftSuccess(response: any) {
  console.log('✅ Draft save response received', {
    isInitialLoad: this.isInitialLoad,
    hasProfileInResponse: !!response?.draft?.profile_image,
    responseProfileImage: response?.draft?.profile_image
  });

  console.log('📊 State before handleDraftSuccess:', {
    profileImageUrl: this.profileImageUrl,
    profilePreviewUrl: this.profilePreviewUrl,
    hasNewProfileImage: this.hasNewProfileImage
  });

  if (!response?.draft) {
    console.warn('⚠️ No draft object in response');
    return;
  }

  const draft = response.draft;

  // Handle slug
  if (draft.slug) {
    const newSlug = draft.slug;
    this.currentSlug = newSlug;
    localStorage.setItem("last_memorial_slug", newSlug);
    if (draft.owner_id) localStorage.setItem("memorial_user", draft.owner_id);
    
    const urlSlug = this.route.snapshot.paramMap.get("slug");
    if (!urlSlug) {
      console.log("🔗 Initial slug assignment — navigating:", newSlug);
      this.router.navigate(["/memorial-create", newSlug], { replaceUrl: true });
    }
  }

  // Update profile image URL from server response
  if (draft.profile_image) {
    console.log("📸 Server confirmed profile image:", draft.profile_image);
    this.profileImageUrl = draft.profile_image;
    this.profilePreviewUrl = draft.profile_image;
    
    // After successful upload, mark as no longer "new"
    if (this.hasNewProfileImage) {
      this.hasNewProfileImage = false;
      this.profilePhotoFile = null; // Clear file after successful upload
    }
  } else if (this.hasNewProfileImage) {
    // If we sent a new image but didn't get it back, still mark it as uploaded
    this.hasNewProfileImage = false;
    this.profilePhotoFile = null;
  }
  // IMPORTANT: If no profile_image in response, DON'T clear the existing profileImageUrl
  // It means the backend kept it unchanged

  console.log('📊 State after profile image handling:', {
    profileImageUrl: this.profileImageUrl,
    profilePreviewUrl: this.profilePreviewUrl,
    hasNewProfileImage: this.hasNewProfileImage
  });

  // Gallery sync (unchanged)
  if (draft.gallery && !this.isInitialLoad) {
    const hadLocalFiles = this.galleryLocalFiles.length > 0;
    
    this.galleryLocalFiles = [];
    this.galleryServerUrls = [];
    this.galleryPreviewUrls = [];

    draft.gallery.forEach((item: any) => {
      const url =
        item?.url ||
        item?.link ||
        item?.path ||
        (typeof item === "string" ? item : null);

      if (url && (url.startsWith("http://") || url.startsWith("https://"))) {
        this.galleryServerUrls.push(url);
        this.galleryPreviewUrls.push(url);
      }
    });

    console.log(`🖼️ Gallery synced: ${this.galleryServerUrls.length} images`, 
                hadLocalFiles ? '(uploaded new files)' : '');
  }

  console.log('📊 FINAL State after handleDraftSuccess:', {
    profileImageUrl: this.profileImageUrl,
    profilePreviewUrl: this.profilePreviewUrl,
    hasNewProfileImage: this.hasNewProfileImage,
    isInitialLoad: this.isInitialLoad
  });

  this.isInitialLoad = false;
}

// ===== MODIFIED: submitForm - Same logic =====
async submitForm() {
  if (!this.memorialForm.valid) {
    this.markAllTouched();
    return;
  }

  if (!this.authService.isLoggedIn()) {
    const modalRef = this.modalService.open(LoginComponent, {
      size: "md",
      backdrop: "static",
    });
    modalRef.componentInstance.isModal = true;

    modalRef.result
      .then((res) => {
        if (res === "success") {
          this.submitForm();
        }
      })
      .catch(() => {});
    return;
  }

  const v = this.memorialForm.value;
  const formData = new FormData();
  const sanitizedFamily = this.sanitizeFamilyForPayload(v.familyMembers || []);

  formData.append("firstName", v.fullName || "");

  const bornDate = this.formatDate(v.dob);
  const deathDate = this.formatDate(v.dop);

  if (bornDate) formData.append("born_date", bornDate);
  if (deathDate) formData.append("death_date", deathDate);

  if (v.placeOfRest?.trim()) {
    formData.append("memorial_place", v.placeOfRest.trim());
  }

  if (v.journey?.trim()) {
    formData.append("biography", JSON.stringify([
      { discription: v.journey.trim() }
    ]));
  }

  formData.append("family", JSON.stringify(sanitizedFamily));

  const events = (v.lifeEvents || []).map((e: any) => ({
    year: e.year,
    event: e.event,
  }));

  formData.append("events", JSON.stringify(events));
  formData.append("is_paid", "true");

  if (this.currentSlug) {
    formData.append("slug", this.currentSlug);
  }

  // Profile image - only send if NEW
  if (this.hasNewProfileImage && this.profilePhotoFile instanceof File) {
    formData.append("profile_image", this.profilePhotoFile, this.profilePhotoFile.name);
  } else if (this.profileImageUrl) {
    // Send the existing image URL so backend knows to keep it
    formData.append("profile_image_url", this.profileImageUrl);
  }

  // Gallery handling
  this.galleryLocalFiles.forEach((file) => {
    formData.append("gallery", file, file.name);
  });

  formData.append("existing_gallery", JSON.stringify(this.galleryServerUrls));

  const confirmed = await this.confirmationService.confirm({
    title: "Proceed to Summary",
    message: "Do you want to continue to the memorial summary?",
    confirmText: "Yes",
    cancelText: "No",
  });

  if (confirmed) {
    const payload = {
      form: v,
      profilePhoto: this.profilePhotoFile,
      slug: this.currentSlug,
      profilePhotoUrl: this.profilePreviewUrl || this.profileImageUrl,
      galleryPhotos: this.galleryLocalFiles,
      galleryPreviews: this.galleryPreviewUrls
    };

    console.log("🚀 Submitting form with payload:", {
      hasProfilePhotoFile: !!this.profilePhotoFile,
      profilePreviewUrl: this.profilePreviewUrl,
      profileImageUrl: this.profileImageUrl,
      finalProfilePhotoUrl: payload.profilePhotoUrl,
      hasNewProfileImage: this.hasNewProfileImage
    });

    this.router.navigate(["/memorial-summary"], { state: payload });
  }
}


private handleDraftError(error: any) {
  console.error('Draft save failed', error);

  if (error?.status === 403) {
    this.clearStorageAndRedirect();
  }
}

private formatDate(dateObj: any): string {
  if (!dateObj) return '';
  const y = dateObj.year;
  const m = ('0' + dateObj.month).slice(-2);
  const d = ('0' + dateObj.day).slice(-2);
  return `${y}-${m}-${d}`;
}

private parseAPIDate(dateStr?: string): any {
  if (!dateStr) return null;
  const [year, month, day] = dateStr.split('-').map(Number);
  return { year, month, day };
}



asFormGroup(control: AbstractControl): FormGroup {
  return control as FormGroup;
}

ngOnDestroy() {
  this.destroy$.next();
  this.destroy$.complete();
}
}