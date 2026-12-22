import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeamEnquiriesComponent } from './team-enquiries.component';

describe('TeamEnquiriesComponent', () => {
  let component: TeamEnquiriesComponent;
  let fixture: ComponentFixture<TeamEnquiriesComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TeamEnquiriesComponent]
    });
    fixture = TestBed.createComponent(TeamEnquiriesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
