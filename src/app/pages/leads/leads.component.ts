
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';

import {
  Lead,
  LeadService,
  LeadFilter,
  LoanProductType,
  PageResponse,
  ImportBatchHistory,
  ImportBatchResponse
} from '../../services/lead.service';
import { FollowUp, FollowUpService } from 'src/app/services/follow-up.service';
export interface LeadDateSummary {
  key: string;
  label: string;
  count: number;
}
interface UserDto {
  id: number;
  firstName?: string;
  lastName?: string;
  name?: string;
  role: string;
  reportsToId?: number | null;
 reportsTo?: {
    id: number;
  } | null;
}

type LeadWithRawFlag = Lead & {
  raw?: boolean;
  isRaw?: boolean;
  importStatus?: 'RAW' | 'VALIDATED' | 'IMPORTED' | 'FAILED';
};

type LeadTab = 'ALL' | 'UNASSIGNED' | 'ASSIGNED';

type DashboardFilter =
  | 'ALL'
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'FOLLOW_UP'
  | 'PROPOSAL'
  | 'WON'
  | 'LOST'
  | 'ASSIGNED'
  | 'UNASSIGNED';
type DateGroupMode = 'DAY' | 'MONTH' | 'YEAR';

interface DateGroupRow {
  key: string;
  label: string;
  count: number;
}

@Component({
  selector: 'app-leads',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './leads.component.html',
  styleUrls: ['./leads.component.css']
})
export class LeadsComponent implements OnInit {

  // DATA
  leads: Lead[] = [];
  // DATE-WISE ENQUIRY GROUPING
dateGroupMode: DateGroupMode = 'DAY';
dateGroupRows: DateGroupRow[] = [];
dateGroupLoading = false;
dateGroupError = '';
showBatchEnquiriesPage = false;
selectedDateGroup: DateGroupRow | null = null;
selectedDateLeads: Lead[] = [];

private dateGroupSourceLeads: Lead[] = [];
private dateGroupRequestId = 0;
  allUsers: UserDto[] = [];
showDeleteModal = false;
selectedDeleteLeadId: number | null = null;
isDeleting = false;
  apiUrl = 'https://api.hexafin.cloud/api';

  userRole: string = (
    localStorage.getItem('crm_role') ||
    localStorage.getItem('userRole') ||
    localStorage.getItem('role') ||
    ''
  ).toUpperCase();

  // PAGINATION
  currentPage = 0;
  pageSize = 100;
  totalElements = 0;
  totalPages = 0;
  isFirstPage = true;
  isLastPage = true;

  // FILTER STATE
  activeTab: LeadTab = 'ALL';
 enquiryIdFrom: number | null = null;
  enquiryIdTo: number | null = null;

  assignmentStatus: 'ALL' | 'ASSIGNED' | 'UNASSIGNED' = 'ALL';

  isApplyingFilters = false;
  leadView:
    | 'HOME'
    | 'ALL'
    | 'ASSIGNED'
    | 'UNASSIGNED'
    | 'PRODUCTS'
    | 'PRODUCT' = 'HOME';

  dashboardFilter: DashboardFilter = 'ALL';

  searchText = '';
  selectedStatus = 'ALL';
  selectedProduct: LoanProductType | 'ALL' = 'ALL';

  showFilters = false;
  isLoading = false;
  errorMessage = '';
showUploadHistory = false;
  // ASSIGNMENT STATE
  isSelectionMode = false;
  selectedLeadIds = new Set<number>();
  bulkAssignUserId: number | null = null;
  isBulkAssigning = false;
assignedToId: number | null = null;
isUnassigning = false;
unassigningLeadId: number | null = null;
isBulkUnassigning = false;
  successMessage = '';
  assignmentError = '';


// ==========================================
// UPLOAD HISTORY
// ==========================================

importBatches: ImportBatchHistory[] = [];
isBatchHistoryLoading = false;
batchHistoryError = '';

selectedBatch: ImportBatchHistory | null = null;
batchLeads: ImportBatchResponse | null = null;

isBatchLeadsLoading = false;
batchLeadsError = '';

batchCurrentPage = 0;
batchPageSize = 100;


  // PRODUCT OPTIONS
  loanProducts: {
    label: string;
    value: LoanProductType;
  }[] = [
    { label: 'Home Loan', value: 'HOME_LOAN' },
    { label: 'Personal Loan', value: 'PERSONAL_LOAN' },
    { label: 'Business Loan', value: 'BUSINESS_LOAN' },
    { label: 'Loan Against Property', value: 'LOAN_AGAINST_PROPERTY' },
    { label: 'Car Loan', value: 'CAR_LOAN' },
    { label: 'Loan Against Securities', value: 'LOAN_AGAINST_SECURITIES' }
  ];

  statuses: string[] = [
    'NEW',
    'CONTACTED',
    'QUALIFIED',
    'FOLLOW_UP',
    'PROPOSAL',
    'WON',
    'LOST'
  ];
followUps: FollowUp[] = [];

showFollowUpModal = false;
isSavingFollowUp = false;
followUpError = '';
followUpSuccess = '';

selectedFollowUpLeadId: number | null = null;

followUpForm: FollowUp = {
  leadId: 0,
  type: 'CALL',
  scheduledAt: '',
  reminderAt: '',
  purpose: '',
  notes: '',
  status: 'PENDING'
};
  constructor(
    private leadService: LeadService,
    private router: Router,
    private route: ActivatedRoute,
    private http: HttpClient,
    private followUpService: FollowUpService
  ) {}

  // INITIALIZATION
 
ngOnInit(): void {
  this.loadDateGroups();

  this.route.paramMap.subscribe(params => {
    const currentPath = this.route.snapshot.routeConfig?.path || '';
    const productFromUrl = params.get('product');

    const validProduct = this.loanProducts.find(
      item => item.value === productFromUrl
    );

    this.selectedProduct = validProduct
      ? validProduct.value
      : 'ALL';

    if (currentPath === 'leads/all' || currentPath === 'all') {
      this.leadView = 'ALL';
    } else if (
      currentPath === 'leads/assigned' ||
      currentPath === 'assigned'
    ) {
      this.leadView = 'ASSIGNED';
    } else if (
      currentPath === 'leads/unassigned' ||
      currentPath === 'unassigned'
    ) {
      this.leadView = 'UNASSIGNED';
    } else if (
      currentPath === 'leads/products' ||
      currentPath === 'products'
    ) {
      this.leadView = 'PRODUCTS';
    } else if (
      currentPath === 'leads/product/:product' ||
      currentPath === 'product/:product'
    ) {
      this.leadView = 'PRODUCT';
    } else {
      this.leadView = 'HOME';
    }

    this.activeTab = 'ALL';
    this.currentPage = 0;
    this.clearSelection();

    this.loadAllUsers();
  });

  this.route.queryParams.subscribe(params => {

  const filter = String(params['filter'] || 'ALL').toUpperCase();
  const assignedTo = params['assignedToId'];

  const allowedFilters: DashboardFilter[] = [
    'ALL',
    'NEW',
    'CONTACTED',
    'QUALIFIED',
    'FOLLOW_UP',
    'PROPOSAL',
    'WON',
    'LOST',
    'ASSIGNED',
    'UNASSIGNED'
  ];

  this.dashboardFilter = allowedFilters.includes(filter as DashboardFilter)
    ? filter as DashboardFilter
    : 'ALL';

  // Dashboard status filter
  this.selectedStatus = [
    'NEW',
    'CONTACTED',
    'QUALIFIED',
    'FOLLOW_UP',
    'PROPOSAL',
    'WON',
    'LOST'
  ].includes(this.dashboardFilter)
    ? this.dashboardFilter
    : 'ALL';

  this.assignedToId = assignedTo
    ? Number(assignedTo)
    : null;

  if (this.assignedToId !== null) {
    this.assignmentStatus = 'ASSIGNED';
  } else if (this.leadView === 'ASSIGNED' ||
             this.dashboardFilter === 'ASSIGNED') {
    this.assignmentStatus = 'ASSIGNED';
  } else if (this.leadView === 'UNASSIGNED' ||
             this.dashboardFilter === 'UNASSIGNED') {
    this.assignmentStatus = 'UNASSIGNED';
  } else {
    this.assignmentStatus = 'ALL';
  }

  this.currentPage = 0;
  this.clearSelection();

  this.loadLeads();
});
}

  // AUTH HEADERS
  getHeaders(): HttpHeaders {

    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt');

    let headers = new HttpHeaders();

    if (token) {
      headers = headers.set(
        'Authorization',
        `Bearer ${token}`
      );
    }

    return headers;
  }


  openUploadHistory(): void {
  this.showUploadHistory = true;
  this.loadImportBatches();
}

closeUploadHistory(): void {
  this.showUploadHistory = false;
}
  // LOAD PAGINATED LEADS
// LOAD ALL FILTERED LEADS FOR DATE GROUPING

loadDateGroups(): void {

  this.dateGroupLoading = true;
  this.dateGroupError = '';
  this.selectedDateGroup = null;
  this.selectedDateLeads = [];

 const filter: LeadFilter = {
  enquiryIdFrom: this.enquiryIdFrom,
  enquiryIdTo: this.enquiryIdTo,
  assignmentStatus: this.assignmentStatus,
  assignedToId: this.assignedToId,
  search: this.searchText,
  status: this.selectedStatus === 'ALL'
    ? null
    : this.selectedStatus,
  product: this.selectedProduct === 'ALL'
    ? null
    : this.selectedProduct
};
  this.leadService.getLeadDateSummary(
    filter,
    this.dateGroupMode
  ).subscribe({

    next: (response) => {

      this.dateGroupRows = (response || []).map(item => ({
        key: item.key,
        label: item.label,
        count: Number(item.count)
      }));

      this.dateGroupLoading = false;

      console.log('DATE SUMMARY RESPONSE:', response);
    },

    error: (error) => {

      console.error('Date Summary API Error:', error);

      this.dateGroupLoading = false;
      this.dateGroupError =
        'Unable to load date-wise enquiries.';
    }
  });
}



// APPLY CLIENT-SIDE VIEW FILTERS
private filterLeadsForCurrentView(leads: Lead[]): Lead[] {

  return leads.filter(lead => {

    const isAssigned = !!lead.assignedToId;

    const matchesLeadView =
      this.leadView === 'ALL' ||
      (this.leadView === 'ASSIGNED' && isAssigned) ||
      (this.leadView === 'UNASSIGNED' && !isAssigned) ||
      (this.leadView === 'PRODUCTS' && !!lead.product) ||
      (
        this.leadView === 'PRODUCT' &&
        this.selectedProduct !== 'ALL' &&
        lead.product === this.selectedProduct
      );

    const matchesDashboard =
  this.dashboardFilter === 'ALL' ||
  (
    [
      'NEW',
      'CONTACTED',
      'QUALIFIED',
      'FOLLOW_UP',
      'PROPOSAL',
      'WON',
      'LOST'
    ].includes(this.dashboardFilter) &&
    lead.status === this.dashboardFilter
  ) ||
  (
    this.dashboardFilter === 'ASSIGNED' &&
    isAssigned
  ) ||
  (
    this.dashboardFilter === 'UNASSIGNED' &&
    !isAssigned
  );
    const matchesTab =
      this.activeTab === 'ALL' ||
      (this.activeTab === 'ASSIGNED' && isAssigned) ||
      (this.activeTab === 'UNASSIGNED' && !isAssigned);

    return matchesLeadView && matchesDashboard && matchesTab;
  });
}


// GET DATE KEY FROM LEAD
private getLeadDateKey(
  lead: Lead,
  mode: DateGroupMode
): string {

  if (!lead.createdAt) {
    return '';
  }

  const date = new Date(lead.createdAt);

  if (isNaN(date.getTime())) {
    return '';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  if (mode === 'YEAR') {
    return `${year}`;
  }

  if (mode === 'MONTH') {
    return `${year}-${month}`;
  }

  return `${year}-${month}-${day}`;
}


// REBUILD DAY / MONTH / YEAR GROUPS
private rebuildDateGroupRows(): void {

  const counts = new Map<string, number>();

  this.dateGroupSourceLeads.forEach(lead => {

    const key = this.getLeadDateKey(
      lead,
      this.dateGroupMode
    );

    if (!key) {
      return;
    }

    counts.set(key, (counts.get(key) || 0) + 1);
  });

  const monthNames = [
    'January', 'February', 'March',
    'April', 'May', 'June',
    'July', 'August', 'September',
    'October', 'November', 'December'
  ];

  this.dateGroupRows = Array.from(counts.entries())
    .map(([key, count]) => {

      let label = key;

      if (this.dateGroupMode === 'DAY') {

        const [year, month, day] = key.split('-');

        label = `${day} ${monthNames[Number(month) - 1]} ${year}`;

      } else if (this.dateGroupMode === 'MONTH') {

        const [year, month] = key.split('-');

        label = `${monthNames[Number(month) - 1]} ${year}`;
      }

      return {
        key,
        label,
        count
      };
    })
    .sort((a, b) => b.key.localeCompare(a.key));
}



setDateGroupMode(mode: DateGroupMode): void {

  this.dateGroupMode = mode;

  this.selectedDateGroup = null;
  this.selectedDateLeads = [];

 this.loadLeads();
this.loadDateGroups();

if (['ADMIN', 'MANAGER', 'TEAM_LEAD'].includes(
  (this.userRole || '').replace('ROLE_', '').toUpperCase()
)) {
  this.loadImportBatches();
}
}
// OPEN SELECTED DATE / MONTH / YEAR
openDateGroup(row: DateGroupRow): void {

  this.selectedDateGroup = row;

  this.selectedDateLeads =
    this.dateGroupSourceLeads.filter(lead =>
      this.getLeadDateKey(lead, this.dateGroupMode) === row.key
    );
}


// CLOSE DATE DETAILS
closeDateGroup(): void {

  this.selectedDateGroup = null;
  this.selectedDateLeads = [];
}
  // LOAD FILTERED PAGINATED LEADS
  loadLeads(): void {

    this.isLoading = true;
    this.errorMessage = '';

   const filter: LeadFilter = {
  enquiryIdFrom: this.enquiryIdFrom,
  enquiryIdTo: this.enquiryIdTo,
  assignmentStatus: this.assignmentStatus,
  assignedToId: this.assignedToId,
  search: this.searchText,
  status: this.selectedStatus === 'ALL'
    ? null
    : this.selectedStatus,
  product: this.selectedProduct === 'ALL'
    ? null
    : this.selectedProduct
};

    this.leadService
      .getFilteredLeads(filter, this.currentPage, this.pageSize)
      .subscribe({

        next: (response: PageResponse<Lead>) => {

          this.leads = response.content || [];

          this.totalElements = response.totalElements || 0;
          this.totalPages = response.totalPages || 0;

          this.currentPage = response.number ?? this.currentPage;
          this.pageSize = response.size || this.pageSize;

          this.isFirstPage = response.first;
          this.isLastPage = response.last;

          this.isLoading = false;

       

          console.log('Filtered Leads Response:', response);
          console.log('Total Filtered Records:', this.totalElements);
          console.log('Current Page Leads:', this.leads);
        },

        error: (error) => {

          console.error('Load Filtered Leads Error:', error);

          this.isLoading = false;

          this.errorMessage =
            'Failed to fetch filtered leads. HTTP Status: ' +
            error.status;
        }
      });
  }


  // PAGINATION: NEXT PAGE
  nextPage(): void {

    if (this.isLastPage || this.isLoading) {
      return;
    }

    this.currentPage++;
    this.clearSelection();
    this.loadDateGroups();
    this.loadLeads();
  }

  // PAGINATION: PREVIOUS PAGE
  previousPage(): void {

    if (this.isFirstPage || this.isLoading) {
      return;
    }

    this.currentPage--;
    this.clearSelection();
    this.loadLeads();
  }

  // PAGINATION: FIRST PAGE
  firstPage(): void {

    if (this.currentPage === 0 || this.isLoading) {
      return;
    }

    this.currentPage = 0;
    this.clearSelection();
    this.loadLeads();
  }

  // PAGINATION: LAST PAGE
  lastPage(): void {

    if (
      this.totalPages === 0 ||
      this.currentPage >= this.totalPages - 1 ||
      this.isLoading
    ) {
      return;
    }

    this.currentPage = this.totalPages - 1;
    this.clearSelection();
    this.loadLeads();
  }

  // PAGINATION DISPLAY
  get startRecord(): number {

    if (this.totalElements === 0) {
      return 0;
    }

    return this.currentPage * this.pageSize + 1;
  }

  get endRecord(): number {

    return Math.min(
      (this.currentPage + 1) * this.pageSize,
      this.totalElements
    );
  }

  // RESET PAGE WHEN FILTER CHANGES
  onFiltersChanged(): void {

    this.currentPage = 0;
    this.clearSelection();
    this.loadLeads();
  }

  // LOAD USERS
  loadAllUsers(): void {

    this.http.get<UserDto[]>(
      `${this.apiUrl}/users`,
      { headers: this.getHeaders() }
    ).subscribe({

      next: (users) => {
        this.allUsers = users || [];
        console.log('Users Loaded:', this.allUsers);
      },

      error: (error) => {
        console.error('Load Users Error:', error);
      }
    });
  }

  // USER DISPLAY NAME
  getUserDisplayName(user: UserDto): string {

    if (user.name) {
      return user.name;
    }

    return `${user.firstName || ''} ${user.lastName || ''}`
      .trim() || `User #${user.id}`;
  }

  // ELIGIBLE USERS
// NORMALIZE ROLE
normalizeRole(role: string | null | undefined): string {
  return (role || '')
    .replace('ROLE_', '')
    .trim()
    .toUpperCase();
}

// GET LOGGED-IN USER ID
private get currentUserId(): number {
  return Number(localStorage.getItem('crm_user_id')) || 0;
}

// GET REPORTS TO ID
private getReportsToId(user: UserDto): number | null {

  if (user.reportsToId != null) {
    return Number(user.reportsToId);
  }

  if (user.reportsTo?.id != null) {
    return Number(user.reportsTo.id);
  }

  return null;
}

// CHECK USER UNDER CURRENT USER HIERARCHY
private isUnderCurrentHierarchy(targetUser: UserDto): boolean {

  const currentId = this.currentUserId;

  if (!currentId || targetUser.id === currentId) {
    return false;
  }

  const userMap = new Map<number, UserDto>(
    this.allUsers.map(user => [user.id, user])
  );

  let current: UserDto | undefined = targetUser;
  const visited = new Set<number>();

  while (current) {

    if (visited.has(current.id)) {
      return false;
    }

    visited.add(current.id);

    const parentId = this.getReportsToId(current);

    if (!parentId) {
      return false;
    }

    if (parentId === currentId) {
      return true;
    }

    current = userMap.get(parentId);
  }

  return false;
}

// ELIGIBLE USERS FOR ASSIGNMENT
get eligibleUsers(): UserDto[] {

  const role = this.normalizeRole(this.userRole);

  // ADMIN can assign to everyone
  if (role === 'ADMIN') {
    return this.allUsers;
  }

  // MANAGER can assign to all users under own hierarchy
  if (role === 'MANAGER') {
    return this.allUsers.filter(user =>
      this.isUnderCurrentHierarchy(user)
    );
  }

  // TEAM_LEAD can assign only to SALES users under own hierarchy
  if (role === 'TEAM_LEAD') {
    return this.allUsers.filter(user =>
      this.normalizeRole(user.role) === 'SALES' &&
      this.isUnderCurrentHierarchy(user)
    );
  }

  return [];
}
  // CUSTOMER DISPLAY NAME
  getCustomerName(lead: Lead): string {

    const firstName = lead.firstName || '';
    const lastName = lead.lastName || '';

    const fullName = `${firstName} ${lastName}`.trim();

    return fullName || '—';
  }

  // RAW LEAD CHECK
  isRawLead(lead: Lead): boolean {

    const rawLead = lead as LeadWithRawFlag;

    return (
      rawLead.raw === true ||
      rawLead.isRaw === true ||
      rawLead.importStatus === 'RAW'
    );
  }

  // IMPORT STATUS
  getImportStatus(lead: Lead): string {

    const rawLead = lead as LeadWithRawFlag;

    return (
      rawLead.importStatus ||
      (this.isRawLead(lead) ? 'RAW' : 'NORMAL')
    );
  }

  // NAVIGATE TO LEAD VIEW
  navigateToLeadView(
    view: 'ALL' | 'ASSIGNED' | 'UNASSIGNED' | 'PRODUCTS'
  ): void {

    this.clearSelection();

    this.searchText = '';
    this.selectedStatus = 'ALL';
    this.selectedProduct = 'ALL';
    this.activeTab = 'ALL';
    this.dashboardFilter = 'ALL';
    this.currentPage = 0;

    const paths: Record<typeof view, string> = {
      ALL: '/leads/all',
      ASSIGNED: '/leads/assigned',
      UNASSIGNED: '/leads/unassigned',
      PRODUCTS: '/leads/products'
    };

    this.router.navigate([paths[view]]);
  }

  // SUMMARY COUNTS
  get allLeadsCount(): number {
    return this.totalElements;
  }

  get rawLeadsCount(): number {
    return this.leads.filter(
      lead => this.isRawLead(lead)
    ).length;
  }

  get unassignedCount(): number {
    return this.leads.filter(lead =>
      !lead.assignedToId
    ).length;
  }

  get allProductsLeadsCount(): number {
    return this.leads.filter(
      lead => !!lead.product
    ).length;
  }

  get assignedCount(): number {
    return this.leads.filter(
      lead => !!lead.assignedToId
    ).length;
  }

  // PRODUCT NAVIGATION
  selectProduct(product: LoanProductType | 'ALL'): void {

    this.clearSelection();

    this.assignmentError = '';
    this.successMessage = '';
    this.activeTab = 'ALL';
    this.currentPage = 0;

    if (product === 'ALL') {
      this.router.navigate(['/leads']);
      return;
    }

    this.router.navigate([
      '/leads/product',
      product
    ]);
  }

  // BACK TO DASHBOARD
  backToProducts(): void {

    this.clearSelection();

    this.searchText = '';
    this.selectedStatus = 'ALL';
    this.selectedProduct = 'ALL';
    this.activeTab = 'ALL';
    this.dashboardFilter = 'ALL';
    this.currentPage = 0;

    this.router.navigate(['/leads']);
  }

  // PRODUCT COUNT
  getProductCount(product: LoanProductType): number {

    return this.leads.filter(
      lead => lead.product === product
    ).length;
  }

  // PRODUCT LABEL
  getProductLabel(
    product: LoanProductType | 'ALL' | string
  ): string {

    if (product === 'ALL') {
      return 'All Products';
    }

    const selected = this.loanProducts.find(
      item => item.value === product
    );

    if (selected) {
      return selected.label;
    }

    return product
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  // SUMMARY TAB
  changeTab(tab: LeadTab): void {

    this.activeTab = tab;
    this.currentPage = 0;
    this.clearSelection();
  }

  // FILTERED LEADS
  get filteredLeads(): Lead[] {

    return this.leads.filter(lead => {

      const fullName =
        `${lead.firstName || ''} ${lead.lastName || ''}`
          .toLowerCase();

      const search = this.searchText.trim().toLowerCase();

      const isAssigned = !!lead.assignedToId;

      const matchesSearch =
        !search ||
        fullName.includes(search) ||
        (lead.companyName || '').toLowerCase().includes(search) ||
        (lead.email || '').toLowerCase().includes(search) ||
        (lead.phone || '').toLowerCase().includes(search) ||
        (lead.city || '').toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'ALL' ||
        lead.status === this.selectedStatus;

      const matchesProduct =
        this.selectedProduct === 'ALL' ||
        lead.product === this.selectedProduct;

      const matchesLeadView =
        this.leadView === 'ALL' ||
        (this.leadView === 'ASSIGNED' && isAssigned) ||
        (this.leadView === 'UNASSIGNED' && !isAssigned) ||
        (this.leadView === 'PRODUCTS' && !!lead.product) ||
        (
          this.leadView === 'PRODUCT' &&
          this.selectedProduct !== 'ALL' &&
          lead.product === this.selectedProduct
        );

     const matchesDashboard =
  this.dashboardFilter === 'ALL' ||
  (
    [
      'NEW',
      'CONTACTED',
      'QUALIFIED',
      'FOLLOW_UP',
      'PROPOSAL',
      'WON',
      'LOST'
    ].includes(this.dashboardFilter) &&
    lead.status === this.dashboardFilter
  ) ||
  (
    this.dashboardFilter === 'ASSIGNED' &&
    isAssigned
  ) ||
  (
    this.dashboardFilter === 'UNASSIGNED' &&
    !isAssigned
  );
      const matchesTab =
        this.activeTab === 'ALL' ||
        (
          this.activeTab === 'UNASSIGNED' &&
          !isAssigned
        ) ||
        (
          this.activeTab === 'ASSIGNED' &&
          isAssigned
        );

      return (
        matchesSearch &&
        matchesStatus &&
        matchesProduct &&
        matchesLeadView &&
        matchesDashboard &&
        matchesTab
      );
    });
  }

  // STATUS CSS CLASS
  getStatusClass(status: string | null | undefined): string {

    return (status || 'NORMAL')
      .toLowerCase()
      .replace(/ /g, '_');
  }

  // APPLY ADVANCED FILTERS
  applyAdvancedFilters(): void {

    if (
      this.enquiryIdFrom !== null &&
      this.enquiryIdTo !== null &&
      this.enquiryIdFrom > this.enquiryIdTo
    ) {
      this.assignmentError =
        'Enquiry ID From cannot be greater than Enquiry ID To.';
      return;
    }

    this.assignmentError = '';
    this.currentPage = 0;
    this.clearSelection();
this.loadLeads();
this.loadDateGroups();
  }


  // CLEAR FILTERS
  clearFilters(): void {

    this.searchText = '';
    this.selectedStatus = 'ALL';
    this.selectedProduct = 'ALL';
    this.activeTab = 'ALL';

    this.enquiryIdFrom = null;
    this.enquiryIdTo = null;
    this.assignmentStatus = 'ALL';

    this.currentPage = 0;
    this.clearSelection();

    this.loadLeads();

    this.loadLeads();
this.loadDateGroups();
  }


  // CLEAR DASHBOARD FILTER
 clearDashboardFilter(): void {

  this.dashboardFilter = 'ALL';
  this.selectedStatus = 'ALL';
  this.currentPage = 0;

  this.router.navigate([], {
    relativeTo: this.route,
    queryParams: { filter: null },
    queryParamsHandling: 'merge'
  });
}

  // SELECTION MODE
  toggleSelectionMode(): void {

    this.isSelectionMode = !this.isSelectionMode;

    this.clearSelection();

    this.assignmentError = '';
    this.successMessage = '';
  }

  // SELECT / UNSELECT ONE LEAD
  toggleSelection(leadId: number, checked: boolean): void {

    const lead = this.leads.find(
      item => item.id === leadId
    );

    if (!lead) {
      return;
    }

    if (checked) {
      this.selectedLeadIds.add(leadId);
    } else {
      this.selectedLeadIds.delete(leadId);
    }
  }

  // SELECT ALL FILTERED LEADS ON CURRENT PAGE
  toggleAll(checked: boolean): void {

    const eligibleLeads = this.filteredLeads;

    if (checked) {
      eligibleLeads.forEach(lead => {
        this.selectedLeadIds.add(lead.id);
      });
    } else {
      eligibleLeads.forEach(lead => {
        this.selectedLeadIds.delete(lead.id);
      });
    }
  }

  // CHECK ALL SELECTED
  isAllSelected(): boolean {

    const eligibleLeads = this.filteredLeads;

    return (
      eligibleLeads.length > 0 &&
      eligibleLeads.every(
        lead => this.selectedLeadIds.has(lead.id)
      )
    );
  }

  // CLEAR SELECTION
  clearSelection(): void {

    this.selectedLeadIds.clear();
    this.bulkAssignUserId = null;
  }



isBulkDeleting = false;

bulkDeleteSelected(): void {
  if (this.userRole !== 'ADMIN') {
    this.assignmentError = 'Only ADMIN can delete enquiries.';
    return;
  }

  const ids = Array.from(this.selectedLeadIds);

  if (!ids.length) {
    this.assignmentError = 'Please select at least one enquiry.';
    return;
  }

  if (!confirm(`Permanently delete ${ids.length} selected enquiries?`)) {
    return;
  }

  this.isBulkDeleting = true;
  this.assignmentError = '';
  this.successMessage = '';

  this.leadService.bulkDeleteLeads(ids).subscribe({
    next: () => {
      this.isBulkDeleting = false;
      this.successMessage = `${ids.length} enquiries deleted successfully.`;
      this.clearSelection();
      this.isSelectionMode = false;
      this.loadLeads();
      this.loadDateGroups();
    },
    error: (error) => {
      console.error('Bulk Delete Error:', error);
      this.isBulkDeleting = false;
      this.assignmentError =
        error?.error?.message || 'Unable to delete selected enquiries.';
    }
  });
}

// ==========================================
// INDIVIDUAL UNASSIGN LEAD
// ==========================================

unassignLead(lead: Lead): void {

  const role = this.normalizeRole(this.userRole);

  if (!['ADMIN', 'MANAGER', 'TEAM_LEAD'].includes(role)) {
    this.assignmentError = 'You are not authorized to unassign enquiries.';
    return;
  }

  if (!lead.assignedToId) {
    this.assignmentError = 'This enquiry is already unassigned.';
    return;
  }

  if (!confirm(`Unassign enquiry #${lead.id}?`)) {
    return;
  }

  this.unassigningLeadId = lead.id;
  this.isUnassigning = true;
  this.assignmentError = '';
  this.successMessage = '';

  this.leadService.unassignLead(lead.id).subscribe({

    next: () => {

      this.isUnassigning = false;
      this.unassigningLeadId = null;

      this.successMessage =
        `Enquiry #${lead.id} unassigned successfully.`;

      this.loadLeads();
      this.loadDateGroups();
    },

    error: (error) => {

      console.error('Unassign Lead Error:', error);

      this.isUnassigning = false;
      this.unassigningLeadId = null;

      this.assignmentError =
        error?.error?.message ||
        'Unable to unassign enquiry. Please try again.';
    }
  });
}
// ==========================================
// BULK UNASSIGN LEADS
// ==========================================

bulkUnassignSelected(): void {

  const role = this.normalizeRole(this.userRole);

  if (!['ADMIN', 'MANAGER', 'TEAM_LEAD'].includes(role)) {
    this.assignmentError = 'You are not authorized to unassign enquiries.';
    return;
  }

  const selectedIds = Array.from(this.selectedLeadIds);

  // Only currently assigned leads
  const leadIds = selectedIds.filter(id => {
    const lead = this.leads.find(item => item.id === id);
    return !!lead?.assignedToId;
  });

  if (!leadIds.length) {
    this.assignmentError = 'Please select at least one assigned enquiry.';
    return;
  }

  if (!confirm(`Unassign ${leadIds.length} selected enquiries?`)) {
    return;
  }

  this.isBulkUnassigning = true;
  this.assignmentError = '';
  this.successMessage = '';

  this.leadService.bulkUnassignLeads(leadIds).subscribe({

    next: (response) => {

      this.isBulkUnassigning = false;

      this.successMessage =
        response?.message ||
        `${leadIds.length} enquiries unassigned successfully.`;

      this.clearSelection();
      this.isSelectionMode = false;

      this.loadLeads();
      this.loadDateGroups();
    },

    error: (error) => {

      console.error('Bulk Unassign Error:', error);

      this.isBulkUnassigning = false;

      this.assignmentError =
        error?.error?.message ||
        'Unable to unassign selected enquiries.';
    }
  });
}

  // BULK ASSIGNMENT
 // BULK ASSIGNMENT
bulkAssign(): void {

  if (this.selectedLeadIds.size === 0) {
    this.assignmentError = 'Please select at least one enquiry.';
    return;
  }

  if (!this.bulkAssignUserId) {
    this.assignmentError = 'Please select a team member.';
    return;
  }

  const selectedUser = this.eligibleUsers.find(
    user => user.id === this.bulkAssignUserId
  );

  if (!selectedUser) {
    this.assignmentError =
      'You are not authorized to assign leads to this user.';
    return;
  }

  const leadIds = Array.from(this.selectedLeadIds);

  const payload = {
    leadIds: leadIds,
    assignedToId: this.bulkAssignUserId
  };

  this.isBulkAssigning = true;
  this.successMessage = '';
  this.assignmentError = '';

  this.http.put<any>(
    `${this.apiUrl}/leads/bulk-assign`,
    payload,
    { headers: this.getHeaders() }
  ).subscribe({

    next: (response) => {

      this.isBulkAssigning = false;

      this.successMessage =
        response?.message ||
        `${leadIds.length} leads assigned successfully.`;

      this.clearSelection();
      this.isSelectionMode = false;

      this.loadLeads();
      this.loadDateGroups();
    },

    error: (error) => {

      console.error('Bulk Assignment Error:', error);

      this.isBulkAssigning = false;

      this.assignmentError =
        error?.error?.message ||
        'Bulk assignment failed. Please try again.';
    }
  });
}

  // ADD LEAD
  openAddLead(): void {
    this.router.navigate(['/leads/add']);
  }
editLead(leadId: number): void {

  const leadIds = this.filteredLeads.map(lead => lead.id);

  this.router.navigate(['/leads', leadId], {
    queryParams: { edit: true },
    state: {
      leadIds: leadIds
    }
  });
}

// DELETE LEAD
// OPEN DELETE CONFIRMATION
deleteLead(leadId: number): void {
if (this.userRole !== 'ADMIN') {
  this.assignmentError = 'Only ADMIN can delete enquiries.';
  return;
}

  this.selectedDeleteLeadId = leadId;
  this.showDeleteModal = true;
}

// CLOSE DELETE MODAL
cancelDelete(): void {

  if (this.isDeleting) {
    return;
  }

  this.showDeleteModal = false;
  this.selectedDeleteLeadId = null;
}

// CONFIRM DELETE
confirmDelete(): void {

  if (!this.selectedDeleteLeadId || this.isDeleting) {
    return;
  }

  const leadId = this.selectedDeleteLeadId;

  this.isDeleting = true;
  this.successMessage = '';
  this.assignmentError = '';

  this.leadService.deleteLead(leadId).subscribe({

    next: () => {

      this.isDeleting = false;
      this.showDeleteModal = false;
      this.selectedDeleteLeadId = null;

      this.successMessage =
        `Enquiry #${leadId} deleted successfully.`;

      this.leads = this.leads.filter(
        lead => lead.id !== leadId
      );

      this.totalElements = Math.max(
        0,
        this.totalElements - 1
      );

      if (this.leads.length === 0 && this.currentPage > 0) {
        this.currentPage--;
      }
// SET ASSIGNMENT FILTER BASED ON ROUTE
if (this.leadView === 'ASSIGNED') {
  this.assignmentStatus = 'ASSIGNED';
} else if (this.leadView === 'UNASSIGNED') {
  this.assignmentStatus = 'UNASSIGNED';
} else {
  this.assignmentStatus = 'ALL';
}
      this.loadLeads();
    },

    error: (error) => {

      console.error('Delete Lead Error:', error);

      this.isDeleting = false;

      this.assignmentError =
        error?.error?.message ||
        'Unable to delete enquiry. Please try again.';
    }

  });
}

  // BULK UPLOAD
  openBulkUpload(): void {
    this.router.navigate(['/leads/bulk-upload']);
  }

openLeadProfile(leadId: number): void {

  const leadIds = this.filteredLeads.map(lead => lead.id);

  this.router.navigate(['/leads', leadId], {
    state: {
      leadIds: leadIds
    }
  });
}
// OPEN FOLLOW-UP MODAL
openFollowUpModal(leadId?: number): void {

  this.followUpError = '';
  this.followUpSuccess = '';

  this.selectedFollowUpLeadId = leadId || null;

  this.followUpForm = {
    leadId: leadId || 0,
    type: 'CALL',
    scheduledAt: '',
    reminderAt: '',
    purpose: '',
    notes: '',
    status: 'PENDING'
  };

  this.showFollowUpModal = true;
}

// SAVE FOLLOW-UP
saveFollowUp(): void {

  if (
    !this.followUpForm.leadId ||
    !this.followUpForm.type ||
    !this.followUpForm.scheduledAt
  ) {
    this.followUpError = 'Please fill all required fields.';
    return;
  }

  const scheduledDate = new Date(this.followUpForm.scheduledAt);
  const reminderDate = this.followUpForm.reminderAt
    ? new Date(this.followUpForm.reminderAt)
    : null;

  if (scheduledDate <= new Date()) {
    this.followUpError = 'Please select a future date and time.';
    return;
  }

  if (reminderDate && reminderDate > scheduledDate) {
    this.followUpError = 'Reminder must be before scheduled time.';
    return;
  }

  this.isSavingFollowUp = true;
  this.followUpError = '';

  const payload: FollowUp = {
    ...this.followUpForm,
    leadId: Number(this.followUpForm.leadId),
    scheduledAt: scheduledDate.toISOString(),
    reminderAt: reminderDate ? reminderDate.toISOString() : undefined,
    status: 'PENDING'
  };

  this.followUpService.createFollowUp(payload).subscribe({

    next: (response) => {

      this.isSavingFollowUp = false;
      this.showFollowUpModal = false;

      this.followUpSuccess = 'Follow-up created successfully.';

      console.log('Follow-up Created:', response);
    },

    error: (error) => {

      console.error('Create Follow-up Error:', error);

      this.isSavingFollowUp = false;

      this.followUpError =
        error?.error?.message ||
        error?.error ||
        'Unable to create follow-up. Please try again.';
    }
  });
}

// LOAD FOLLOW-UPS FOR SELECTED LEAD
loadFollowUps(leadId: number): void {

  this.followUpService.getFollowUpsByLead(leadId).subscribe({

    next: (response) => {
      this.followUps = response || [];
      console.log('Follow-ups Loaded:', this.followUps);
    },

    error: (error) => {
      console.error('Load Follow-ups Error:', error);
      this.followUps = [];
    }
  });
}
// ==========================================
// LOAD UPLOAD HISTORY
// ==========================================

loadImportBatches(): void {

  this.isBatchHistoryLoading = true;
  this.batchHistoryError = '';

  this.leadService.getImportBatches().subscribe({

    next: (response) => {
      this.importBatches = response || [];
      this.isBatchHistoryLoading = false;
    },

    error: (error) => {
      console.error('Upload History Error:', error);

      this.isBatchHistoryLoading = false;
      this.batchHistoryError = 'Unable to load upload history.';
    }
  });
}


// ==========================================
// OPEN SELECTED IMPORT BATCH
// ==========================================
openImportBatch(batch: ImportBatchHistory): void {

  this.selectedBatch = batch;
  this.batchCurrentPage = 0;
  this.showBatchEnquiriesPage = true;

  this.loadSelectedBatchLeads();
}


// ==========================================
// LOAD BATCH ENQUIRIES
// ==========================================

loadSelectedBatchLeads(): void {

  if (!this.selectedBatch) {
    return;
  }

  this.isBatchLeadsLoading = true;
  this.batchLeadsError = '';

  this.leadService.getImportBatchLeads(
    this.selectedBatch.id,
    this.batchCurrentPage,
    this.batchPageSize
  ).subscribe({

    next: (response) => {
      this.batchLeads = response;
      this.isBatchLeadsLoading = false;
    },

    error: (error) => {
      console.error('Batch Leads Error:', error);

      this.isBatchLeadsLoading = false;
      this.batchLeadsError = 'Unable to load batch enquiries.';
    }
  });
}


// ==========================================
// BATCH PAGINATION
// ==========================================

nextBatchPage(): void {

  if (
    !this.batchLeads ||
    this.batchCurrentPage >= this.batchLeads.totalPages - 1
  ) {
    return;
  }

  this.batchCurrentPage++;
  this.loadSelectedBatchLeads();
}


// BATCH SELECTION
isBatchSelectionMode = false;
selectedBatchLeadIds = new Set<number>();

toggleBatchSelectionMode(): void {
  this.isBatchSelectionMode = !this.isBatchSelectionMode;

  if (!this.isBatchSelectionMode) {
    this.selectedBatchLeadIds.clear();
  }
}

toggleBatchLeadSelection(
  leadId: number,
  checked: boolean
): void {
  if (checked) {
    this.selectedBatchLeadIds.add(leadId);
  } else {
    this.selectedBatchLeadIds.delete(leadId);
  }
}

isAllBatchPageSelected(): boolean {
  const rows = this.batchLeads?.rows ?? [];

  return rows.length > 0 &&
    rows.every(row => this.selectedBatchLeadIds.has(row.leadId));
}

toggleAllBatchPage(checked: boolean): void {
  const rows = this.batchLeads?.rows ?? [];

  for (const row of rows) {
    if (checked) {
      this.selectedBatchLeadIds.add(row.leadId);
    } else {
      this.selectedBatchLeadIds.delete(row.leadId);
    }
  }
}

clearBatchSelection(): void {
  this.selectedBatchLeadIds.clear();
}


previousBatchPage(): void {

  if (this.batchCurrentPage <= 0) {
    return;
  }

  this.batchCurrentPage--;
  this.loadSelectedBatchLeads();
}


// ==========================================
// CLOSE BATCH DETAILS
// ==========================================
closeSelectedBatch(): void {

  this.showBatchEnquiriesPage = false;

  this.selectedBatch = null;
  this.batchLeads = null;
  this.batchCurrentPage = 0;
}
// OPEN FOLLOW-UP FOR A LEAD
viewLeadFollowUps(leadId: number): void {
  this.selectedFollowUpLeadId = leadId;
  this.loadFollowUps(leadId);
}
// CLOSE FOLLOW-UP MODAL
closeFollowUpModal(): void {

  if (this.isSavingFollowUp) {
    return;
  }

  this.showFollowUpModal = false;
  this.followUpError = '';
}
}
