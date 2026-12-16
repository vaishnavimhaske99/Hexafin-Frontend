
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

interface SalesUserLeadCount {
  userId: number;
  userName: string;
  leadCount: number;
}

interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status?: string;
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
  salesUserLeadCounts: SalesUserLeadCount[];
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  private apiUrl = 'https://api.hexafin.cloud/api/dashboard';
  private usersApiUrl = 'https://api.hexafin.cloud/api/users';

  isLoading = true;
  errorMessage = '';

  salesUsers: UserDto[] = [];
  usersLoading = false;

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
    salesUserLeadCounts: []
  };

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  // ==============================
  // INITIALIZATION
  // ==============================

  ngOnInit(): void {
    this.getLoggedInUser();

    this.loadDashboard();

    if (this.userRole === 'ADMIN') {
      this.loadSalesUsers();
    }
  }

  // ==============================
  // LOGGED IN USER
  // ==============================
getLoggedInUser(): void {
  this.userRole = (localStorage.getItem('role') || '').toUpperCase();

  const storedId = localStorage.getItem('userId') || localStorage.getItem('crmUserId');
  this.userId = storedId ? Number(storedId) : null;
}

  // ==============================
  // LOAD DASHBOARD
  // ==============================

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

      this.errorMessage =
        'Dashboard role or user ID not found.';

      this.isLoading = false;
      return;
    }

    this.http.get<DashboardResponse>(url).subscribe({

      next: (response) => {

        this.stats = {
          ...response,
          salesUserLeadCounts:
            response.salesUserLeadCounts || []
        };

        this.isLoading = false;

      },

      error: (error) => {

        console.error('Dashboard API Error:', error);

        this.errorMessage =
          'Unable to load dashboard data.';

        this.isLoading = false;

      }

    });
  }

  // ==============================
  // LOAD ALL SALES USERS (ADMIN)
  // ==============================

  loadSalesUsers(): void {

    this.usersLoading = true;

    this.http.get<UserDto[]>(this.usersApiUrl).subscribe({

      next: (users) => {

        this.salesUsers = (users || []).filter(
          user =>
            user.role?.toUpperCase() === 'SALES' &&
            user.status?.toUpperCase() !== 'INACTIVE'
        );

        this.usersLoading = false;

      },

      error: (error) => {

        console.error('Users API Error:', error);

        this.salesUsers = [];

        this.usersLoading = false;

      }

    });
  }

  // ==============================
  // SALES USER-WISE LEAD COUNT
  // ==============================

  getSalesUserLeadCount(userId: number): number {

    const salesData =
      this.stats.salesUserLeadCounts || [];

    const user = salesData.find(
      item =>
        Number(item.userId) === Number(userId)
    );

    return user ? Number(user.leadCount) || 0 : 0;
  }

  // ==============================
  // DYNAMIC SALES PROGRESS
  // ==============================

  getSalesPercentage(count: number): number {

    if (!this.salesUsers.length) {
      return 0;
    }

    const counts = this.salesUsers.map(user =>
      this.getSalesUserLeadCount(user.id)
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

  // ==============================
  // TOTAL SALES USERS
  // ==============================

  getTotalSalesUsers(): number {

    return this.salesUsers.length;
  }

  // ==============================
  // STATUS PERCENTAGE
  // ==============================

  getStatusPercentage(value: number): number {

    return this.stats.totalLeads
      ? Math.round(
          (value / this.stats.totalLeads) * 100
        )
      : 0;
  }

  // ==============================
  // PIPELINE DONUT CHART
  // ==============================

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

  // ==============================
  // WON / TOTAL PERCENTAGE
  // ==============================

  getPercentage(value: number): number {

    if (!this.stats.totalLeads) {
      return 0;
    }

    return Math.round(
      (value / this.stats.totalLeads) * 100
    );
  }

  // ==============================
  // NAVIGATION
  // ==============================

  openAssignedLeads(): void {

    this.router.navigate(['/leads/assigned']);

  }

  openLeads(status: string): void {

    this.router.navigate(['/leads/all'], {

      queryParams: {
        filter: status
      }

    });

  }

  openSalesUser(userId: number): void {

    this.router.navigate(['/leads/assigned'], {

      queryParams: {
        assignedToId: userId
      }

    });

  }

  // ==============================
  // REFRESH DASHBOARD
  // ==============================

  refreshDashboard(): void {

    this.loadDashboard();

    if (this.userRole === 'ADMIN') {
      this.loadSalesUsers();
    }

  }

}
