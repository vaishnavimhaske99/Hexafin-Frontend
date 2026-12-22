
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  HttpClient,
  HttpHeaders,
  HttpErrorResponse
} from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';

type ProfileTab = 'overview' | 'leads' | 'location';
type LeadFilter = 'ALL' | 'WON' | 'FOLLOW_UP' | 'OPEN';

interface UserProfile {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  role: string;
  status: string;
  reportsToId?: number | null;
  reportsToName?: string | null;
}

interface UserLocation {
  userId: number;
  userName: string;
  role: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  tracking: boolean;
  recordedAt: string;
}

interface Lead {
  id: number;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  status?: string;
  assignedToId?: number | null;
  updatedAt?: string;
}

interface LeadPageResponse {
  content?: Lead[];
  totalElements?: number;
  totalPages?: number;
  number?: number;
  size?: number;
}

interface ProfileLead {
  id: number;
  name: string;
  company: string;
  status: string;
  statusClass: string;
  updated: string;
  assignedToId?: number | null;
}

interface TeamMember {
  id: number;
  firstName: string;
  lastName: string;
  email?: string;
  mobile?: string;
  role: string;
  status?: string;
}

interface ConvertedCustomer {
  leadId: number;
  name: string;
  company: string;
  status: string;
  updated: string;
}

interface ProfileStat {
  label: string;
  value: number;
  icon: string;
  note: string;
}

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.css']
})
export class UserProfileComponent implements OnInit, OnDestroy {

  private readonly apiUrl = 'https://api.hexafin.cloud/api';
  private routeSubscription?: Subscription;

  activeTab: ProfileTab = 'overview';

  loading = true;
  leadsLoading = false;
  assigningLeadId: number | null = null;

  errorMessage = '';
  leadsErrorMessage = '';

  location: UserLocation | null = null;
  locationLoading = false;
  locationErrorMessage = '';

  // =========================================
  // STAT CARD FILTER
  // =========================================

  selectedLeadFilter: LeadFilter = 'ALL';
  showFilteredLeads = false;

  profile: UserProfile = {
    id: 0,
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    role: '',
    status: ''
  };

  stats: ProfileStat[] = [
    {
      label: 'Assigned Leads',
      value: 0,
      icon: 'users',
      note: 'Total assigned enquiries'
    },
    {
      label: 'Converted Customers',
      value: 0,
      icon: 'user-check',
      note: 'Successfully converted'
    },
    {
      label: 'Pending Follow-ups',
      value: 0,
      icon: 'clock',
      note: 'Require attention'
    },
    {
      label: 'Open Leads',
      value: 0,
      icon: 'activity',
      note: 'Currently in progress'
    }
  ];

  leads: ProfileLead[] = [];
  customers: ConvertedCustomer[] = [];

  teamMembers: TeamMember[] = [];
  salesUsers: TeamMember[] = [];

  totalAssignedLeads = 0;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient
  ) {}

  // =========================================
  // INITIALIZATION
  // =========================================

  ngOnInit(): void {

    this.routeSubscription = this.route.paramMap.subscribe(params => {

      const userIdParam = params.get('userId');

      this.resetProfileData();

      if (userIdParam) {

        const userId = Number(userIdParam);

        if (!Number.isInteger(userId) || userId <= 0) {
          this.loading = false;
          this.errorMessage = 'Invalid employee ID.';
          return;
        }

        this.loadSelectedUserProfile(userId);

      } else {

        this.loadMyProfile();

      }

    });

  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  // =========================================
  // RESET DATA
  // =========================================

  private resetProfileData(): void {

    this.loading = true;
    this.leadsLoading = false;

    this.errorMessage = '';
    this.leadsErrorMessage = '';

    this.location = null;
    this.locationLoading = false;
    this.locationErrorMessage = '';

    this.activeTab = 'overview';
    this.selectedLeadFilter = 'ALL';
    this.showFilteredLeads = false;

    this.profile = {
      id: 0,
      firstName: '',
      lastName: '',
      email: '',
      mobile: '',
      role: '',
      status: ''
    };

    this.leads = [];
    this.customers = [];
    this.teamMembers = [];
    this.salesUsers = [];

    this.totalAssignedLeads = 0;

    this.stats.forEach(stat => stat.value = 0);

  }

  // =========================================
  // AUTH HEADERS
  // =========================================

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

  // =========================================
  // LOGGED-IN ROLE
  // =========================================

  get loggedInRole(): string {

    return (
      localStorage.getItem('crm_role') ||
      localStorage.getItem('userRole') ||
      localStorage.getItem('role') ||
      ''
    ).toUpperCase();

  }

  get profileRole(): string {
    return (this.profile.role || '').toUpperCase();
  }

  get isSalesUser(): boolean {
    return this.profileRole === 'SALES';
  }

  get isTeamLead(): boolean {
    return this.profileRole === 'TEAM_LEAD';
  }

  get isManager(): boolean {
    return this.profileRole === 'MANAGER';
  }

  get isAdmin(): boolean {
    return this.profileRole === 'ADMIN';
  }

  get canViewTeam(): boolean {
    return this.isManager || this.isTeamLead;
  }

  get isTeamMemberSectionVisible(): boolean {
    return this.canViewTeam;
  }

  get canAssignLeads(): boolean {
    return this.loggedInRole === 'TEAM_LEAD' && this.isTeamLead;
  }

  get isOwnProfile(): boolean {

    const loggedInUserId = Number(
      localStorage.getItem('userId') ||
      localStorage.getItem('crmUserId') ||
      0
    );

    return loggedInUserId > 0 &&
      loggedInUserId === this.profile.id;

  }

  // =========================================
  // LOAD SELECTED PROFILE
  // =========================================

  loadSelectedUserProfile(userId: number): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<UserProfile>(
      `${this.apiUrl}/users/${userId}`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: profile => {

        this.profile = profile;
        this.loading = false;

        this.loadAssignedLeads();
        this.loadReportingTeam(profile);

      },

      error: (err: HttpErrorResponse) => {

        this.loading = false;

        this.errorMessage =
          err?.error?.message ||
          (err.status === 403
            ? 'You are not authorized to view this employee profile.'
            : 'Unable to load employee profile.');

      }

    });

  }

  // =========================================
  // LOAD MY PROFILE
  // =========================================

  loadMyProfile(): void {

    this.loading = true;
    this.errorMessage = '';

    this.http.get<UserProfile>(
      `${this.apiUrl}/users/me`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: profile => {

        this.profile = profile;
        this.loading = false;

        this.loadAssignedLeads();
        this.loadReportingTeam(profile);

      },

      error: (err: HttpErrorResponse) => {

        this.loading = false;

        this.errorMessage =
          err?.error?.message ||
          'Unable to load your profile.';

      }

    });

  }

  // =========================================
  // REPORTING TEAM
  // =========================================

  loadReportingTeam(profile: UserProfile): void {

    const role = (profile.role || '').toUpperCase();

    if (role !== 'TEAM_LEAD' && role !== 'MANAGER') {
      this.teamMembers = [];
      this.salesUsers = [];
      return;
    }

    this.loadSalesUsers(profile.id);

  }

  loadSalesUsers(supervisorId: number): void {

    this.http.get<TeamMember[]>(
      `${this.apiUrl}/users/reports-to/${supervisorId}`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: users => {

        this.teamMembers = (users || []).map(user => ({
          ...user,
          role: (user.role || '').toUpperCase()
        }));

        this.salesUsers = this.teamMembers.filter(
          user => user.role === 'SALES'
        );

      },

      error: () => {
        this.teamMembers = [];
        this.salesUsers = [];
      }

    });

  }

  // =========================================
  // TEAM MEMBER INITIALS
  // =========================================

  getMemberInitials(member: TeamMember): string {

    const first = (member.firstName || '').trim().charAt(0);
    const last = (member.lastName || '').trim().charAt(0);

    return (first + last).toUpperCase() || '?';

  }

  // =========================================
  // TEAM MEMBER PROFILE
  // =========================================

  openTeamMember(memberId: number): void {
    this.openTeamMemberProfile(memberId);
  }

  openTeamMemberProfile(memberId: number): void {

    if (!memberId || memberId <= 0) {
      return;
    }

    this.router.navigate(['/users', memberId, 'profile']);

  }

  // =========================================
  // LOAD USER LOCATION
  // =========================================

  loadUserLocation(): void {

    if (!this.profile.id) {
      this.locationErrorMessage = 'User profile not loaded.';
      return;
    }

    this.locationLoading = true;
    this.locationErrorMessage = '';
    this.location = null;

    this.http.get<UserLocation>(
      `${this.apiUrl}/locations/user/${this.profile.id}`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: response => {
        this.location = response;
        this.locationLoading = false;
      },

      error: (err: HttpErrorResponse) => {

        this.locationLoading = false;

        if (err.status === 404) {
          this.locationErrorMessage = 'Location not found for this user.';
        } else if (err.status === 403) {
          this.locationErrorMessage = 'You are not authorized to view this location.';
        } else {
          this.locationErrorMessage =
            err?.error?.message || 'Unable to load user location.';
        }

      }

    });

  }

  // =========================================
  // LOCATION DATE
  // =========================================

  formatRecordedAt(value: string | null | undefined): string {

    if (!value) {
      return '—';
    }

    const date = new Date(value);

    if (isNaN(date.getTime())) {
      return '—';
    }

    return date.toLocaleString('en-IN');

  }

  // =========================================
  // LOAD ASSIGNED LEADS
  // =========================================

  loadAssignedLeads(): void {

    if (!this.profile.id) {
      return;
    }

    this.leadsLoading = true;
    this.leadsErrorMessage = '';

    this.http.get<Lead[] | LeadPageResponse>(
      `${this.apiUrl}/leads/assigned-to/${this.profile.id}?page=0&size=100`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: response => {

        const leadList: Lead[] = Array.isArray(response)
          ? response
          : (response?.content || []);

        this.totalAssignedLeads = Array.isArray(response)
          ? leadList.length
          : (response.totalElements ?? leadList.length);

        this.leads = leadList.map(lead => {

          const status = (lead.status || '').toUpperCase();

          return {
            id: lead.id,

            name:
              `${lead.firstName || ''} ${lead.lastName || ''}`
                .trim() || 'Unnamed',

            company: lead.companyName || '—',

            status,

            statusClass: status
              .toLowerCase()
              .replace(/_/g, '-'),

            updated: lead.updatedAt
              ? new Date(lead.updatedAt).toLocaleDateString('en-IN')
              : '—',

            assignedToId: lead.assignedToId
          };

        });

        this.updateProfileStats();
        this.loadConvertedCustomers(leadList);

        this.leadsLoading = false;

      },

      error: (err: HttpErrorResponse) => {

        this.leadsLoading = false;

        this.leadsErrorMessage =
          err?.error?.message ||
          'Failed to load assigned enquiries.';

        this.leads = [];
        this.customers = [];

        this.totalAssignedLeads = 0;
        this.updateProfileStats();

      }

    });

  }

  // =========================================
  // PROFILE STATISTICS
  // =========================================

  updateProfileStats(): void {

    const won = this.leads.filter(
      lead => lead.status === 'WON'
    ).length;

    const followUps = this.leads.filter(
      lead => lead.status === 'FOLLOW_UP'
    ).length;

    const open = this.leads.filter(
      lead => !['WON', 'LOST'].includes(lead.status)
    ).length;

    this.stats[0].value = this.totalAssignedLeads;
    this.stats[1].value = won;
    this.stats[2].value = followUps;
    this.stats[3].value = open;

  }

  // =========================================
  // CONVERTED CUSTOMERS
  // =========================================

  loadConvertedCustomers(leadList: Lead[]): void {

    const wonLeads = leadList.filter(
      lead => (lead.status || '').toUpperCase() === 'WON'
    );

    this.customers = wonLeads.map(lead => ({

      leadId: lead.id,

      name:
        `${lead.firstName || ''} ${lead.lastName || ''}`
          .trim() || 'Unnamed',

      company: lead.companyName || '—',

      status: lead.status || 'WON',

      updated: lead.updatedAt
        ? new Date(lead.updatedAt).toLocaleDateString('en-IN')
        : '—'

    }));

  }

  // =========================================
  // CLICKABLE STAT CARDS
  // =========================================

  openStat(label: string): void {

    switch (label) {

      case 'Assigned Leads':
        this.selectedLeadFilter = 'ALL';
        break;

      case 'Converted Customers':
        this.selectedLeadFilter = 'WON';
        break;

      case 'Pending Follow-ups':
        this.selectedLeadFilter = 'FOLLOW_UP';
        break;

      case 'Open Leads':
        this.selectedLeadFilter = 'OPEN';
        break;

      default:
        return;

    }

    this.showFilteredLeads = true;

    // Keep the user on the Overview tab.
    this.activeTab = 'overview';

  }

  // =========================================
  // FILTERED ENQUIRIES
  // =========================================

  get filteredLeads(): ProfileLead[] {

    switch (this.selectedLeadFilter) {

      case 'WON':
        return this.leads.filter(
          lead => lead.status === 'WON'
        );

      case 'FOLLOW_UP':
        return this.leads.filter(
          lead => lead.status === 'FOLLOW_UP'
        );

      case 'OPEN':
        return this.leads.filter(
          lead => !['WON', 'LOST'].includes(lead.status)
        );

      default:
        return this.leads;

    }

  }

  // =========================================
  // FILTERED SECTION TITLE
  // =========================================

  get filteredLeadsTitle(): string {

    switch (this.selectedLeadFilter) {

      case 'WON':
        return 'Converted Customers';

      case 'FOLLOW_UP':
        return 'Pending Follow-ups';

      case 'OPEN':
        return 'Open Enquiries';

      default:
        return 'Assigned Enquiries';

    }

  }

  closeFilteredLeads(): void {
    this.showFilteredLeads = false;
  }

  // =========================================
  // ASSIGN LEAD TO SALES USER
  // =========================================

  onAssignLead(leadId: number, event: Event): void {

    if (!this.canAssignLeads) {
      alert('You are not authorized to assign this enquiry.');
      return;
    }

    const select = event.target as HTMLSelectElement;
    const assignedToId = Number(select.value);

    if (!assignedToId) {
      return;
    }

    const isDirectTeamMember = this.salesUsers.some(
      user => user.id === assignedToId
    );

    if (!isDirectTeamMember) {
      alert('You can assign enquiries only to your direct Sales Team.');
      return;
    }

    this.assigningLeadId = leadId;

    this.http.put<any>(
      `${this.apiUrl}/leads/${leadId}/assign/${assignedToId}`,
      {},
      { headers: this.getHeaders() }
    ).subscribe({

      next: () => {

        this.assigningLeadId = null;

        alert('Enquiry assigned successfully!');

        this.loadAssignedLeads();

      },

      error: (err: HttpErrorResponse) => {

        this.assigningLeadId = null;

        alert(
          err?.error?.message ||
          'Failed to assign enquiry.'
        );

      }

    });

  }

  // =========================================
  // PROFILE TABS
  // =========================================

  setTab(tab: ProfileTab): void {

    this.activeTab = tab;

    if (tab === 'location' && !this.location) {
      this.loadUserLocation();
    }

  }

  // =========================================
  // OPEN LEAD DETAILS
  // =========================================

  openLead(leadId: number): void {

    if (!leadId) {
      return;
    }

    this.router.navigate(['/leads', leadId]);

  }

  // =========================================
  // BACK NAVIGATION
  // =========================================

  goBack(): void {

    const role = this.loggedInRole;

    if (role === 'ADMIN') {
      this.router.navigate(['/dashboard']);
    } else if (role === 'MANAGER') {
      this.router.navigate(['/manager-dashboard']);
    } else if (role === 'TEAM_LEAD') {
      this.router.navigate(['/team-lead-dashboard']);
    } else if (role === 'SALES') {
      this.router.navigate(['/user-dashboard']);
    } else {
      this.router.navigate(['/login']);
    }

  }

  // =========================================
  // FULL NAME
  // =========================================

  get fullName(): string {

    return (
      `${this.profile.firstName || ''} ${this.profile.lastName || ''}`
        .trim() || 'User'
    );

  }

  // =========================================
  // INITIALS
  // =========================================

  get initials(): string {

    const first = (this.profile.firstName || '').trim().charAt(0);
    const last = (this.profile.lastName || '').trim().charAt(0);

    return (first + last).toUpperCase() || '?';

  }

  // =========================================
  // ACCOUNT STATUS CLASS
  // =========================================

  get statusClass(): string {

    return (this.profile.status || '')
      .toLowerCase()
      .replace(/\s+/g, '-');

  }

}
