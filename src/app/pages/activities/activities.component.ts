
import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

interface LeadActivity {
  id: number;
  leadId: number;
  leadName: string;
  type: 'CALL' | 'WHATSAPP' | 'EMAIL' | 'TEXT' | 'MEETING' | 'OTHER';
  description: string;
  userId: number;
  userName: string;
  activityDateTime: string;
  createdAt: string;
}

@Component({
  selector: 'app-activities',
  templateUrl: './activities.component.html',
  styleUrls: ['./activities.component.css']
})
export class ActivitiesComponent implements OnInit {

  private readonly apiUrl = 'https://api.hexafin.cloud/api';

  activities: LeadActivity[] = [];

  loading = false;
  errorMessage = '';

  // Search and filter
  searchText = '';
  selectedType = 'ALL';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadActivities();
  }

  // =====================================
  // AUTH HEADERS
  // =====================================

  private getHeaders(): HttpHeaders {

    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt');

    return new HttpHeaders({
      Authorization: `Bearer ${token || ''}`
    });
  }

  // =====================================
  // LOAD ACTIVITIES
  // =====================================

  loadActivities(): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<LeadActivity[]>(
      `${this.apiUrl}/leads/activities/my`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: (response) => {

        this.activities = Array.isArray(response)
          ? response
          : [];

        this.loading = false;

      },

      error: (error) => {

        console.error('Activities loading error:', error);

        this.activities = [];

        this.errorMessage =
          error.status === 401
            ? 'Your session has expired. Please login again.'
            : error.status === 403
              ? 'You do not have permission to view these activities.'
              : 'Unable to load activities. Please try again.';

        this.loading = false;

      }

    });
  }

  // =====================================
  // FILTERED ACTIVITIES
  // =====================================

  get filteredActivities(): LeadActivity[] {

    const search = this.searchText.toLowerCase().trim();

    return this.activities.filter(activity => {

      const matchesType =
        this.selectedType === 'ALL' ||
        activity.type === this.selectedType;

      const matchesSearch =
        !search ||
        (activity.leadName || '').toLowerCase().includes(search) ||
        (activity.description || '').toLowerCase().includes(search) ||
        String(activity.leadId).includes(search) ||
        activity.type.toLowerCase().includes(search) ||
        (activity.userName || '').toLowerCase().includes(search);

      return matchesType && matchesSearch;

    });
  }

  // =====================================
  // ACTIVITY COUNTS
  // =====================================

  getActivityCount(type: string): number {

    return this.activities.filter(
      activity => activity.type === type
    ).length;

  }

  // =====================================
  // ACTIVITY ICONS
  // =====================================

  getActivityIcon(type: string): string {

    const icons: { [key: string]: string } = {

      CALL: 'bi-telephone',
      WHATSAPP: 'bi-whatsapp',
      EMAIL: 'bi-envelope',
      TEXT: 'bi-chat-left-text',
      MEETING: 'bi-calendar-event',
      OTHER: 'bi-three-dots'

    };

    return icons[type] || 'bi-activity';
  }

  // =====================================
  // ACTIVITY LABELS
  // =====================================

  getActivityLabel(type: string): string {

    const labels: { [key: string]: string } = {

      CALL: 'Phone Call',
      WHATSAPP: 'WhatsApp Message',
      EMAIL: 'Email',
      TEXT: 'Text Message',
      MEETING: 'Meeting',
      OTHER: 'Other Activity'

    };

    return labels[type] || 'Activity';
  }

  // =====================================
  // TRACK BY
  // =====================================

  trackByActivityId(
    index: number,
    activity: LeadActivity
  ): number {

    return activity.id;
  }

}
