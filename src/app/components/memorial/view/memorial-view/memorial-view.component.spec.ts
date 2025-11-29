import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MemorialViewComponent } from './memorial-view.component';

describe('MemorialViewComponent', () => {
  let component: MemorialViewComponent;
  let fixture: ComponentFixture<MemorialViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MemorialViewComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MemorialViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
