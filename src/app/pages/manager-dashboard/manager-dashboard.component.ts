
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';

interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile?: string;
  role: string;
  status: string;
  reportsToId?: number | null;
  reportsToName?: string | null;
}

interface LeadDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  companyName: string;
  status: string;
  product?: string;
  assignedToId: number | null;
  assignedToName: string | null;
  createdAt?: string;
}

@Component({
  selector: 'app-manager-dashboard',
  templateUrl: './manager-dashboard.component.html',
  styleUrls: ['./manager-dashboard.component.css']
})
export class ManagerDashboardComponent implements OnInit {

  isLoading = true;
  errorMessage = '';

  currentUserName = '';
  currentUserId: number | null = null;

  today: Date = new Date();

  teamLeads: UserDto[] = [];
  salesUsers: UserDto[] = [];
  allLeads: LeadDto[] = [];

  stats = {
    totalTeamLeads: 0,
    totalSalesUsers: 0,
    totalLeads: 0,
    wonLeads: 0,
    lostLeads: 0,
    newLeads: 0,
    activeLeads: 0,
    conversionRate: 0
  };

  private readonly apiUrl = 'https://api.hexafin.cloud/api';
  private readonly pageSize = 100;

  constructor(
    private http: HttpClient,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.currentUserName = this.authService.getUserName() || 'Manager';

    const userId = this.authService.getUserId();
    this.currentUserId = userId ? Number(userId) : null;

    if (!this.currentUserId || Number.isNaN(this.currentUserId)) {
      this.errorMessage = 'Session expired. Please login again.';
      this.isLoading = false;
      return;
    }

    this.loadDashboard();
  }

  // --------------------------------------------------
  // HTTP HEADERS
  // --------------------------------------------------

  private getHeaders(): HttpHeaders {
    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt') ||
      '';

    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  // --------------------------------------------------
  // RESPONSE NORMALIZATION
  // --------------------------------------------------

  private normalizeArray<T>(response: any): T[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.content)) {
      return response.content;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    if (Array.isArray(response?.users)) {
      return response.users;
    }

    if (Array.isArray(response?.leads)) {
      return response.leads;
    }

    return [];
  }

  // --------------------------------------------------
  // LOAD MANAGER DASHBOARD
  // --------------------------------------------------

  loadDashboard(): void {
    if (!this.currentUserId) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<any>(`${this.apiUrl}/users`, {
      headers: this.getHeaders()
    }).subscribe({
      next: (response) => {
        const users: UserDto[] = this.normalizeArray<UserDto>(response);

        this.teamLeads = users.filter(user =>
          Number(user.reportsToId) === this.currentUserId &&
          (user.role || '').toUpperCase() === 'TEAM_LEAD'
        );

        const teamLeadIds = this.teamLeads.map(user => Number(user.id));

        this.salesUsers = users.filter(user =>
          teamLeadIds.includes(Number(user.reportsToId)) &&
          (user.role || '').toUpperCase() === 'SALES'
        );

        this.stats.totalTeamLeads = this.teamLeads.length;
        this.stats.totalSalesUsers = this.salesUsers.length;

        this.loadLeads();
      },
      error: (err) => {
        console.error('Manager users API error:', err);
        this.isLoading = false;
        this.errorMessage = 'Failed to load team data.';
      }
    });
  }

  // --------------------------------------------------
  // LOAD LEADS WITH PAGINATION
  // --------------------------------------------------

  loadLeads(): void {
    this.http.get<any>(`${this.apiUrl}/leads?page=0&size=${this.pageSize}`, {
      headers: this.getHeaders()
    }).subscribe({
      next: (firstResponse) => {
        console.log('Manager Leads API Response:', firstResponse);

        const firstPage = this.normalizeArray<LeadDto>(firstResponse);

        if (!firstPage.length &&
            !Array.isArray(firstResponse) &&
            !Array.isArray(firstResponse?.content) &&
            !Array.isArray(firstResponse?.data) &&
            !Array.isArray(firstResponse?.leads)) {

          this.isLoading = false;
          this.errorMessage = 'Invalid leads response received from server.';
          return;
        }

        const totalPages = Number(firstResponse?.totalPages || 1);

        if (totalPages <= 1 || Array.isArray(firstResponse)) {
          this.setManagerLeads(firstPage);
          return;
        }

        const remainingRequests = [];

        for (let page = 1; page < totalPages; page++) {
          remainingRequests.push(
            this.http.get<any>(
              `${this.apiUrl}/leads?page=${page}&size=${this.pageSize}`,
              { headers: this.getHeaders() }
            )
          );
        }

        forkJoin(remainingRequests).subscribe({
          next: (responses) => {
            const remainingLeads = responses.flatMap(response =>
              this.normalizeArray<LeadDto>(response)
            );

            this.setManagerLeads([
              ...firstPage,
              ...remainingLeads
            ]);
          },
          error: (err) => {
            console.error('Manager leads pagination error:', err);

            // If later pages fail, still display the first page.
            this.setManagerLeads(firstPage);
          }
        });
      },
      error: (err) => {
        console.error('Manager leads API error:', err);
        this.isLoading = false;
        this.errorMessage = 'Failed to load team enquiries.';
      }
    });
  }

  private setManagerLeads(leads: LeadDto[]): void {
    const teamMemberIds = [
      ...this.teamLeads.map(user => Number(user.id)),
      ...this.salesUsers.map(user => Number(user.id))
    ];

    this.allLeads = leads.filter(lead =>
      lead.assignedToId != null &&
      teamMemberIds.includes(Number(lead.assignedToId))
    );

    this.calculateStats();
    this.isLoading = false;
  }

  // --------------------------------------------------
  // DASHBOARD STATISTICS
  // --------------------------------------------------

  private calculateStats(): void {
    this.stats.totalLeads = this.allLeads.length;

    this.stats.wonLeads = this.getStatusCount('WON');
    this.stats.lostLeads = this.getStatusCount('LOST');
    this.stats.newLeads = this.getStatusCount('NEW');

    this.stats.activeLeads = this.allLeads.filter(lead =>
      ['CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'PROPOSAL']
        .includes((lead.status || '').toUpperCase())
    ).length;

    this.stats.conversionRate = this.stats.totalLeads > 0
      ? Math.round(
          (this.stats.wonLeads / this.stats.totalLeads) * 100
        )
      : 0;
  }

  getStatusCount(status: string): number {
    return this.allLeads.filter(lead =>
      (lead.status || '').toUpperCase() === status.toUpperCase()
    ).length;
  }

  getStatusPercentage(status: string): number {
    if (!this.stats.totalLeads) {
      return 0;
    }

    return Math.round(
      (this.getStatusCount(status) / this.stats.totalLeads) * 100
    );
  }

  // --------------------------------------------------
  // PIPELINE DONUT CHART
  // --------------------------------------------------

  getPipelineGradient(): string {
    if (!this.stats.totalLeads) {
      return 'conic-gradient(#e5e7eb 0% 100%)';
    }

    const pipeline = [
      { status: 'NEW', color: '#3b82f6' },
      { status: 'CONTACTED', color: '#06b6d4' },
      { status: 'QUALIFIED', color: '#8b5cf6' },
      { status: 'FOLLOW_UP', color: '#f59e0b' },
      { status: 'PROPOSAL', color: '#6366f1' },
      { status: 'WON', color: '#10b981' },
      { status: 'LOST', color: '#ef4444' }
    ];

    let currentPercentage = 0;

    const segments = pipeline.map(item => {
      const count = this.getStatusCount(item.status);
      const percentage = (count / this.stats.totalLeads) * 100;

      const start = currentPercentage;
      currentPercentage += percentage;

      return `${item.color} ${start}% ${currentPercentage}%`;
    });

    return `conic-gradient(${segments.join(', ')})`;
  }

  // --------------------------------------------------
  // PRODUCT PERFORMANCE
  // --------------------------------------------------

  getProductCount(product: string): number {
    return this.allLeads.filter(lead =>
      (lead.product || '').toUpperCase() === product.toUpperCase()
    ).length;
  }

  getProductPercentage(product: string): number {
    if (!this.stats.totalLeads) {
      return 0;
    }

    return Math.round(
      (this.getProductCount(product) / this.stats.totalLeads) * 100
    );
  }

  // --------------------------------------------------
  // SALES USER STATISTICS
  // --------------------------------------------------

  getUserLeadCount(userId: number): number {
    return this.allLeads.filter(lead =>
      Number(lead.assignedToId) === Number(userId)
    ).length;
  }

  getUserWonCount(userId: number): number {
    return this.allLeads.filter(lead =>
      Number(lead.assignedToId) === Number(userId) &&
      (lead.status || '').toUpperCase() === 'WON'
    ).length;
  }

  getUserConversionRate(userId: number): number {
    const total = this.getUserLeadCount(userId);

    return total
      ? Math.round((this.getUserWonCount(userId) / total) * 100)
      : 0;
  }

  getUserLeadPercentage(userId: number): number {
    if (!this.stats.totalLeads) {
      return 0;
    }

    return Math.round(
      (this.getUserLeadCount(userId) / this.stats.totalLeads) * 100
    );
  }

  // --------------------------------------------------
  // TEAM LEADER STATISTICS
  // --------------------------------------------------

  getTeamLeadSalesCount(teamLeadId: number): number {
    const salesIds = this.salesUsers
      .filter(user =>
        Number(user.reportsToId) === Number(teamLeadId)
      )
      .map(user => Number(user.id));

    return this.allLeads.filter(lead =>
      lead.assignedToId != null &&
      salesIds.includes(Number(lead.assignedToId))
    ).length;
  }

  getTeamLeadWonCount(teamLeadId: number): number {
    const salesIds = this.salesUsers
      .filter(user =>
        Number(user.reportsToId) === Number(teamLeadId)
      )
      .map(user => Number(user.id));

    return this.allLeads.filter(lead =>
      lead.assignedToId != null &&
      salesIds.includes(Number(lead.assignedToId)) &&
      (lead.status || '').toUpperCase() === 'WON'
    ).length;
  }

  // --------------------------------------------------
  // USER DISPLAY HELPERS
  // --------------------------------------------------

  getFullName(user: UserDto): string {
    return `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unnamed';
  }

  getInitials(user: UserDto): string {
    const initials =
      (user.firstName || '').charAt(0) +
      (user.lastName || '').charAt(0);

    return initials.toUpperCase() || '?';
  }

  // --------------------------------------------------
  // LEAD DISPLAY HELPERS
  // --------------------------------------------------

  getLeadName(lead: LeadDto): string {
    return `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || 'Unnamed';
  }

  getLeadInitials(lead: LeadDto): string {
    const initials =
      (lead.firstName || '').charAt(0) +
      (lead.lastName || '').charAt(0);

    return initials.toUpperCase() || 'L';
  }

  getStatusClass(status: string): string {
    return (status || 'unknown')
      .toLowerCase()
      .replace(/_/g, '-');
  }

  // --------------------------------------------------
  // RECENT ENQUIRIES
  // --------------------------------------------------

  get recentLeads(): LeadDto[] {
    return [...this.allLeads]
      .sort((a, b) => {
        const dateA = a.createdAt
          ? new Date(a.createdAt).getTime()
          : 0;

        const dateB = b.createdAt
          ? new Date(b.createdAt).getTime()
          : 0;

        return dateB - dateA;
      })
      .slice(0, 5);
  }

  // --------------------------------------------------
  // TOP SALES USERS
  // --------------------------------------------------

  get topSalesUsers(): UserDto[] {
    return [...this.salesUsers]
      .sort((a, b) =>
        this.getUserLeadCount(b.id) - this.getUserLeadCount(a.id)
      )
      .slice(0, 5);
  }

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  openLeads(): void {
    this.router.navigate(['/leads']);
  }

  openTeamLeads(): void {
    this.router.navigate(['/my-organization']);
  }

  openCustomers(): void {
    this.router.navigate(['/customers']);
  }

  openTeamLeadProfile(teamLeadId: number): void {
    this.router.navigate(['/users', teamLeadId, 'profile']);
  }

  openSalesUserProfile(salesUserId: number): void {
    this.router.navigate(['/users', salesUserId, 'profile']);
  }

  openLeadProfile(leadId: number): void {
    this.router.navigate(['/leads', leadId]);
  }

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  refresh(): void {
    this.loadDashboard();
  }
}
