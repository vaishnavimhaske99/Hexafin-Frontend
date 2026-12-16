
import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { forkJoin, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import {
  Lead,
  LoanProductType
} from '../../services/lead.service';

type LeadFilter = 'ALL' | 'NEW' | 'ACTIVE' | 'WON' | 'LOST';

interface DashboardStat {
  title: string;
  value: number;
  icon: string;
  description: string;
  filter: LeadFilter;
  color: string;
}

interface ProductSummary {
  name: string;
  count: number;
  percentage: number;
}

interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Component({
  selector: 'app-user-dashboard',
  standalone: false,
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit {

  // ==========================================
  // DASHBOARD VARIABLES
  // ==========================================

  loading = true;
  errorMessage = '';

  currentSalesUserName = '';
  salesUserId: number | null = null;

  leads: Lead[] = [];

  selectedFilter: LeadFilter = 'ALL';

  stats: DashboardStat[] = [];
  productSummaries: ProductSummary[] = [];

  currentPage = 1;

  readonly dashboardPageSize = 100;
  private readonly apiPageSize = 100;

  private readonly apiUrl =
    'https://api.hexafin.cloud/api';

  // ==========================================
  // USER / ROLE INFORMATION
  // ==========================================

  get isAdminViewingSalesUser(): boolean {
    return this.salesUserId !== null;
  }

  readonly activeStatuses: string[] = [
    'CONTACTED',
    'QUALIFIED',
    'FOLLOW_UP',
    'PROPOSAL'
  ];

  readonly productLabels: Record<LoanProductType, string> = {
    HOME_LOAN: 'Home Loan',
    PERSONAL_LOAN: 'Personal Loan',
    BUSINESS_LOAN: 'Business Loan',
    LOAN_AGAINST_PROPERTY: 'Loan Against Property',
    CAR_LOAN: 'Car Loan',
    LOAN_AGAINST_SECURITIES: 'Loan Against Securities'
  };

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient
  ) {
    this.currentSalesUserName =
      this.authService.getUserName() || 'User';
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  ngOnInit(): void {

    this.currentSalesUserName =
      this.authService.getUserName() || 'User';

    const userIdParam =
      this.route.snapshot.paramMap.get('userId');

    if (userIdParam !== null) {

      const parsedUserId = Number(userIdParam);

      if (
        !Number.isSafeInteger(parsedUserId) ||
        parsedUserId <= 0
      ) {
        this.loading = false;
        this.errorMessage = 'Invalid Sales User ID.';
        return;
      }

      this.salesUserId = parsedUserId;
    }

    this.loadDashboard();
  }

  // ==========================================
  // AUTH HEADERS
  // ==========================================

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

  // ==========================================
  // LOAD DASHBOARD
  // ==========================================

  loadDashboard(): void {

    this.loading = true;
    this.errorMessage = '';

    const loggedInUserId =
      this.authService.getUserId();

    if (
      this.salesUserId === null &&
      !loggedInUserId
    ) {
      this.loading = false;
      this.errorMessage =
        'Login User ID not found. Please log in again.';
      return;
    }

    const targetUserId =
      this.salesUserId !== null
        ? this.salesUserId
        : Number(loggedInUserId);

    if (
      !Number.isSafeInteger(targetUserId) ||
      targetUserId <= 0
    ) {
      this.loading = false;
      this.errorMessage = 'Invalid User ID.';
      return;
    }

    this.loadAllAssignedLeads(targetUserId);
  }

  // ==========================================
  // GET ASSIGNED LEADS API
  // ==========================================

  private getAssignedLeadsPage(
    userId: number,
    page: number
  ): Observable<PageResponse<Lead>> {

    return this.http.get<PageResponse<Lead>>(
      `${this.apiUrl}/leads/assigned-to/${userId}?page=${page}&size=${this.apiPageSize}`,
      {
        headers: this.getHeaders()
      }
    );
  }

  // ==========================================
  // LOAD ALL PAGINATED LEADS
  // ==========================================

  private loadAllAssignedLeads(userId: number): void {

    this.getAssignedLeadsPage(userId, 0).subscribe({

      next: (firstPage) => {

        const firstPageLeads =
          firstPage?.content ?? [];

        const totalPages =
          firstPage?.totalPages ?? 0;

        // No additional pages
        if (totalPages <= 1) {

          this.setDashboardData(firstPageLeads);
          return;
        }

        // Load remaining pages
        const requests: Observable<Lead[]>[] = [];

        for (
          let page = 1;
          page < totalPages;
          page++
        ) {

          requests.push(

            this.getAssignedLeadsPage(userId, page).pipe(

              map(response => response?.content ?? [])

            )

          );

        }

        forkJoin(requests).subscribe({

          next: (remainingPages) => {

            const allLeads: Lead[] = [
              ...firstPageLeads,
              ...remainingPages.flat()
            ];

            this.setDashboardData(allLeads);

          },

          error: (error) => {
            this.handleDashboardError(error);
          }

        });

      },

      error: (error) => {
        this.handleDashboardError(error);
      }

    });

  }

  // ==========================================
  // SET DASHBOARD DATA
  // ==========================================

  private setDashboardData(leads: Lead[]): void {

    this.leads = leads ?? [];

    // Reset pagination after refreshing data
    this.currentPage = 1;

    // Calculate all dynamic dashboard values
    this.calculateStats();

    this.calculateProductSummary();

    this.loading = false;
    this.errorMessage = '';

  }

  // ==========================================
  // HANDLE API ERRORS
  // ==========================================

  private handleDashboardError(error: any): void {

    this.loading = false;

    this.leads = [];
    this.stats = [];
    this.productSummaries = [];
    this.currentPage = 1;

    if (error.status === 401) {

      this.errorMessage =
        'Your session has expired. Please log in again.';

    } else if (error.status === 403) {

      this.errorMessage =
        'You do not have permission to view these leads.';

    } else if (error.status === 404) {

      this.errorMessage =
        'Requested resource was not found.';

    } else if (error.status === 0) {

      this.errorMessage =
        'Cannot connect to the server. Please check your backend.';

    } else {

      this.errorMessage =
        error.error?.message ||
        'Unable to load dashboard data. Please try again.';

    }

    console.error(
      'Dashboard API Error:',
      error
    );

  }

  // ==========================================
  // NORMALIZE STATUS
  // ==========================================

  private normalizedStatus(
    status: string | null | undefined
  ): string {

    return (status ?? '')
      .trim()
      .toUpperCase();

  }

  // ==========================================
  // CALCULATE DASHBOARD STATISTICS
  // ==========================================

  private calculateStats(): void {

    const newCount = this.leads.filter(
      lead =>
        this.normalizedStatus(lead.status) === 'NEW'
    ).length;

    const activeCount = this.leads.filter(
      lead =>
        this.activeStatuses.includes(
          this.normalizedStatus(lead.status)
        )
    ).length;

    const wonCount = this.leads.filter(
      lead =>
        this.normalizedStatus(lead.status) === 'WON'
    ).length;

    const lostCount = this.leads.filter(
      lead =>
        this.normalizedStatus(lead.status) === 'LOST'
    ).length;

    this.stats = [

      {
        title: 'Total Leads',
        value: this.leads.length,
        icon: 'users',
        description: 'All assigned leads',
        filter: 'ALL',
        color: 'blue'
      },

      {
        title: 'New Leads',
        value: newCount,
        icon: 'user-plus',
        description: 'Awaiting first contact',
        filter: 'NEW',
        color: 'violet'
      },

      {
        title: 'Active Leads',
        value: activeCount,
        icon: 'trending-up',
        description: 'Currently in progress',
        filter: 'ACTIVE',
        color: 'orange'
      },

      {
        title: 'Won Leads',
        value: wonCount,
        icon: 'trophy',
        description: 'Successfully closed',
        filter: 'WON',
        color: 'green'
      },

      {
        title: 'Lost Leads',
        value: lostCount,
        icon: 'circle-x',
        description: 'Not converted',
        filter: 'LOST',
        color: 'red'
      }

    ];

  }

  // ==========================================
  // PRODUCT SUMMARY
  // ==========================================

  private calculateProductSummary(): void {

    const counts = new Map<string, number>();

    this.leads.forEach(lead => {

      const product =
        lead.product || 'NOT_SPECIFIED';

      counts.set(
        product,
        (counts.get(product) ?? 0) + 1
      );

    });

    this.productSummaries =

      Array.from(counts.entries())

        .map(([product, count]) => ({

          name:
            product === 'NOT_SPECIFIED'
              ? 'Not specified'
              : this.productLabels[
                  product as LoanProductType
                ] ?? product,

          count,

          percentage: this.leads.length
            ? Math.round(
                (count / this.leads.length) * 100
              )
            : 0

        }))

        .sort((a, b) => b.count - a.count);

  }

  // ==========================================
  // FILTER LEADS
  // ==========================================

  selectFilter(filter: LeadFilter): void {

    this.selectedFilter = filter;

    this.currentPage = 1;

  }

  get filteredLeads(): Lead[] {

    if (this.selectedFilter === 'ALL') {
      return this.sortedLeads;
    }

    return this.sortedLeads.filter(lead => {

      const status =
        this.normalizedStatus(lead.status);

      if (this.selectedFilter === 'ACTIVE') {

        return this.activeStatuses.includes(status);

      }

      return status === this.selectedFilter;

    });

  }

  // ==========================================
  // PAGINATION
  // ==========================================

  get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(
        this.filteredLeads.length /
        this.dashboardPageSize
      )
    );

  }

  get paginatedLeads(): Lead[] {

    const startIndex =
      (this.currentPage - 1) *
      this.dashboardPageSize;

    return this.filteredLeads.slice(
      startIndex,
      startIndex + this.dashboardPageSize
    );

  }

  get startRecord(): number {

    return this.filteredLeads.length === 0
      ? 0
      : (this.currentPage - 1) *
        this.dashboardPageSize + 1;

  }

  get endRecord(): number {

    return Math.min(
      this.currentPage * this.dashboardPageSize,
      this.filteredLeads.length
    );

  }

  previousPage(): void {

    if (this.currentPage > 1) {
      this.currentPage--;
    }

  }

  nextPage(): void {

    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }

  }

  // ==========================================
  // SORT LEADS BY CREATED DATE
  // ==========================================

  get sortedLeads(): Lead[] {

    return [...this.leads].sort((a, b) => {

      const dateA = a.createdAt
        ? new Date(a.createdAt).getTime()
        : 0;

      const dateB = b.createdAt
        ? new Date(b.createdAt).getTime()
        : 0;

      return dateB - dateA;

    });

  }

  // ==========================================
  // RECENT LEADS
  // ==========================================

  get recentLeads(): Lead[] {

    return this.sortedLeads.slice(0, 5);

  }

  // ==========================================
  // WON COUNT
  // ==========================================

  get wonCount(): number {

    return this.leads.filter(
      lead =>
        this.normalizedStatus(lead.status) === 'WON'
    ).length;

  }

  // ==========================================
  // CONVERSION RATE
  // ==========================================

  get conversionRate(): number {

    if (this.leads.length === 0) {
      return 0;
    }

    return Math.round(
      (this.wonCount / this.leads.length) * 100
    );

  }

  // ==========================================
  // FILTER TITLE
  // ==========================================

  get selectedFilterTitle(): string {

    const titles: Record<LeadFilter, string> = {

      ALL: this.isAdminViewingSalesUser
        ? 'All Assigned Leads'
        : 'All My Leads',

      NEW: 'New Leads',

      ACTIVE: 'Active Leads',

      WON: 'Won Leads',

      LOST: 'Lost Leads'

    };

    return titles[this.selectedFilter];

  }

  // ==========================================
  // STAT CARD CLICK
  // ==========================================

  onStatClick(filter: LeadFilter): void {

    if (this.salesUserId !== null) {

      this.router.navigate(
        ['/sales-user-leads', this.salesUserId],
        {
          queryParams: {
            status:
              filter === 'ALL' ? null : filter
          }
        }
      );

    } else {

      this.router.navigate(
        ['/my-leads'],
        {
          queryParams: {
            status:
              filter === 'ALL' ? null : filter
          }
        }
      );

    }

  }

  // ==========================================
  // LEAD FULL NAME
  // ==========================================

  getFullName(lead: Lead): string {

    return (
      `${lead.firstName ?? ''} ${lead.lastName ?? ''}`
    ).trim() || 'Unnamed Lead';

  }

  // ==========================================
  // LEAD INITIALS
  // ==========================================

  getInitials(lead: Lead): string {

    const first =
      (lead.firstName ?? '').trim().charAt(0);

    const last =
      (lead.lastName ?? '').trim().charAt(0);

    return (first + last).toUpperCase() || 'L';

  }

  // ==========================================
  // STATUS CSS CLASS
  // ==========================================

  getStatusClass(status: string): string {

    return this.normalizedStatus(status)
      .toLowerCase()
      .replace(/_/g, '-');

  }

  // ==========================================
  // STATUS LABEL
  // ==========================================

  getStatusLabel(status: string): string {

    return this.normalizedStatus(status)
      .replace(/_/g, ' ') || 'Unknown';

  }

  // ==========================================
  // PRODUCT LABEL
  // ==========================================

  getProductLabel(
    product: LoanProductType | null | undefined
  ): string {

    if (!product) {
      return 'Not specified';
    }

    return this.productLabels[product] || product;

  }

  // ==========================================
  // FORMAT DATE
  // ==========================================

  formatDate(
    date: string | null | undefined
  ): string {

    if (!date) {
      return '—';
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return '—';
    }

    return parsedDate.toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }
    );

  }

  // ==========================================
  // ROLE CHECK
  // ==========================================

  isTeamLeadOrAdmin(): boolean {

    const role = (

      localStorage.getItem('crm_role') ||
      localStorage.getItem('userRole') ||
      localStorage.getItem('role') ||
      ''

    ).toUpperCase();

    return [
      'TEAM_LEAD',
      'ADMIN',
      'MANAGER'
    ].includes(role);

  }

  // ==========================================
  // VIEW FULL USER PROFILE
  // ==========================================

  viewFullProfile(): void {

    if (this.salesUserId) {

      this.router.navigate([
        '/users',
        this.salesUserId,
        'profile'
      ]);

    }

  }

  // ==========================================
  // OPEN MY LEADS
  // ==========================================

  openMyLeads(): void {

    if (this.salesUserId !== null) {

      this.router.navigate([
        '/sales-user-leads',
        this.salesUserId
      ]);

    } else {

      this.router.navigate(['/my-leads']);

    }

  }

  // ==========================================
  // OPEN LEAD PROFILE
  // ==========================================

  openLead(leadId: number): void {

    if (this.salesUserId !== null) {

      this.router.navigate(
        ['/leads', leadId],
        {
          state: {

            backUrl: [
              '/sales-user-leads',
              this.salesUserId
            ],

            backLabel: 'Back to Assigned Leads',

            salesUserId: this.salesUserId

          }
        }
      );

    } else {

      this.router.navigate(
        ['/my-leads', leadId],
        {
          state: {

            backUrl: ['/my-leads'],

            backLabel: 'Back to My Leads'

          }
        }
      );

    }

  }

  // ==========================================
  // BACK TO SALES USERS
  // ==========================================

  backToSalesUsers(): void {

    const role = (

      localStorage.getItem('crm_role') ||
      localStorage.getItem('userRole') ||
      localStorage.getItem('role') ||
      ''

    ).toUpperCase();

    if (role === 'TEAM_LEAD') {

      this.router.navigate([
        '/team-lead-dashboard'
      ]);

    } else if (role === 'MANAGER') {

      this.router.navigate([
        '/manager-dashboard'
      ]);

    } else {

      this.router.navigate([
        '/sales-users'
      ]);

    }

  }

}
