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

    // सध्या backend मध्ये सर्व follow-ups आणण्यासाठी API नाही.
    // त्यामुळे पुढील backend step मध्ये ही सुविधा जोडू.
    this.loading = false;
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