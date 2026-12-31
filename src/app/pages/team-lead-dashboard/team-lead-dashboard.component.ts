
import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { EMPTY } from 'rxjs';

import {
  catchError,
  finalize,
  map
} from 'rxjs/operators';

import {
  LeadService,
  Lead
} from '../../services/lead.service';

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

type LeadFilter =
  | 'ALL'
  | 'NEW'
  | 'ACTIVE'
  | 'WON'
  | 'LOST'
  | 'MY'
  | 'ASSIGNED'
  | 'UNASSIGNED';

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
  leadsLoading = false;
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

  // Total Team Enquiries from backend pagination
  teamEnquiriesCount = 0;

  selectedFilter: LeadFilter = 'ALL';
  selectedView: ViewMode = 'DASHBOARD';

  searchText = '';
  selectedPeriod = 'THIS_MONTH';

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
    private leadService: LeadService,
    private location: Location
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
  // LOAD TEAM LEADS
  // ==========================================

  loadTeamLeads(): void {

    this.leadService.getTeamLeadsPage(0, 100).subscribe({

      next: (response) => {
        this.teamLeads = response?.content || [];
        this.teamEnquiriesCount =
          response?.totalElements ?? 0;
      },

      error: (error) => {
        console.error(
          'Team Leader leads loading failed:',
          error
        );
      }

    });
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
    ).pipe(

      map(response => this.extractUsers(response)),

      catchError(error => {

        console.error('Team loading error:', error);

        this.mySalesTeam = [];
        this.teamLeads = [];
        this.teamEnquiriesCount = 0;

        this.errorMessage =
          error?.error?.message ||
          'Failed to load team members.';

        return EMPTY;
      }),

      finalize(() => {
        this.isLoading = false;
      })

    ).subscribe(users => {

      // Only logged-in Team Leader's direct SALES users
      this.mySalesTeam = users.filter(user =>
        user.role?.toUpperCase() === 'SALES' &&
        Number(user.reportsToId) === this.currentUserId
      );

      // Load enquiries after team members are loaded
      this.loadLeads();

    });
  }

  // ==========================================
  // EXTRACT USERS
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
  // LOAD ALL TEAM ENQUIRIES
  // ==========================================

  loadLeads(): void {

    if (!this.currentUserId) {
      this.leadsLoading = false;
      return;
    }

    this.leadsLoading = true;
    this.errorMessage = '';

    // Team Leader + direct Sales Users
    const allowedUserIds = new Set<number>([
      Number(this.currentUserId),
      ...this.mySalesTeam.map(user => Number(user.id))
    ]);

    this.leadService.getTeamLeadsPage(0, 100).pipe(

      catchError(error => {

        console.error(
          'Team enquiries loading error:',
          error
        );

        this.errorMessage =
          error?.error?.message ||
          'Failed to load team enquiries.';

        this.teamLeads = [];
        this.teamEnquiriesCount = 0;

        return EMPTY;
      }),

      finalize(() => {
        this.leadsLoading = false;
      })

    ).subscribe(response => {

      const leads: Lead[] = response?.content || [];

      // Backend pagination total
      this.teamEnquiriesCount =
        response?.totalElements ?? 0;

      // Team Leader + Sales Team + Unassigned enquiries
      this.teamLeads = leads.filter(lead => {

        // Keep unassigned enquiries
        if (lead.assignedToId == null) {
          return true;
        }

        // Keep enquiries assigned to allowed users
        return allowedUserIds.has(
          Number(lead.assignedToId)
        );

      });

      console.log('Team Leader ID:', this.currentUserId);
      console.log('Allowed User IDs:', [...allowedUserIds]);
      console.log('Team Sales Users:', this.mySalesTeam);
      console.log(
        'Team Enquiries Total:',
        this.teamEnquiriesCount
      );
      console.log(
        'Loaded Team Enquiries:',
        this.teamLeads.length
      );

      console.log(
        'My Enquiries:',
        this.teamLeads.filter(lead =>
          Number(lead.assignedToId) === Number(this.currentUserId)
        ).length
      );

      console.log(
        'Assigned Enquiries:',
        this.teamLeads.filter(lead =>
          lead.assignedToId != null &&
          Number(lead.assignedToId) !== Number(this.currentUserId)
        ).length
      );

      console.log(
        'Unassigned Enquiries:',
        this.teamLeads.filter(lead =>
          lead.assignedToId == null
        ).length
      );

    });
  }

  // ==========================================
  // PERIOD DATE FILTER
  // ==========================================

  private getPeriodLeads(): Lead[] {

    const now = new Date();
    const startDate = new Date(now);

    startDate.setHours(0, 0, 0, 0);

    switch (this.selectedPeriod) {

      case 'TODAY':
        break;

      case 'THIS_WEEK': {

        const day = startDate.getDay();

        const difference =
          day === 0 ? 6 : day - 1;

        startDate.setDate(
          startDate.getDate() - difference
        );

        break;
      }

      case 'THIS_MONTH':
        startDate.setDate(1);
        break;

      case 'THIS_YEAR':
        startDate.setMonth(0, 1);
        break;

      default:
        startDate.setDate(1);
    }

    return this.teamLeads.filter(lead => {

      if (!lead.createdAt) {
        return false;
      }

      const createdDate = new Date(lead.createdAt);

      if (Number.isNaN(createdDate.getTime())) {
        return false;
      }

      return (
        createdDate >= startDate &&
        createdDate <= now
      );

    });
  }

  // ==========================================
  // OPEN TEAM ENQUIRIES
  // ==========================================

  openTeamEnquiries(): void {

    this.router.navigate(['/team-enquiries']);

  }

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  get stats() {

    const allLeads = this.teamLeads;
    const periodLeads = this.getPeriodLeads();

    // Team Leader's own enquiries
    const myEnquiries = allLeads.filter(lead =>
      Number(lead.assignedToId) === Number(this.currentUserId)
    ).length;

    // Enquiries assigned to Sales Team
    const assignedEnquiries = allLeads.filter(lead =>
      lead.assignedToId != null &&
      Number(lead.assignedToId) !== Number(this.currentUserId)
    ).length;

    // Unassigned enquiries
    const unassignedEnquiries = allLeads.filter(lead =>
      lead.assignedToId == null
    ).length;

    const totalLeads = allLeads.length;

    const newLeads = periodLeads.filter(lead =>
      this.normalizeStatus(lead.status) === 'NEW'
    ).length;

    const wonLeads = periodLeads.filter(lead =>
      this.normalizeStatus(lead.status) === 'WON'
    ).length;

    const lostLeads = periodLeads.filter(lead =>
      this.normalizeStatus(lead.status) === 'LOST'
    ).length;

    const activeLeads = periodLeads.filter(lead =>
      this.isActiveStatus(lead.status)
    ).length;

    const conversionRate = periodLeads.length > 0
      ? Number(
          (wonLeads / periodLeads.length * 100).toFixed(1)
        )
      : 0;

    return {
      totalSales: this.mySalesTeam.length,
      totalLeads,
      myEnquiries,

      // Team Enquiries card count
      teamEnquiries: this.teamEnquiriesCount,

      assignedEnquiries,
      unassignedEnquiries,
      newLeads,
      wonLeads,
      activeLeads,
      lostLeads,
      conversionRate
    };
  }

  // ==========================================
  // NORMALIZE STATUS
  // ==========================================

  private normalizeStatus(
    status: string | null | undefined
  ): string {

    return (status || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
  }

  // ==========================================
  // CHECK ACTIVE STATUS
  // ==========================================

  private isActiveStatus(
    status: string | null | undefined
  ): boolean {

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

    const dailyData: {
      date: Date;
      leads: number;
      won: number;
    }[] = [];

    for (let i = 6; i >= 0; i--) {

      const date = new Date(today);

      date.setDate(today.getDate() - i);
      date.setHours(0, 0, 0, 0);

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

      dailyData.push({

        date,

        leads: dayLeads.length,

        won: dayLeads.filter(lead =>
          this.normalizeStatus(lead.status) === 'WON'
        ).length

      });

    }

    const maxLeads = Math.max(
      1,
      ...dailyData.map(day => day.leads)
    );

    const maxWon = Math.max(
      1,
      ...dailyData.map(day => day.won)
    );

    dailyData.forEach(day => {

      result.push({

        day: day.date.toLocaleDateString('en-IN', {
          weekday: 'short'
        }),

        leads: day.leads,
        won: day.won,

        leadsPercent:
          (day.leads / maxLeads) * 100,

        wonPercent:
          (day.won / maxWon) * 100

      });

    });

    return result;
  }

  // ==========================================
  // FILTERED LEADS
  // ==========================================

  get filteredLeads(): Lead[] {

    let result = [...this.teamLeads];

    switch (this.selectedFilter) {

      // Team Leader's own enquiries
      case 'MY':

        result = result.filter(lead =>
          Number(lead.assignedToId) === Number(this.currentUserId)
        );

        break;

      // Sales Team assigned enquiries
      case 'ASSIGNED':

        result = result.filter(lead =>
          lead.assignedToId != null &&
          Number(lead.assignedToId) !== Number(this.currentUserId)
        );

        break;

      // Unassigned enquiries
      case 'UNASSIGNED':

        result = result.filter(lead =>
          lead.assignedToId == null
        );

        break;

      // Active enquiries
      case 'ACTIVE':

        result = result.filter(lead =>
          this.isActiveStatus(lead.status)
        );

        break;

      // Status-based filters
      case 'NEW':
      case 'WON':
      case 'LOST':

        result = result.filter(lead =>
          this.normalizeStatus(lead.status) === this.selectedFilter
        );

        break;

      // All enquiries
      case 'ALL':
      default:
        break;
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

        const assignedName =
          this.getAssignedName(lead).toLowerCase();

        return (
          fullName.includes(search) ||
          email.includes(search) ||
          company.includes(search) ||
          product.includes(search) ||
          assignedName.includes(search) ||
          String(lead.id).includes(search)
        );

      });

    }

    return result;
  }

  // ==========================================
  // FILTERED TEAM MEMBERS
  // ==========================================

  get filteredTeamMembers(): UserDto[] {

    const search =
      this.searchText.trim().toLowerCase();

    if (!search) {
      return this.mySalesTeam;
    }

    return this.mySalesTeam.filter(user => {

      const fullName =
        this.getUserFullName(user).toLowerCase();

      const email =
        (user.email || '').toLowerCase();

      const mobile =
        (user.mobile || '').toLowerCase();

      return (
        fullName.includes(search) ||
        email.includes(search) ||
        mobile.includes(search) ||
        String(user.id).includes(search)
      );

    });
  }

  // ==========================================
  // VIEW NAVIGATION
  // ==========================================

  openTeamList(): void {

    this.router.navigate(['/my-sales-team']);

  }

  openLeadsList(filter: LeadFilter): void {

    this.selectedFilter = filter;
    this.searchText = '';
    this.selectedView = 'LEADS';

  }

  backToDashboard(): void {

    this.selectedView = 'DASHBOARD';
    this.selectedFilter = 'ALL';
    this.searchText = '';

  }

  selectFilter(filter: LeadFilter): void {

    this.selectedFilter = filter;
    this.searchText = '';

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

  goBack(): void {

    this.location.back();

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
    ).pipe(

      finalize(() => {
        this.assignLoading = false;
      })

    ).subscribe({

      next: () => {

        this.successMessage =
          'Enquiry assigned to Sales User successfully!';

        this.loadLeads();

      },

      error: (error) => {

        console.error('Lead assignment error:', error);

        this.errorMessage =
          error?.error?.message ||
          'Failed to assign enquiry.';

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

    if (lead.assignedToId == null) {
      return 'Unassigned';
    }

    return (
      lead.assignedToName ||
      `User #${lead.assignedToId}`
    );

  }

  openNewEnquiries(): void {
  this.router.navigate(['/leads'], {
    queryParams: { status: 'NEW' }
  });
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
