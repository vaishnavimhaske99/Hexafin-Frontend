import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FollowUpService, FollowUp } from '../../services/follow-up.service';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-follow-up',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './follow-up.component.html',
  styleUrls: ['./follow-up.component.css']
})
export class FollowUpComponent implements OnInit {

  followUps: FollowUp[] = [];
selectedFilter: 'ALL' | 'TODAY' | 'UPCOMING' | 'OVERDUE' | 'COMPLETED' = 'ALL';

setFilter(filter: 'ALL' | 'TODAY' | 'UPCOMING' | 'OVERDUE' | 'COMPLETED'): void {
  this.selectedFilter = filter;
}

get filteredFollowUps(): FollowUp[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return this.followUps.filter(item => {
    const date = new Date(item.scheduledAt);

    switch (this.selectedFilter) {
      case 'TODAY':
        return date >= today && date < tomorrow && item.status === 'PENDING';

      case 'UPCOMING':
        return date >= tomorrow && item.status === 'PENDING';

      case 'OVERDUE':
        return date < now && item.status === 'PENDING';

      case 'COMPLETED':
        return item.status === 'COMPLETED';

      default:
        return true;
    }
  });
}
  loading = false;
  errorMessage = '';

  constructor(
     private followUpService: FollowUpService,
  private router: Router,
  private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadFollowUps();
  }
openLeadProfile(leadId: number): void {

  if (!leadId) {
    alert('Lead ID not found.');
    return;
  }

  const role = this.authService.getRole();

  if (role === 'SALES') {
    this.router.navigate(['/my-leads', leadId]);
  } 
  else if (
    role === 'ADMIN' ||
    role === 'MANAGER' ||
    role === 'TEAM_LEAD'
  ) {
    this.router.navigate(['/leads', leadId]);
  } 
  else {
    console.error('Unknown user role:', role);
    alert('Unable to open Lead Profile.');
  }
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