
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';

type ProfileTab = 'overview' | 'leads' | 'location';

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

@Component({
  selector: 'app-user-profile',
    standalone: true,
  imports: [CommonModule],
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.css']
})
export class UserProfileComponent implements OnInit {

  activeTab: ProfileTab = 'overview';

  loading = true;
  leadsLoading = false;

  errorMessage = '';
  leadsErrorMessage = '';

  location: UserLocation | null = null;
  locationLoading = false;
  locationErrorMessage = '';

  profile: UserProfile = {
    id: 0,
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    role: '',
    status: ''
  };

  // Profile statistics
  stats = [
    {
      label: 'Assigned Leads',
      value: 0,
      icon: 'users',
      note: 'Total assigned leads'
    },
    {
      label: 'Converted Customers',
      value: 0,
      icon: 'user-check',
      note: 'WON leads'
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

  // Assigned leads
  leads: ProfileLead[] = [];

  // Converted customer contacts derived from WON leads
  customers: ConvertedCustomer[] = [];

  // Users reporting to this employee
  teamMembers: TeamMember[] = [];

  // SALES users for lead assignment
  salesUsers: TeamMember[] = [];

  private readonly apiUrl =
    'https://api.hexafin.cloud/api';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const userId = params.get('userId');

      if (userId) {
        this.loadSelectedUserProfile(Number(userId));
      } else {
        this.loadMyProfile();
      }
    });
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
  // LOAD SELECTED USER PROFILE
  // =========================================

  loadSelectedUserProfile(userId: number): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<UserProfile>(
      `${this.apiUrl}/users/${userId}`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.loading = false;

        this.loadAssignedLeads();

        this.loadReportingTeam(profile);
      },
      error: (err) => {
        this.loading = false;

        this.errorMessage =
          err?.error?.message ||
          'Unable to load profile.';
      }
    });
  }

  // =========================================
  // LOAD LOGGED-IN USER PROFILE
  // =========================================

  loadMyProfile(): void {
    this.loading = true;
    this.errorMessage = '';

    this.http.get<UserProfile>(
      `${this.apiUrl}/users/me`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.loading = false;

        this.loadAssignedLeads();

        this.loadReportingTeam(profile);
      },
      error: (err) => {
        this.loading = false;

        this.errorMessage =
          err?.error?.message ||
          'Unable to load profile.';
      }
    });
  }

  // =========================================
  // REPORTING TEAM
  // =========================================

  loadReportingTeam(profile: UserProfile): void {
    if (
      profile.role !== 'TEAM_LEAD' &&
      profile.role !== 'MANAGER'
    ) {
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
      next: (users) => {
        this.teamMembers = users || [];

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
  // LOAD USER LOCATION
  // =========================================

  loadUserLocation(): void {
    if (!this.profile.id) {
      this.locationErrorMessage =
        'User profile not loaded.';
      return;
    }

    this.locationLoading = true;
    this.locationErrorMessage = '';
    this.location = null;

    this.http.get<UserLocation>(
      `${this.apiUrl}/locations/user/${this.profile.id}`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: (response) => {
        this.location = response;
        this.locationLoading = false;
      },
      error: (err) => {
        this.locationLoading = false;

        if (err.status === 404) {
          this.locationErrorMessage =
            'Location not found for this user.';
        } else if (err.status === 403) {
          this.locationErrorMessage =
            'You are not authorized to view this location.';
        } else {
          this.locationErrorMessage =
            err?.error?.message ||
            'Unable to load user location.';
        }
      }
    });
  }

  // =========================================
  // FORMAT LOCATION DATE
  // =========================================

  formatRecordedAt(
    value: string | null | undefined
  ): string {

    if (!value) {
      return '—';
    }

    const date = new Date(value);

    if (isNaN(date.getTime())) {
      return '—';
    }

    return date.toLocaleString();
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
    next: (response) => {

      const leadList: Lead[] = Array.isArray(response)
        ? response
        : (response?.content || []);

      this.leads = leadList.map(lead => ({
        id: lead.id,

        name:
          `${lead.firstName ?? ''} ${lead.lastName ?? ''}`
            .trim() || 'Unnamed',

        company: lead.companyName ?? '—',

        status: lead.status ?? '',

        statusClass: (lead.status ?? '')
          .toLowerCase()
          .replace(/_/g, '-'),

        updated: lead.updatedAt
          ? new Date(lead.updatedAt).toLocaleDateString()
          : '—',

        assignedToId: lead.assignedToId
      }));

      this.updateProfileStats();
      this.loadConvertedCustomers(leadList);

      this.leadsLoading = false;
    },
    error: (err) => {
      this.leadsLoading = false;

      this.leadsErrorMessage =
        err?.error?.message ||
        'Failed to load leads.';
    }
  });
}

  // =========================================
  // PROFILE STATISTICS
  // =========================================

  updateProfileStats(): void {

    const total = this.leads.length;

    const won = this.leads.filter(
      lead =>
        (lead.status || '').toUpperCase() === 'WON'
    ).length;

    const followUps = this.leads.filter(
      lead =>
        (lead.status || '').toUpperCase() === 'FOLLOW_UP'
    ).length;

    const open = this.leads.filter(
      lead =>
        !['WON', 'LOST'].includes(
          (lead.status || '').toUpperCase()
        )
    ).length;

    this.stats[0].value = total;
    this.stats[1].value = won;
    this.stats[2].value = followUps;
    this.stats[3].value = open;
  }

  // =========================================
  // CONVERTED CUSTOMERS
  // Derived from WON leads for now
  // =========================================

  loadConvertedCustomers(leadList: Lead[]): void {

    const wonLeads = leadList.filter(
      lead =>
        (lead.status || '').toUpperCase() === 'WON'
    );

    this.customers = wonLeads.map(lead => ({
      leadId: lead.id,

      name:
        `${lead.firstName ?? ''} ${lead.lastName ?? ''}`
          .trim() || 'Unnamed',

      company: lead.companyName || '—',

      status: lead.status || 'WON',

      updated: lead.updatedAt
        ? new Date(lead.updatedAt).toLocaleDateString()
        : '—'
    }));
  }

  // =========================================
  // ASSIGN LEAD TO SALES USER
  // =========================================

  onAssignLead(leadId: number, event: Event): void {

    const select = event.target as HTMLSelectElement;

    const assignedToId = Number(select.value);

    if (!assignedToId) {
      return;
    }

    this.http.put<any>(
      `${this.apiUrl}/leads/${leadId}/assign/${assignedToId}`,
      {},
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        alert('Lead assigned successfully!');
        this.loadAssignedLeads();
      },
      error: () => {
        alert('Failed to assign lead.');
      }
    });
  }

  // =========================================
  // PROFILE TABS
  // =========================================

  setTab(tab: ProfileTab): void {
    this.activeTab = tab;

    if (tab === 'location') {
      this.loadUserLocation();
    }
  }

  // =========================================
  // OPEN LEAD DETAILS
  // =========================================

  openLead(leadId: number): void {
    this.router.navigate(['/leads', leadId]);
  }

  // =========================================
  // BACK NAVIGATION
  // =========================================

  goBack(): void {

    const role = (
      localStorage.getItem('crm_role') ||
      localStorage.getItem('userRole') ||
      localStorage.getItem('role') ||
      ''
    ).toUpperCase();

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

    const first = (this.profile.firstName || '')
      .trim()
      .charAt(0);

    const last = (this.profile.lastName || '')
      .trim()
      .charAt(0);

    return (first + last).toUpperCase() || '?';
  }

}
