import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MemorialSuccessComponent } from './memorial-success.component';

describe('SuccessComponent', () => {
  let component: MemorialSuccessComponent;
  let fixture: ComponentFixture<MemorialSuccessComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MemorialSuccessComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MemorialSuccessComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
