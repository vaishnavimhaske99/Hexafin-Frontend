import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeamLeadMyEnquiriesComponent } from './team-lead-my-enquiries.component';

describe('TeamLeadMyEnquiriesComponent', () => {
  let component: TeamLeadMyEnquiriesComponent;
  let fixture: ComponentFixture<TeamLeadMyEnquiriesComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TeamLeadMyEnquiriesComponent]
    });
    fixture = TestBed.createComponent(TeamLeadMyEnquiriesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
