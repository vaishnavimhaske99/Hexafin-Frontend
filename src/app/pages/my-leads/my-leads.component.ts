
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import {
  Lead,
  LeadService
} from '../../services/lead.service';

type LeadFilter =
  | 'ALL'
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'FOLLOW_UP'
  | 'PROPOSAL'
  | 'WON'
  | 'LOST';

@Component({
  selector: 'app-my-leads',
  standalone: false,
  templateUrl: './my-leads.component.html',
  styleUrls: ['./my-leads.component.css']
})
export class MyLeadsComponent implements OnInit {

  leads: Lead[] = [];

  loading = false;
  errorMessage = '';

  selectedFilter: LeadFilter = 'ALL';

  // Pagination
  readonly pageSize = 100;
  currentPage = 1;

  // Available Status Filters
  readonly filters: LeadFilter[] = [
    'ALL',
    'NEW',
    'CONTACTED',
    'QUALIFIED',
    'FOLLOW_UP',
    'PROPOSAL',
    'WON',
    'LOST'
  ];

  constructor(
    private leadService: LeadService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  // INITIALIZE
  ngOnInit(): void {

    this.route.queryParamMap.subscribe(params => {

      const status = params.get('status')
        ?.trim()
        .toUpperCase();

      this.selectedFilter = this.filters.includes(
        status as LeadFilter
      )
        ? status as LeadFilter
        : 'ALL';

      this.currentPage = 1;
    });

    this.loadMyLeads();
  }

  // LOAD ALL ASSIGNED LEADS
  loadMyLeads(): void {

    this.loading = true;
    this.errorMessage = '';
    this.leads = [];

    const pageSize = 100;
    let currentPage = 0;
    const allLeads: Lead[] = [];

    const loadNextPage = (): void => {

      this.leadService.getMyLeadsPage(currentPage, pageSize)
        .subscribe({

          next: (response) => {

            const pageContent = response.content ?? [];

            allLeads.push(...pageContent);

            if (!response.last && pageContent.length > 0) {
              currentPage++;
              loadNextPage();
              return;
            }

            this.leads = allLeads;
            this.currentPage = 1;
            this.loading = false;
          },

          error: (error) => {

            console.error(
              'Unable to load assigned leads:',
              error
            );

            if (error.status === 401) {
              this.errorMessage =
                'Your session has expired. Please log in again.';
            } else if (error.status === 403) {
              this.errorMessage =
                'You do not have permission to view these leads.';
            } else if (error.status === 0) {
              this.errorMessage =
                'Cannot connect to the backend server.';
            } else {
              this.errorMessage =
                'Unable to load your leads. Please try again.';
            }

            this.loading = false;
          }
        });
    };

    loadNextPage();
  }

  // STATUS FILTER SELECTION
  filterByStatus(filter: LeadFilter): void {

    this.currentPage = 1;

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        status: filter === 'ALL' ? null : filter
      },
      queryParamsHandling: 'merge'
    });
  }

  // BACKWARD COMPATIBILITY
  selectFilter(filter: LeadFilter): void {
    this.filterByStatus(filter);
  }

  // FILTERED AND SORTED LEADS
  get filteredLeads(): Lead[] {

    const sortedLeads = [...this.leads].sort((a, b) => {

      const dateA = a.createdAt
        ? new Date(a.createdAt).getTime()
        : 0;

      const dateB = b.createdAt
        ? new Date(b.createdAt).getTime()
        : 0;

      return dateB - dateA;
    });

    if (this.selectedFilter === 'ALL') {
      return sortedLeads;
    }

    return sortedLeads.filter(lead => {

      const status = (lead.status ?? '')
        .trim()
        .toUpperCase();

      return status === this.selectedFilter;
    });
  }

  // TOTAL PAGES
  get totalPages(): number {

    return Math.max(
      1,
      Math.ceil(this.filteredLeads.length / this.pageSize)
    );
  }

  // CURRENT PAGE LEADS
  get paginatedLeads(): Lead[] {

    const startIndex =
      (this.currentPage - 1) * this.pageSize;

    return this.filteredLeads.slice(
      startIndex,
      startIndex + this.pageSize
    );
  }

  // START RECORD NUMBER
  get startRecord(): number {

    return this.filteredLeads.length === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  // END RECORD NUMBER
  get endRecord(): number {

    return Math.min(
      this.currentPage * this.pageSize,
      this.filteredLeads.length
    );
  }

  // PREVIOUS PAGE
  previousPage(): void {

    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  // NEXT PAGE
  nextPage(): void {

    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  // PAGE TITLE
  get pageTitle(): string {

    const titles: Record<LeadFilter, string> = {
      ALL: 'All My Enquiries',
      NEW: 'New Enquiries',
      CONTACTED: 'Contacted Enquiries',
      QUALIFIED: 'Qualified Enquiries',
      FOLLOW_UP: 'Follow-up Enquiries',
      PROPOSAL: 'Proposal Enquiries',
      WON: 'Won Enquiries',
      LOST: 'Lost Enquiries'
    };

    return titles[this.selectedFilter];
  }

  // FILTER COUNTS
  getFilterCount(filter: LeadFilter): number {

    if (filter === 'ALL') {
      return this.leads.length;
    }

    return this.leads.filter(lead => {

      const status = (lead.status ?? '')
        .trim()
        .toUpperCase();

      return status === filter;
    }).length;
  }

  // VIEW LEAD PROFILE
  openLead(id: number): void {

    this.router.navigate(
      ['/my-leads', id],
      {
        state: {
          leadIds: this.filteredLeads.map(lead => lead.id)
        }
      }
    );
  }

  // ADD NEW LEAD
  openAddLead(): void {
    this.router.navigate(['/leads/add']);
  }

  // EDIT LEAD
  editLead(leadId: number): void {

    this.router.navigate(
      ['/leads', leadId],
      {
        queryParams: {
          edit: true
        }
      }
    );
  }

  // DISPLAY LEAD NAME
  getLeadName(lead: Lead): string {

    return `${lead.firstName ?? ''} ${lead.lastName ?? ''}`
      .trim() || 'Unnamed Lead';
  }

  // STATUS LABEL
  getStatusLabel(status: string): string {

    return (status ?? '')
      .trim()
      .toUpperCase()
      .replace(/_/g, ' ') || 'Unknown';
  }

  // STATUS CLASS
  getStatusClass(status: string): string {

    return (status ?? '')
      .trim()
      .toLowerCase()
      .replace(/_/g, '-');
  }

}
