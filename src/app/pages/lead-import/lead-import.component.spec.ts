import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeadImportComponent } from './lead-import.component';

describe('LeadImportComponent', () => {
  let component: LeadImportComponent;
  let fixture: ComponentFixture<LeadImportComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [LeadImportComponent]
    });
    fixture = TestBed.createComponent(LeadImportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
