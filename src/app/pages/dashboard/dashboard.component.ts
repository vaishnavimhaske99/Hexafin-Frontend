
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

interface UserPerformance {
  userId: number;
  name: string;
  role: string;
  status: string;
  leadCount: number;
  newLeadCount: number;
}

interface DashboardResponse {
  totalLeads: number;
  newLeads: number;
  contactedLeads: number;
  qualifiedLeads: number;
  followUpLeads: number;
  proposalLeads: number;
  wonLeads: number;
  lostLeads: number;
  assignedLeads: number;
  unassignedLeads: number;
  totalSalesUsers: number;
  allUsers: UserPerformance[];
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  private apiUrl = 'https://api.hexafin.cloud/api/dashboard';

  isLoading = true;
  errorMessage = '';

  userRole = '';
  userId: number | null = null;

  stats: DashboardResponse = {
    totalLeads: 0,
    newLeads: 0,
    contactedLeads: 0,
    qualifiedLeads: 0,
    followUpLeads: 0,
    proposalLeads: 0,
    wonLeads: 0,
    lostLeads: 0,
    assignedLeads: 0,
    unassignedLeads: 0,
    totalSalesUsers: 0,
    allUsers: []
  };

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.getLoggedInUser();
    this.loadDashboard();
  }

  // LOGGED IN USER

  getLoggedInUser(): void {

    this.userRole = (
      localStorage.getItem('role') || ''
    ).toUpperCase();

    const storedId =
      localStorage.getItem('userId') ||
      localStorage.getItem('crmUserId');

    this.userId = storedId ? Number(storedId) : null;
  }

  // LOAD DASHBOARD

  loadDashboard(): void {

    this.isLoading = true;
    this.errorMessage = '';

    let url = '';

    if (this.userRole === 'ADMIN') {

      url = `${this.apiUrl}/admin`;

    } else if (
      this.userRole === 'SALES' &&
      this.userId !== null &&
      Number.isFinite(this.userId)
    ) {

      url = `${this.apiUrl}/sales/${this.userId}`;

    } else {

      this.errorMessage = 'Dashboard role or user ID not found.';
      this.isLoading = false;
      return;
    }

    this.http.get<DashboardResponse>(url).subscribe({

     next: (response) => {

  console.log('ADMIN DASHBOARD RESPONSE:', response);
  console.log('USER PERFORMANCE:', response.allUsers);

  this.stats = {
    ...response,
    allUsers: (response.allUsers || []).map(user => ({
      ...user,
      leadCount: Number(user.leadCount) || 0,
      newLeadCount: Number(user.newLeadCount) || 0
    }))
  };

  console.table(
    this.stats.allUsers.map(user => ({
      userId: user.userId,
      name: user.name,
      role: user.role,
      totalAssigned: user.leadCount,
      newEnquiries: user.newLeadCount
    }))
  );

  this.isLoading = false;
},
      error: (error) => {

        console.error('Dashboard API Error:', error);

        this.errorMessage = 'Unable to load dashboard data.';
        this.isLoading = false;
      }
    });
  }

  // EXCLUDE ADMIN FROM TEAM USER LIST

  get teamUsers(): UserPerformance[] {

    return this.stats.allUsers.filter(
      user => user.role?.toUpperCase() !== 'ADMIN'
    );
  }

  // TOTAL CRM USERS

  getTotalUsers(): number {
    return this.teamUsers.length;
  }

  // USER-WISE ENQUIRY COUNT

getUserNewLeadCount(userId: number): number {

  const user = this.teamUsers.find(
    item => Number(item.userId) === Number(userId)
  );

  return user ? Number(user.newLeadCount) || 0 : 0;
}

  // USER PROGRESS
getUserPercentage(count: number): number {

  if (!this.teamUsers.length) {
    return 0;
  }

  const counts = this.teamUsers.map(
    user => Number(user.newLeadCount) || 0
  );

  const maxCount = Math.max(0, ...counts);

  if (maxCount === 0) {
    return 0;
  }

  return Math.min(
    100,
    Math.round((count / maxCount) * 100)
  );
}
  // OPEN USER PROFILE

 openSalesUser(userId: number): void {
  if (this.userRole !== 'ADMIN') return;

  const user = this.teamUsers.find(
    item => Number(item.userId) === Number(userId)
  );

  if (!user) return;

  this.router.navigate(['/sales-user-dashboard', userId]);
}

  getStatusPercentage(value: number): number {

    return this.stats.totalLeads
      ? Math.round(
          (value / this.stats.totalLeads) * 100
        )
      : 0;
  }

  // PIPELINE DONUT CHART

  getPipelineGradient(): string {

    const statuses = [
      { value: this.stats.newLeads, color: '#3478f6' },
      { value: this.stats.contactedLeads, color: '#8b5cf6' },
      { value: this.stats.qualifiedLeads, color: '#16a879' },
      { value: this.stats.followUpLeads, color: '#f59e0b' },
      { value: this.stats.proposalLeads, color: '#ec4899' },
      { value: this.stats.wonLeads, color: '#0d9488' },
      { value: this.stats.lostLeads, color: '#ef6464' }
    ];

    const total = statuses.reduce(
      (sum, item) => sum + item.value,
      0
    );

    if (!total) {
      return 'conic-gradient(#e8edf5 0% 100%)';
    }

    let current = 0;

    const parts = statuses.map(item => {

      const start = current;
      current += (item.value / total) * 100;

      return `${item.color} ${start}% ${current}%`;
    });

    return `conic-gradient(${parts.join(', ')})`;
  }

  // WON / TOTAL PERCENTAGE

  getPercentage(value: number): number {

    if (!this.stats.totalLeads) {
      return 0;
    }

    return Math.round(
      (value / this.stats.totalLeads) * 100
    );
  }

  // OPEN ALL / STATUS-WISE LEADS

  openLeads(status: string): void {

    this.router.navigate(['/leads/all'], {
      queryParams: {
        filter: status
      }
    });
  }

  // OPEN ASSIGNED LEADS

  openAssignedLeads(): void {

    this.router.navigate(['/leads/assigned'], {
      queryParams: {
        assignmentStatus: 'ASSIGNED'
      }
    });
  }

  // OPEN UNASSIGNED LEADS

  openUnassignedLeads(): void {

    this.router.navigate(['/leads/unassigned'], {
      queryParams: {
        assignmentStatus: 'UNASSIGNED'
      }
    });
  }

  // OPEN ALL SALES USERS

  openSalesUsers(): void {

    if (this.userRole !== 'ADMIN') {
      return;
    }

    this.router.navigate(['/sales-users']);
  }

  // REFRESH DASHBOARD

  refreshDashboard(): void {
    this.loadDashboard();
  }
}
