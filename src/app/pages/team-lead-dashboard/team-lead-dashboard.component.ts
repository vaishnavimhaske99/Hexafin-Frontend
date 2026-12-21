import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

import { EMPTY } from 'rxjs';
import { catchError, expand, finalize, toArray } from 'rxjs/operators';

import { LeadService, Lead } from '../../services/lead.service';

// ==========================================
// USER INTERFACE
// ==========================================

interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile?: string;
  role: string;
  status?: string;
  reportsToId: number | null;
  reportsToName?: string | null;
}

// ==========================================
// WEEKLY PERFORMANCE
// ==========================================

interface WeeklyPerformance {
  day: string;
  leads: number;
  won: number;
  leadsPercent: number;
  wonPercent: number;
}

// ==========================================
// FILTER AND VIEW TYPES
// ==========================================

type LeadFilter = 'ALL' | 'NEW' | 'ACTIVE' | 'WON' | 'LOST';

type ViewMode = 'DASHBOARD' | 'TEAM' | 'LEADS';

// ==========================================
// COMPONENT
// ==========================================

@Component({
  selector: 'app-team-lead-dashboard',
  templateUrl: './team-lead-dashboard.component.html',
  styleUrls: ['./team-lead-dashboard.component.css']
})
export class TeamLeadDashboardComponent implements OnInit {

  // ==========================================
  // LOADING AND MESSAGES
  // ==========================================

  isLoading = false;
  assignLoading = false;

  errorMessage = '';
  successMessage = '';

  // ==========================================
  // CURRENT USER
  // ==========================================

  currentUserName = '';
  currentUserId: number | null = null;

  // ==========================================
  // DASHBOARD DATA
  // ==========================================

  mySalesTeam: UserDto[] = [];

  teamLeads: Lead[] = [];

  selectedFilter: LeadFilter = 'ALL';

  selectedView: ViewMode = 'DASHBOARD';

  searchText = '';

  selectedPeriod = 'THIS_MONTH';

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  stats = {
    totalSales: 0,
    totalLeads: 0,
    newLeads: 0,
    wonLeads: 0,
    activeLeads: 0,
    lostLeads: 0,
    conversionRate: 0
  };

  // ==========================================
  // API URLS
  // ==========================================

  private readonly usersUrl =
    'https://api.hexafin.cloud/api/users';

  private readonly leadsUrl =
    'https://api.hexafin.cloud/api/leads';

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor(
    private http: HttpClient,
    private router: Router,
    private leadService: LeadService
  ) {}

  // ==========================================
  // INITIALIZATION
  // ==========================================

  ngOnInit(): void {

    const id = localStorage.getItem('userId');

    this.currentUserId = id ? Number(id) : null;

    this.currentUserName =
      localStorage.getItem('userName') || 'Team Lead';

    if (
      !this.currentUserId ||
      Number.isNaN(this.currentUserId)
    ) {
      this.errorMessage =
        'Session expired. Please login again.';

      return;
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

    if (!this.currentUserId) {
      return;
    }

    this.isLoading = true;

    this.errorMessage = '';
    this.successMessage = '';

    this.http.get<any>(
      `${this.usersUrl}/reports-to/${this.currentUserId}`,
      {
        headers: this.getHeaders()
      }
    ).subscribe({

      next: (response) => {

        const users = this.extractUsers(response);

        // फक्त या Team Lead च्या Sales Users
        this.mySalesTeam = users.filter(
          user =>
            user.role?.toUpperCase() === 'SALES'
        );

        
       this.isLoading = false;

this.loadLeads();
      },

      error: (error) => {

        console.error(
          'Team loading error:',
          error
        );

        this.isLoading = false;

        this.errorMessage =
          error?.error?.message ||
          'Failed to load team members.';
      }

    });
  }

  // ==========================================
  // EXTRACT USERS FROM API RESPONSE
  // ==========================================

  private extractUsers(response: any): UserDto[] {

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

    return [];
  }

  // ==========================================
  // LOAD ALL TEAM LEADS WITH PAGINATION
  // ==========================================

loadLeads(): void {

  if (!this.currentUserId) {
    this.isLoading = false;
    return;
  }

 
  this.errorMessage = '';

  const pageSize = 100;
  const maxPages = 1000;

  console.log('Loading Team Leads API...');

  this.leadService.getTeamLeadsPage(0, pageSize).pipe(

    expand((page, index) => {

      // स्वतःच्या request क्रमांकावरून पुढील page ठरवा
      const nextPage = index + 1;

      console.log('Received page:', index);
      console.log('Backend page number:', page.number);
      console.log('Total pages:', page.totalPages);

      if (
        nextPage < page.totalPages &&
        nextPage < maxPages
      ) {

        console.log('Requesting page:', nextPage);

        return this.leadService.getTeamLeadsPage(
          nextPage,
          pageSize
        );
      }

      return EMPTY;
    }),

    toArray(),

  finalize(() => {
  console.log('Team Leads loading completed.');
})

  ).subscribe({

    next: (pages) => {

      const uniqueLeads = new Map<number, Lead>();

      pages.forEach(page => {

        if (Array.isArray(page.content)) {

          page.content.forEach(lead => {
            uniqueLeads.set(lead.id, lead);
          });

        }

      });

      this.teamLeads = Array.from(
        uniqueLeads.values()
      );

      this.calculateStats();

      console.log(
        'Total Team Leads Loaded:',
        this.teamLeads.length
      );

      console.log(
        'Total Pages Loaded:',
        pages.length
      );
    },

    error: (error) => {

      console.error(
        'Team leads loading error:',
        error
      );

      this.errorMessage =
        error?.error?.message ||
        'Failed to load team leads.';

      this.teamLeads = [];

      this.calculateStats();
    }

  });
}


  // ==========================================
  // CALCULATE DASHBOARD STATISTICS
  // ==========================================

  private calculateStats(): void {

    // Total Leads
    this.stats.totalLeads =
      this.teamLeads.length;

    // New Leads
    this.stats.newLeads =
      this.teamLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'NEW'
      ).length;

    // Won Leads
    this.stats.wonLeads =
      this.teamLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'WON'
      ).length;

    // Lost Leads
    this.stats.lostLeads =
      this.teamLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'LOST'
      ).length;

    // Active Leads
    this.stats.activeLeads =
      this.teamLeads.filter(
        lead =>
          this.isActiveStatus(lead.status)
      ).length;

    // Conversion Rate
    this.stats.conversionRate =
      this.stats.totalLeads > 0
        ? Number(
            (
              this.stats.wonLeads /
              this.stats.totalLeads *
              100
            ).toFixed(1)
          )
        : 0;
  }

  // ==========================================
  // NORMALIZE STATUS
  // ==========================================

  private normalizeStatus(status: string | null | undefined): string {

    return (status || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
  }

  // ==========================================
  // CHECK ACTIVE STATUS
  // ==========================================

  private isActiveStatus(status: string): boolean {

    const activeStatuses = [
      'CONTACTED',
      'QUALIFIED',
      'FOLLOW_UP',
      'FOLLOWUP',
      'PROPOSAL',
      'IN_PROGRESS',
      'ACTIVE',
      'INTERESTED',
      'NEGOTIATION'
    ];

    return activeStatuses.includes(
      this.normalizeStatus(status)
    );
  }

  // ==========================================
  // WEEKLY PERFORMANCE
  // ==========================================

  get weeklyPerformance(): WeeklyPerformance[] {

    const result: WeeklyPerformance[] = [];

    const today = new Date();

    for (let i = 6; i >= 0; i--) {

      const date = new Date(today);

      date.setDate(today.getDate() - i);

      const dayLeads = this.teamLeads.filter(lead => {

        if (!lead.createdAt) {
          return false;
        }

        const createdDate = new Date(lead.createdAt);

        return (
          !Number.isNaN(createdDate.getTime()) &&
          createdDate.toDateString() === date.toDateString()
        );
      });

      const leadsCount = dayLeads.length;

      const wonCount = dayLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'WON'
      ).length;

      result.push({

        day: date.toLocaleDateString('en-IN', {
          weekday: 'short'
        }),

        leads: leadsCount,

        won: wonCount,

        leadsPercent: Math.min(
          (leadsCount / 150) * 100,
          100
        ),

        wonPercent: Math.min(
          (wonCount / 150) * 100,
          100
        )

      });
    }

    return result;
  }

  // ==========================================
  // FILTERED LEADS
  // ==========================================

  get filteredLeads(): Lead[] {

    let result = [...this.teamLeads];

    // Status filter
    if (this.selectedFilter === 'ACTIVE') {

      result = result.filter(
        lead => this.isActiveStatus(lead.status)
      );

    } else if (this.selectedFilter !== 'ALL') {

      result = result.filter(
        lead =>
          this.normalizeStatus(lead.status) ===
          this.selectedFilter
      );
    }

    // Search filter
    const search =
      this.searchText.trim().toLowerCase();

    if (search) {

      result = result.filter(lead => {

        const fullName =
          this.getFullName(lead).toLowerCase();

        const email =
          (lead.email || '').toLowerCase();

        const company =
          (lead.companyName || '').toLowerCase();

        const product =
          (lead.product || '').toString().toLowerCase();

        return (
          fullName.includes(search) ||
          email.includes(search) ||
          company.includes(search) ||
          product.includes(search) ||
          String(lead.id).includes(search)
        );
      });
    }

    return result;
  }

  // ==========================================
  // VIEW NAVIGATION
  // ==========================================

  openTeamList(): void {

    this.selectedView = 'TEAM';
  }

  openLeadsList(filter: LeadFilter): void {

    this.selectedFilter = filter;

    this.selectedView = 'LEADS';
  }

  backToDashboard(): void {

    this.selectedView = 'DASHBOARD';

    this.selectedFilter = 'ALL';

    this.searchText = '';
  }

  selectFilter(filter: LeadFilter): void {

    this.selectedFilter = filter;
  }

  // ==========================================
  // ROUTING
  // ==========================================

  openMyOrganization(): void {

    this.router.navigate([
      '/my-organization'
    ]);
  }

  openUserProfile(userId: number): void {

    this.router.navigate([
      '/users',
      userId,
      'profile'
    ]);
  }

  openLeadProfile(leadId: number): void {

    this.router.navigate([
      '/leads',
      leadId
    ]);
  }

  openSalesUserDashboard(userId: number): void {

    this.router.navigate([
      '/sales-user-dashboard',
      userId
    ]);
  }

  openSalesUserLeads(userId: number): void {

    this.router.navigate([
      '/sales-user-leads',
      userId
    ]);
  }

  // ==========================================
  // ASSIGN / REASSIGN LEAD
  // ==========================================

  onAssignSelection(
    leadId: number,
    event: Event
  ): void {

    const select =
      event.target as HTMLSelectElement;

    const userId = Number(select.value);

    if (!userId || !this.currentUserId) {
      return;
    }

    this.assignLoading = true;

    this.successMessage = '';
    this.errorMessage = '';

    this.http.put<any>(
      `${this.leadsUrl}/${leadId}/assign/${userId}`,
      {},
      {
        headers: this.getHeaders()
      }
    ).subscribe({

      next: () => {

        this.assignLoading = false;

        this.successMessage =
          'Lead assigned to Sales User successfully!';

        // Assignment नंतर नवीन data load करा
        this.loadDashboard();

        setTimeout(() => {
          this.successMessage = '';
        }, 4000);
      },

      error: (error) => {

        this.assignLoading = false;

        console.error(
          'Lead assignment error:',
          error
        );

        this.errorMessage =
          error?.error?.message ||
          'Failed to assign lead.';

        setTimeout(() => {
          this.errorMessage = '';
        }, 4000);
      }

    });
  }

  // ==========================================
  // LEAD HELPERS
  // ==========================================

  getFullName(lead: Lead): string {

    return (
      `${lead.firstName || ''} ${lead.lastName || ''}`.trim()
      || 'Unnamed Lead'
    );
  }

  getInitials(lead: Lead): string {

    const first =
      (lead.firstName || '').trim().charAt(0);

    const last =
      (lead.lastName || '').trim().charAt(0);

    return (first + last).toUpperCase() || 'L';
  }

  getStatusClass(status: string): string {

    return (status || '')
      .toLowerCase()
      .replace(/_/g, '-');
  }

  getAssignedName(lead: Lead): string {

    if (!lead.assignedToId) {
      return 'Unassigned';
    }

    return (
      lead.assignedToName ||
      `User #${lead.assignedToId}`
    );
  }

  // ==========================================
  // TEAM MEMBER HELPERS
  // ==========================================

  memberInitials(user: UserDto): string {

    const first =
      (user.firstName || '').trim().charAt(0);

    const last =
      (user.lastName || '').trim().charAt(0);

    return (first + last).toUpperCase() || '?';
  }

  getUserFullName(user: UserDto): string {

    return (
      `${user.firstName || ''} ${user.lastName || ''}`.trim()
      || 'Unnamed User'
    );
  }

  // ==========================================
  // REFRESH DASHBOARD
  // ==========================================

  refreshDashboard(): void {

    this.loadDashboard();
  }

}