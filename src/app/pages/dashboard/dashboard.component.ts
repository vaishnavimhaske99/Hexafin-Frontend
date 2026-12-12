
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

  ngOnInit(): void {
    this.getLoggedInUser();
    this.loadDashboard();
      this.getLoggedInUser();
  this.loadDashboard();
  this.loadSalesUsers();
  }

getSalesUserLeadCount(userId: number): number {
  const salesData = this.stats.salesUserLeadCounts || [];

  const user = salesData.find(
    item => item.userId === userId
  );

  return user?.leadCount || 0;
}

getStatusPercentage(value: number): number {
  return this.stats.totalLeads
    ? Math.round((value / this.stats.totalLeads) * 100)
    : 0;
}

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

  const total = statuses.reduce((sum, item) => sum + item.value, 0);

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

getSalesPercentage(count: number): number {
  return this.stats.totalLeads
    ? Math.min(100, (count / this.stats.totalLeads) * 100)
    : 0;
}


  getLoggedInUser(): void {
    this.userRole = (
      localStorage.getItem('role') || ''
    ).toUpperCase();

    const storedId =
      localStorage.getItem('userId') ||
      localStorage.getItem('crmUserId');

    this.userId = storedId ? Number(storedId) : null;
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMessage = '';

    let url = '';

    if (this.userRole === 'ADMIN') {
      url = `${this.apiUrl}/admin`;
    } else if (this.userRole === 'SALES' && this.userId) {
      url = `${this.apiUrl}/sales/${this.userId}`;
    } else {
      this.errorMessage = 'Dashboard role or user ID not found.';
      this.isLoading = false;
      return;
    }

    this.http.get<DashboardResponse>(url).subscribe({
      next: (response) => {
        this.stats = {
          ...this.stats,
          ...response,
          salesUserLeadCounts: response.salesUserLeadCounts || []
        };

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Dashboard API Error:', error);
        this.errorMessage = 'Unable to load dashboard data.';
        this.isLoading = false;
      }
    });
  }

  openLeads(status: string): void {
    if (status === 'ALL') {
      this.router.navigate(['/leads']);
    } else {
      this.router.navigate(['/leads'], {
        queryParams: { status }
      });
    }
  }

  openSalesUser(userId: number): void {
    this.router.navigate(['/leads'], {
      queryParams: { assignedTo: userId }
    });
  }


  loadSalesUsers(): void {
  this.usersLoading = true;

  this.http.get<UserDto[]>(
    'https://api.hexafin.cloud/api/users'
  ).subscribe({
    next: (users) => {
      this.salesUsers = users.filter(
        user => user.role?.toUpperCase() === 'SALES'
      );

      this.usersLoading = false;
    },
    error: (error) => {
      console.error('Users API Error:', error);
      this.usersLoading = false;
    }
  });
}
  getPercentage(value: number): number {
    if (!this.stats.totalLeads) {
      return 0;
    }

    return Math.round((value / this.stats.totalLeads) * 100);
  }

  refreshDashboard(): void {
    this.loadDashboard();
  }
}
