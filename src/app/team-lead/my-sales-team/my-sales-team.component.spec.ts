import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MySalesTeamComponent } from './my-sales-team.component';

describe('MySalesTeamComponent', () => {
  let component: MySalesTeamComponent;
  let fixture: ComponentFixture<MySalesTeamComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MySalesTeamComponent]
    });
    fixture = TestBed.createComponent(MySalesTeamComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
