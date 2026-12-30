
import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';

import {
  LeadService,
  Lead,
  PageResponse,
  LoanProductType
} from '../../../services/lead.service';

interface TeamSalesUser {
  id: number;
  firstName: string;
  lastName: string;
  email?: string;
  mobile?: string;
  status?: string;
  role?: string;
  reportsToId?: number;
  reportsToName?: string;
}

@Component({
  selector: 'app-team-enquiries',
  templateUrl: './team-enquiries.component.html',
  styleUrls: ['./team-enquiries.component.css']
})
export class TeamEnquiriesComponent implements OnInit {

  enquiries: Lead[] = [];
  salesUsers: TeamSalesUser[] = [];

  loading = false;
  loadingUsers = false;
  assigning = false;

  errorMessage = '';
  successMessage = '';

  currentPage = 0;
  pageSize = 25;
  totalPages = 0;
  totalElements = 0;

  searchText = '';
  selectedStatus = '';
  selectedProduct: LoanProductType | '' = '';

  // Dashboard navigation filter
  isNewEnquiriesView = false;

  selectionMode = false;
  selectedLeadIds: number[] = [];
  selectedSalesUserId: number | null = null;

  private readonly usersUrl =
    'https://api.hexafin.cloud/api/users';

  readonly statuses = [
    'NEW',
    'CONTACTED',
    'QUALIFIED',
    'FOLLOW_UP',
    'PROPOSAL',
    'WON',
    'LOST'
  ];

  readonly products: LoanProductType[] = [
    'HOME_LOAN',
    'PERSONAL_LOAN',
    'BUSINESS_LOAN',
    'LOAN_AGAINST_PROPERTY',
    'CAR_LOAN',
    'LOAN_AGAINST_SECURITIES'
  ];

  constructor(
    private leadService: LeadService,
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {

    // Read status filter passed from Team Lead Dashboard
    this.route.queryParamMap.subscribe(params => {

      const status = (params.get('status') || '').toUpperCase();

      this.isNewEnquiriesView = status === 'NEW';

      if (this.isNewEnquiriesView) {
        this.selectedStatus = 'NEW';
      } else {
        this.selectedStatus = '';
      }

      this.loadEnquiries(0);

    });

    this.loadSalesUsers();
  }

  getHeaders(): HttpHeaders {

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

  get currentUserId(): number {
    return Number(localStorage.getItem('userId') || 0);
  }

  loadSalesUsers(): void {

    if (!this.currentUserId) {
      this.errorMessage =
        'Team Lead user information was not found.';
      return;
    }

    this.loadingUsers = true;

    this.http.get<any>(
      `${this.usersUrl}/reports-to/${this.currentUserId}`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: response => {

        const users = Array.isArray(response)
          ? response
          : response?.content ||
            response?.data ||
            response?.users ||
            [];

        this.salesUsers = users.filter((user: TeamSalesUser) =>
          user.role?.toUpperCase() === 'SALES' &&
          Number(user.reportsToId) === this.currentUserId
        );

        this.loadingUsers = false;
      },

      error: () => {

        this.salesUsers = [];
        this.loadingUsers = false;
        this.errorMessage =
          'Unable to load your Sales Team.';
      }

    });
  }

  loadEnquiries(page: number = 0): void {

    this.currentPage = page;
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const hasFilters = !!(
      this.searchText.trim() ||
      this.selectedStatus ||
      this.selectedProduct
    );

    const request = hasFilters

      ? this.leadService.getFilteredLeads({

          search: this.searchText.trim(),
          status: this.selectedStatus || undefined,
          product: this.selectedProduct || undefined,

          // Preserve existing assignment filter
          assignmentStatus: 'ASSIGNED'

        }, page, this.pageSize)

      : this.leadService.getTeamLeadsPage(
          page,
          this.pageSize
        );

    request.subscribe({

      next: (response: PageResponse<Lead>) => {

        this.setPageData(response);
        this.loading = false;

      },

      error: (error: HttpErrorResponse) => {

        this.loading = false;

        this.errorMessage =
          error.error?.message ||
          'Unable to load team enquiries. Please try again.';

      }

    });
  }

  private setPageData(response: PageResponse<Lead>): void {

    this.enquiries = response?.content || [];

    this.totalElements =
      response?.totalElements || 0;

    this.totalPages =
      response?.totalPages || 0;

    this.currentPage =
      response?.number ?? this.currentPage;

    this.pageSize =
      response?.size || this.pageSize;
  }

  applyFilters(): void {
    this.loadEnquiries(0);
  }

  clearFilters(): void {

    this.searchText = '';
    this.selectedProduct = '';

    // Preserve dashboard NEW filter when in New Enquiries view
    this.selectedStatus =
      this.isNewEnquiriesView ? 'NEW' : '';

    this.loadEnquiries(0);
  }

  changePageSize(size: number | string): void {

    this.pageSize = Number(size);
    this.loadEnquiries(0);
  }

  goToPage(page: number): void {

    if (
      page < 0 ||
      page >= this.totalPages ||
      this.loading
    ) {
      return;
    }

    this.loadEnquiries(page);
  }

  get pageNumbers(): number[] {

    const pages: number[] = [];

    const start =
      Math.max(0, this.currentPage - 2);

    const end =
      Math.min(this.totalPages, start + 5);

    for (let i = start; i < end; i++) {
      pages.push(i);
    }

    return pages;
  }

  get startRecord(): number {

    return this.totalElements === 0
      ? 0
      : this.currentPage * this.pageSize + 1;
  }

  get endRecord(): number {

    return Math.min(
      (this.currentPage + 1) * this.pageSize,
      this.totalElements
    );
  }

  enableSelectionMode(): void {

    this.selectionMode = true;
    this.selectedLeadIds = [];
    this.selectedSalesUserId = null;
    this.successMessage = '';
  }

  cancelSelection(): void {

    this.selectionMode = false;
    this.selectedLeadIds = [];
    this.selectedSalesUserId = null;
  }

  isSelected(leadId: number): boolean {
    return this.selectedLeadIds.includes(leadId);
  }

  toggleSelection(
    leadId: number,
    checked: boolean
  ): void {

    if (checked) {

      if (!this.isSelected(leadId)) {
        this.selectedLeadIds = [
          ...this.selectedLeadIds,
          leadId
        ];
      }

    } else {

      this.selectedLeadIds =
        this.selectedLeadIds.filter(id => id !== leadId);

    }
  }

  isAllSelected(): boolean {

    return this.enquiries.length > 0 &&
      this.enquiries.every(lead =>
        this.isSelected(lead.id)
      );
  }

  toggleSelectAll(checked: boolean): void {

    if (checked) {

      this.selectedLeadIds = Array.from(new Set([
        ...this.selectedLeadIds,
        ...this.enquiries.map(lead => lead.id)
      ]));

    } else {

      const currentPageIds =
        this.enquiries.map(lead => lead.id);

      this.selectedLeadIds =
        this.selectedLeadIds.filter(
          id => !currentPageIds.includes(id)
        );

    }
  }

  clearSelection(): void {

    this.selectedLeadIds = [];
    this.selectedSalesUserId = null;
  }

  bulkAssign(): void {

    if (!this.selectedLeadIds.length) {
      this.errorMessage =
        'Please select at least one enquiry.';
      return;
    }

    if (!this.selectedSalesUserId) {
      this.errorMessage =
        'Please select a Sales User.';
      return;
    }

    const targetUser = this.salesUsers.find(
      user => user.id === Number(this.selectedSalesUserId)
    );

    if (!targetUser) {
      this.errorMessage =
        'Please select a valid member of your Sales Team.';
      return;
    }

    this.assigning = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.leadService.bulkAssignLeads(
      this.selectedLeadIds,
      Number(this.selectedSalesUserId)
    ).subscribe({

      next: () => {

        this.successMessage =
          `${this.selectedLeadIds.length} enquiries assigned to ` +
          `${targetUser.firstName} ${targetUser.lastName}.`;

        this.assigning = false;

        this.cancelSelection();

        this.loadEnquiries(this.currentPage);
      },

      error: (error: HttpErrorResponse) => {

        this.assigning = false;

        this.errorMessage =
          error.error?.message ||
          'Enquiry assignment failed. Please try again.';

      }

    });
  }

  openEnquiry(lead: Lead): void {

    const leadIds = this.enquiries
      .map(item => Number(item.id))
      .filter(id =>
        Number.isSafeInteger(id) && id > 0
      );

    this.router.navigate(
      ['/leads', lead.id],
      {
        state: {
          leadIds: leadIds
        }
      }
    );
  }

  getFullName(lead: Lead): string {

    return (
      `${lead.firstName || ''} ${lead.lastName || ''}`.trim()
      || 'Unknown'
    );
  }

  getInitials(lead: Lead): string {

    const first =
      lead.firstName?.charAt(0) || '';

    const last =
      lead.lastName?.charAt(0) || '';

    return (first + last).toUpperCase() || 'EN';
  }

  getSalesUserName(lead: Lead): string {

    return (lead as any).assignedToName || 'Unassigned';
  }

  formatProduct(
    product: LoanProductType | string | null | undefined
  ): string {

    if (!product) {
      return '—';
    }

    return String(product)
      .toLowerCase()
      .split('_')
      .map(word =>
        word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(' ');
  }

  formatStatus(status: string | undefined): string {

    if (!status) return 'Unknown';

    return status
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  getStatusClass(status: string | undefined): string {

    return (status || 'unknown')
      .toLowerCase()
      .replace(/_/g, '-');
  }

  get assignedTeamCount(): number {

    return this.enquiries.filter(
      lead => !!(lead as any).assignedToName
    ).length;
  }

  get wonCount(): number {

    return this.enquiries.filter(
      lead => lead.status === 'WON'
    ).length;
  }

  get followUpCount(): number {

    return this.enquiries.filter(
      lead => lead.status === 'FOLLOW_UP'
    ).length;
  }

  get conversionRate(): string {

    if (!this.enquiries.length) return '0%';

    return `${(
      (this.wonCount / this.enquiries.length) * 100
    ).toFixed(1)}%`;
  }

}
