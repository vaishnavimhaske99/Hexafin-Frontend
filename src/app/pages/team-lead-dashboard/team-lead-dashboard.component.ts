
import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { EMPTY } from 'rxjs';

import {
  catchError,
  expand,
  finalize,
  map,
  reduce
} from 'rxjs/operators';

import {
  LeadService,
  Lead
} from '../../services/lead.service';

// ======================================================
// INTERFACES
// ======================================================

interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile?: string;
  role: string;
  status?: string;
  reportsToId?: number;
  reportsToName?: string;
}

interface WeeklyPerformance {
  day: string;
  leads: number;
  won: number;
  leadsPercent: number;
  wonPercent: number;
}

type LeadFilter =
  | 'ALL'
  | 'NEW'
  | 'ACTIVE'
  | 'WON'
  | 'LOST'
  | 'MY'
  | 'ASSIGNED'
  | 'UNASSIGNED';

type PeriodType =
  | 'TODAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'THIS_YEAR';

// ======================================================
// COMPONENT
// ======================================================

@Component({
  selector: 'app-team-lead-dashboard',
  templateUrl: './team-lead-dashboard.component.html',
  styleUrls: ['./team-lead-dashboard.component.css']
})
export class TeamLeadDashboardComponent implements OnInit {

  // ====================================================
  // API URLS
  // ====================================================

  private readonly usersUrl =
    'https://api.hexafin.cloud/api/users';

  private readonly leadsUrl =
    'https://api.hexafin.cloud/api/leads';

  // ====================================================
  // LOADING AND MESSAGES
  // ====================================================

  isLoading = false;
  leadsLoading = false;
  assignLoading = false;

  successMessage = '';
  errorMessage = '';

  // ====================================================
  // USER INFORMATION
  // ====================================================

  currentUserName = 'Team Leader';
  currentUserId: number | null = null;

  mySalesTeam: UserDto[] = [];
  teamLeads: Lead[] = [];

  teamEnquiriesCount = 0;

  // ====================================================
  // DASHBOARD STATE
  // ====================================================

  selectedFilter: LeadFilter = 'ALL';
  selectedPeriod: PeriodType = 'THIS_MONTH';

  searchText = '';

  // ====================================================
  // INITIALIZATION
  // ====================================================

  constructor(
    private http: HttpClient,
    private router: Router,
    private leadService: LeadService
  ) {}

  ngOnInit(): void {

    const storedUserId =
      localStorage.getItem('userId');

    const storedUserName =
      localStorage.getItem('userName');

    if (storedUserName) {
      this.currentUserName = storedUserName;
    }

    if (!storedUserId || isNaN(Number(storedUserId))) {

      this.errorMessage =
        'User session not found. Please login again.';

      return;
    }

    this.currentUserId = Number(storedUserId);

    this.loadDashboard();
  }

  // ====================================================
  // HTTP HEADERS
  // ====================================================

  private getHeaders(): HttpHeaders {

    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt');

    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    if (token) {
      headers = headers.set(
        'Authorization',
        `Bearer ${token}`
      );
    }

    return headers;
  }

  // ====================================================
  // LOAD DASHBOARD
  // ====================================================

  loadDashboard(): void {

    if (!this.currentUserId) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<any>(
      `${this.usersUrl}/reports-to/${this.currentUserId}`,
      { headers: this.getHeaders() }
    ).pipe(

      map(response => this.extractUsers(response)),

      catchError(error => {

        console.error(
          'Error loading team members:',
          error
        );

        this.errorMessage =
          error?.error?.message ||
          'Unable to load your team members.';

        this.mySalesTeam = [];

        return EMPTY;
      }),

      finalize(() => {
        this.isLoading = false;
      })

    ).subscribe(users => {

      this.mySalesTeam = users.filter(user => {

        const role =
          (user.role || '').toUpperCase();

        const isSales =
          role === 'SALES';

        const isDirectMember =
          Number(user.reportsToId) ===
          Number(this.currentUserId);

        const isActive =
          !user.status ||
          user.status.toUpperCase() === 'ACTIVE';

        return isSales && isDirectMember && isActive;
      });

      this.loadLeads();
    });
  }

  // ====================================================
  // EXTRACT USERS
  // ====================================================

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

  // ====================================================
  // LOAD ALL TEAM LEADS - ALL PAGES
  // ====================================================

  loadLeads(): void {

    this.leadsLoading = true;

    this.teamLeads = [];
    this.teamEnquiriesCount = 0;

    this.leadService.getTeamLeadsPage(0, 100).pipe(

      // Fetch next page until all pages are loaded.
      expand((response: any) => {

        const currentPage =
          Number(response?.number ?? 0);

        const totalPages =
          Number(response?.totalPages ?? 1);

        const nextPage = currentPage + 1;

        if (nextPage < totalPages) {

          return this.leadService.getTeamLeadsPage(
            nextPage,
            100
          );

        }

        return EMPTY;
      }),

      // Combine all pages into one collection.
      reduce(
        (result: any, response: any) => {

          result.content.push(
            ...(response?.content || [])
          );

          result.totalElements =
            response?.totalElements ??
            result.content.length;

          result.totalPages =
            response?.totalPages ?? 1;

          return result;
        },
        {
          content: [],
          totalElements: 0,
          totalPages: 0
        }
      ),

      catchError(error => {

        console.error(
          'Error loading all team enquiries:',
          error
        );

        this.errorMessage =
          error?.error?.message ||
          'Unable to load team enquiries.';

        this.teamLeads = [];
        this.teamEnquiriesCount = 0;

        return EMPTY;
      }),

      finalize(() => {
        this.leadsLoading = false;
      })

    ).subscribe((response: any) => {

      const leads: Lead[] =
        response?.content || [];

      const allowedUserIds = new Set<number>();

      if (this.currentUserId) {
        allowedUserIds.add(Number(this.currentUserId));
      }

      this.mySalesTeam.forEach(member => {
        allowedUserIds.add(Number(member.id));
      });

      // Keep only Team Lead's own enquiries,
      // direct Sales Team enquiries and unassigned enquiries.
      this.teamLeads = leads.filter((lead: any) => {

        const assignedId =
          this.getAssignedUserId(lead);

        if (assignedId === null) {
          return true;
        }

        return allowedUserIds.has(assignedId);
      });

      // Count all fetched records in the Team Lead scope.
      this.teamEnquiriesCount =
        this.teamLeads.length;

      console.log('Team members:', this.mySalesTeam.length);
      console.log('All API records:', leads.length);
      console.log('Team enquiries:', this.teamEnquiriesCount);

      console.log('Dashboard counts:', this.stats);
    });
  }

  // ====================================================
  // ASSIGNMENT HELPERS
  // ====================================================

  private getAssignedUserId(lead: any): number | null {

    const value =
      lead?.assignedToId ??
      lead?.assignedUserId ??
      lead?.assignedTo?.id ??
      lead?.assignedUser?.id ??
      null;

    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return null;
    }

    const id = Number(value);

    return Number.isFinite(id) && id > 0
      ? id
      : null;
  }

  private isUnassigned(lead: any): boolean {

    const assignedId =
      this.getAssignedUserId(lead);

    const assignedName =
      String(
        lead?.assignedToName ||
        lead?.assignedUserName ||
        lead?.assignedTo?.name ||
        ''
      ).trim();

    return assignedId === null && !assignedName;
  }

  private isAssignedToMe(lead: any): boolean {

    const assignedId =
      this.getAssignedUserId(lead);

    return (
      assignedId !== null &&
      assignedId === Number(this.currentUserId)
    );
  }

  private isAssignedToSalesTeam(lead: any): boolean {

    const assignedId =
      this.getAssignedUserId(lead);

    if (assignedId !== null) {

      return this.mySalesTeam.some(
        member => Number(member.id) === assignedId
      );
    }

    // Fallback when API returns assigned name but no ID.
    const assignedName =
      String(
        lead?.assignedToName ||
        lead?.assignedUserName ||
        ''
      ).trim();

    return !!assignedName &&
      !this.isAssignedToMe(lead);
  }

  // ====================================================
  // PERIOD FILTER
  // ====================================================

  private getPeriodStartDate(): Date {

    const now = new Date();
    const start = new Date(now);

    switch (this.selectedPeriod) {

      case 'TODAY':

        start.setHours(0, 0, 0, 0);
        break;

      case 'THIS_WEEK': {

        const day = now.getDay();

        const difference =
          day === 0 ? 6 : day - 1;

        start.setDate(
          now.getDate() - difference
        );

        start.setHours(0, 0, 0, 0);

        break;
      }

      case 'THIS_MONTH':

        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        break;

      case 'THIS_YEAR':

        start.setMonth(0, 1);
        start.setHours(0, 0, 0, 0);
        break;
    }

    return start;
  }

  private getPeriodLeads(): Lead[] {

    const startDate =
      this.getPeriodStartDate();

    const now = new Date();

    return this.teamLeads.filter((lead: any) => {

      if (!lead.createdAt) {
        return false;
      }

      const createdDate =
        new Date(lead.createdAt);

      return (
        !isNaN(createdDate.getTime()) &&
        createdDate >= startDate &&
        createdDate <= now
      );
    });
  }

  onPeriodChange(): void {
    // Period-dependent statistics recalculate automatically.
  }

  // ====================================================
  // DASHBOARD STATISTICS
  // ====================================================

  get stats() {

    const allLeads = this.teamLeads;

    const periodLeads =
      this.getPeriodLeads();

    const myEnquiries =
      allLeads.filter(
        lead => this.isAssignedToMe(lead)
      );

    const assignedEnquiries =
      allLeads.filter(
        lead => this.isAssignedToSalesTeam(lead)
      );

    const unassignedEnquiries =
      allLeads.filter(
        lead => this.isUnassigned(lead)
      );

    // New card shows all NEW enquiries, not only selected period.
    const newLeads =
      allLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'NEW'
      );

    const periodNewLeads =
      periodLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'NEW'
      );

    const wonLeads =
      periodLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'WON'
      );

    const lostLeads =
      periodLeads.filter(
        lead =>
          this.normalizeStatus(lead.status) === 'LOST'
      );

    const activeLeads =
      periodLeads.filter(
        lead => this.isActiveStatus(lead.status)
      );

    const conversionRate =
      periodLeads.length > 0
        ? Math.round(
            (wonLeads.length / periodLeads.length) * 100
          )
        : 0;

    return {

      teamEnquiries: this.teamEnquiriesCount,

      totalLeads: allLeads.length,

      myEnquiries: myEnquiries.length,

      assignedEnquiries: assignedEnquiries.length,

      unassignedEnquiries: unassignedEnquiries.length,

      newLeads: newLeads.length,

      periodNewLeads: periodNewLeads.length,

      wonLeads: wonLeads.length,

      lostLeads: lostLeads.length,

      activeLeads: activeLeads.length,

      conversionRate,

      totalSales: this.mySalesTeam.length
    };
  }

  // ====================================================
  // STATUS HELPERS
  // ====================================================

  normalizeStatus(status: any): string {

    return String(status || 'NEW')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
  }

  isActiveStatus(status: any): boolean {

    const normalized =
      this.normalizeStatus(status);

    return [
      'CONTACTED',
      'QUALIFIED',
      'FOLLOW_UP',
      'PROPOSAL'
    ].includes(normalized);
  }

  // ====================================================
  // WEEKLY PERFORMANCE
  // ====================================================

  get weeklyPerformance(): WeeklyPerformance[] {

    const result: WeeklyPerformance[] = [];

    const today = new Date();

    const dayNames = [
      'Sun',
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat'
    ];

    const dailyData: {
      day: string;
      leads: number;
      won: number;
    }[] = [];

    for (let i = 6; i >= 0; i--) {

      const date = new Date(today);

      date.setDate(today.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const dayLeads =
        this.teamLeads.filter((lead: any) => {

          if (!lead.createdAt) {
            return false;
          }

          const createdDate =
            new Date(lead.createdAt);

          return (
            createdDate >= date &&
            createdDate < nextDate
          );
        });

      const wonCount =
        dayLeads.filter(
          lead =>
            this.normalizeStatus(lead.status) === 'WON'
        ).length;

      dailyData.push({
        day: dayNames[date.getDay()],
        leads: dayLeads.length,
        won: wonCount
      });
    }

    const maxValue = Math.max(
      1,
      ...dailyData.map(item => item.leads)
    );

    dailyData.forEach(item => {

      result.push({

        day: item.day,

        leads: item.leads,

        won: item.won,

        leadsPercent:
          Math.round(
            (item.leads / maxValue) * 100
          ),

        wonPercent:
          Math.round(
            (item.won / maxValue) * 100
          )
      });
    });

    return result;
  }

  // ====================================================
  // FILTERED LEADS - DASHBOARD PREVIEW
  // ====================================================

  get filteredLeads(): Lead[] {

    let result = [...this.teamLeads];

    switch (this.selectedFilter) {

      case 'NEW':

        result = result.filter(
          lead =>
            this.normalizeStatus(lead.status) === 'NEW'
        );

        break;

      case 'ACTIVE':

        result = result.filter(
          lead => this.isActiveStatus(lead.status)
        );

        break;

      case 'WON':

        result = result.filter(
          lead =>
            this.normalizeStatus(lead.status) === 'WON'
        );

        break;

      case 'LOST':

        result = result.filter(
          lead =>
            this.normalizeStatus(lead.status) === 'LOST'
        );

        break;

      case 'MY':

        result = result.filter(
          lead => this.isAssignedToMe(lead)
        );

        break;

      case 'ASSIGNED':

        result = result.filter(
          lead => this.isAssignedToSalesTeam(lead)
        );

        break;

      case 'UNASSIGNED':

        result = result.filter(
          lead => this.isUnassigned(lead)
        );

        break;

      case 'ALL':
      default:
        break;
    }

    const search =
      this.searchText.trim().toLowerCase();

    if (search) {

      result = result.filter((lead: any) => {

        const fullName =
          this.getFullName(lead).toLowerCase();

        const email =
          String(lead.email || '').toLowerCase();

        const company =
          String(lead.companyName || '').toLowerCase();

        const product =
          String(lead.product || '').toLowerCase();

        const assigned =
          this.getAssignedName(lead).toLowerCase();

        const phone =
          String(
            lead.phone ||
            lead.mobile ||
            ''
          ).toLowerCase();

        const id =
          String(lead.id || '').toLowerCase();

        return (
          fullName.includes(search) ||
          email.includes(search) ||
          company.includes(search) ||
          product.includes(search) ||
          assigned.includes(search) ||
          phone.includes(search) ||
          id.includes(search)
        );
      });
    }

    return result;
  }

  // ====================================================
  // DASHBOARD FILTER BUTTONS
  // ====================================================

  selectFilter(filter: LeadFilter): void {

    this.selectedFilter = filter;
    this.searchText = '';
  }

  // ====================================================
  // ROUTING - EXISTING COMPONENTS
  // ====================================================

  // Team Enquiries page
  openTeamEnquiries(): void {

    this.router.navigate([
      '/team-enquiries'
    ]);
  }

  // New Enquiries page
  openNewEnquiries(): void {

    this.router.navigate(
      ['/team-enquiries'],
      {
        queryParams: {
          status: 'NEW'
        }
      }
    );
  }

  // Separate existing enquiry components
  openLeadsList(filter: LeadFilter): void {

    switch (filter) {

      case 'MY':

        this.router.navigate([
          '/team-lead/my-enquiries'
        ]);

        break;

      case 'ASSIGNED':

        this.router.navigate([
          '/leads/assigned'
        ]);

        break;

      case 'UNASSIGNED':

        this.router.navigate([
          '/leads/unassigned'
        ]);

        break;

      case 'ALL':

        this.router.navigate([
          '/leads/all'
        ]);

        break;

      case 'NEW':

        this.openNewEnquiries();

        break;

      case 'WON':

      case 'LOST':

      case 'ACTIVE':

        this.router.navigate(
          ['/leads/all'],
          {
            queryParams: {
              status: filter
            }
          }
        );

        break;

      default:

        this.openTeamEnquiries();
    }
  }

  // My Sales Team page
  openTeamList(): void {

    this.router.navigate([
      '/my-sales-team'
    ]);
  }

  // My Organization page
  openMyOrganization(): void {

    this.router.navigate([
      '/my-organization'
    ]);
  }

  // User profile
  openUserProfile(userId: number): void {

    this.router.navigate([
      '/users',
      userId,
      'profile'
    ]);
  }

  // Lead profile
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

  // ====================================================
  // ASSIGN LEAD TO SALES USER
  // ====================================================

  onAssignSelection(
    leadId: number,
    event: Event
  ): void {

    const selectElement =
      event.target as HTMLSelectElement;

    const userId =
      Number(selectElement.value);

    if (!userId || !this.currentUserId) {
      return;
    }

    const selectedMember =
      this.mySalesTeam.find(
        member => Number(member.id) === userId
      );

    if (!selectedMember) {

      this.errorMessage =
        'Please select a valid Sales User.';

      return;
    }

    this.assignLoading = true;

    this.successMessage = '';
    this.errorMessage = '';

    this.http.put(
      `${this.leadsUrl}/${leadId}/assign/${userId}`,
      {},
      {
        headers: this.getHeaders()
      }
    ).pipe(

      catchError(error => {

        console.error(
          'Lead assignment error:',
          error
        );

        this.errorMessage =
          error?.error?.message ||
          'Unable to assign enquiry. Please try again.';

        return EMPTY;
      }),

      finalize(() => {
        this.assignLoading = false;
      })

    ).subscribe(() => {

      this.successMessage =
        `Enquiry successfully assigned to ${this.getUserFullName(selectedMember)}.`;

      this.loadLeads();
    });
  }

  // ====================================================
  // LEAD HELPERS
  // ====================================================

  getFullName(lead: any): string {

    if (!lead) {
      return 'Unknown Customer';
    }

    const firstName =
      String(lead.firstName || '').trim();

    const lastName =
      String(lead.lastName || '').trim();

    const fullName =
      `${firstName} ${lastName}`.trim();

    return (
      fullName ||
      lead.name ||
      lead.customerName ||
      'Unknown Customer'
    );
  }

  getInitials(lead: any): string {

    const name = this.getFullName(lead);

    if (name === 'Unknown Customer') {
      return 'NA';
    }

    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) =>
        part.charAt(0).toUpperCase()
      )
      .join('');
  }

  getStatusClass(status: any): string {

    const normalized =
      this.normalizeStatus(status).toLowerCase();

    return normalized.replace(/_/g, '-');
  }

  getAssignedName(lead: any): string {

    if (!lead) {
      return 'Unassigned';
    }

    if (lead.assignedToName) {
      return lead.assignedToName;
    }

    if (lead.assignedUserName) {
      return lead.assignedUserName;
    }

    const assignedId =
      this.getAssignedUserId(lead);

    if (assignedId === null) {
      return 'Unassigned';
    }

    if (
      assignedId === Number(this.currentUserId)
    ) {
      return this.currentUserName;
    }

    const member = this.mySalesTeam.find(
      user => Number(user.id) === assignedId
    );

    if (member) {
      return this.getUserFullName(member);
    }

    return 'Assigned';
  }

  // ====================================================
  // USER HELPERS
  // ====================================================

  getUserFullName(user: UserDto): string {

    if (!user) {
      return 'Unknown User';
    }

    const firstName =
      String(user.firstName || '').trim();

    const lastName =
      String(user.lastName || '').trim();

    return (
      `${firstName} ${lastName}`.trim() ||
      user.email ||
      'Unknown User'
    );
  }

  memberInitials(user: UserDto): string {

    const name =
      this.getUserFullName(user);

    if (name === 'Unknown User') {
      return 'NA';
    }

    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part =>
        part.charAt(0).toUpperCase()
      )
      .join('');
  }

  // ====================================================
  // REFRESH DASHBOARD
  // ====================================================

  refreshDashboard(): void {

    this.successMessage = '';
    this.errorMessage = '';

    this.loadDashboard();
  }

}
