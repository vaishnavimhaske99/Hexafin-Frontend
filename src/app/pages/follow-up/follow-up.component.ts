import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FollowUpService, FollowUp } from '../../services/follow-up.service';

@Component({
  selector: 'app-follow-up',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './follow-up.component.html',
  styleUrls: ['./follow-up.component.css']
})
export class FollowUpComponent implements OnInit {

  followUps: FollowUp[] = [];

  loading = false;
  errorMessage = '';

  constructor(
    private followUpService: FollowUpService
  ) {}

  ngOnInit(): void {
    this.loadFollowUps();
  }

 loadFollowUps(): void {

  this.loading = true;
  this.errorMessage = '';

  this.followUpService.getMyFollowUps().subscribe({

    next: (res) => {

      this.followUps = (res || []).sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() -
          new Date(b.scheduledAt).getTime()
      );

      this.loading = false;

    },

    error: (err) => {

      console.error('Load Follow-ups Error:', err);

      this.followUps = [];
      this.loading = false;

      this.errorMessage =
        err?.error?.message ||
        'Unable to load follow-ups. Please try again.';

    }

  });
}
  get todayCount(): number {
    const today = new Date().toDateString();

    return this.followUps.filter(item =>
      new Date(item.scheduledAt).toDateString() === today &&
      item.status === 'PENDING'
    ).length;
  }

  get upcomingCount(): number {
    const now = new Date();

    return this.followUps.filter(item =>
      new Date(item.scheduledAt) > now &&
      item.status === 'PENDING'
    ).length;
  }

  get overdueCount(): number {
    const now = new Date();

    return this.followUps.filter(item =>
      new Date(item.scheduledAt) < now &&
      item.status === 'PENDING'
    ).length;
  }

  get completedCount(): number {
    return this.followUps.filter(item =>
      item.status === 'COMPLETED'
    ).length;
  }
}