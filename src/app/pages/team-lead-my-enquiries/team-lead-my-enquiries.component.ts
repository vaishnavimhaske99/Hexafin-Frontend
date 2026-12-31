
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  LeadService,
  Lead,
  PageResponse,
  TeamSalesUser
} from '../../services/lead.service';

@Component({
  selector: 'app-team-lead-my-enquiries',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './team-lead-my-enquiries.component.html',
  styleUrls: ['./team-lead-my-enquiries.component.css']
})
export class TeamLeadMyEnquiriesComponent implements OnInit {

  leads: Lead[] = [];
  filteredLeads: Lead[] = [];

  salesUsers: TeamSalesUser[] = [];

  selectedLeadIds: number[] = [];
  selectedSalesUserId: number | null = null;

  searchText = '';
  selectedStatus = '';

  // Status navigation
  enquiryStatuses = [
    { label: 'ALL', value: '' },
    { label: 'NEW', value: 'NEW' },
    { label: 'CONTACTED', value: 'CONTACTED' },
    { label: 'QUALIFIED', value: 'QUALIFIED' },
    { label: 'FOLLOW UP', value: 'FOLLOW_UP' },
    { label: 'PROPOSAL', value: 'PROPOSAL' },
    { label: 'WON', value: 'WON' },
    { label: 'LOST', value: 'LOST' }
  ];

  currentPage = 0;
  pageSize = 100;

  totalElements = 0;
  totalPages = 0;

  loading = false;
  assigning = false;
  unassigning = false;

  selectionMode = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private leadService: LeadService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadMyEnquiries();
    this.loadAssignableSalesUsers();
  }

  // ==============================
  // LOAD MY ENQUIRIES
  // ==============================

  loadMyEnquiries(): void {

    this.loading = true;
    this.errorMessage = '';

    this.leadService.getMyLeadsPage(
      this.currentPage,
      this.pageSize
    ).subscribe({

      next: (response: PageResponse<Lead>) => {

        this.leads = response.content || [];

        this.totalElements = response.totalElements;
        this.totalPages = response.totalPages;

        this.applySearch();

        this.selectedLeadIds = [];

        this.loading = false;
      },

      error: (error) => {

        console.error('My enquiries error:', error);

        this.errorMessage =
          'Unable to load your enquiries.';

        this.loading = false;
      }

    });
  }

  // ==============================
  // LOAD SALES USERS
  // ==============================

  loadAssignableSalesUsers(): void {

    this.leadService.getAssignableSalesUsers().subscribe({

      next: (users) => {
        this.salesUsers = users || [];
      },

      error: (error) => {

        console.error('Sales users error:', error);

        this.errorMessage =
          'Unable to load team members.';
      }

    });
  }

  // ==============================
  // STATUS FILTER
  // ==============================

  selectStatus(status: string): void {

    this.selectedStatus = status;

    this.selectedLeadIds = [];
    this.selectedSalesUserId = null;

    this.applySearch();
  }

  private normalizeStatus(
    status: string | null | undefined
  ): string {

    return (status || '')
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
  }

  // ==============================
  // SEARCH + STATUS FILTER
  // ==============================

  applySearch(): void {

    const search =
      this.searchText.trim().toLowerCase();

    this.filteredLeads = this.leads.filter(lead => {

      // Status filter
      const statusMatches =
        !this.selectedStatus ||
        this.normalizeStatus(lead.status) ===
        this.normalizeStatus(this.selectedStatus);

      if (!statusMatches) {
        return false;
      }

      // Search filter
      if (!search) {
        return true;
      }

      const searchableText = `
        ${lead.id}
        ${lead.firstName || ''}
        ${lead.lastName || ''}
        ${lead.phone || ''}
        ${lead.email || ''}
        ${lead.product || ''}
        ${lead.status || ''}
        ${lead.assignedToName || ''}
      `.toLowerCase();

      return searchableText.includes(search);

    });
  }

  // ==============================
  // SELECTION MODE
  // ==============================

  toggleSelectionMode(): void {

    this.selectionMode = !this.selectionMode;

    this.selectedLeadIds = [];
    this.selectedSalesUserId = null;

    this.clearMessages();
  }

  cancelSelection(): void {

    this.selectionMode = false;

    this.selectedLeadIds = [];
    this.selectedSalesUserId = null;

    this.clearMessages();
  }

  // ==============================
  // SELECT SINGLE ENQUIRY
  // ==============================

  toggleLeadSelection(
    leadId: number,
    checked: boolean
  ): void {

    if (checked) {

      if (!this.selectedLeadIds.includes(leadId)) {
        this.selectedLeadIds.push(leadId);
      }

    } else {

      this.selectedLeadIds =
        this.selectedLeadIds.filter(
          id => id !== leadId
        );

    }
  }

  // ==============================
  // SELECT ALL
  // ==============================

  toggleSelectAll(checked: boolean): void {

    if (checked) {

      this.filteredLeads.forEach(lead => {

        if (!this.selectedLeadIds.includes(lead.id)) {
          this.selectedLeadIds.push(lead.id);
        }

      });

    } else {

      const visibleIds =
        this.filteredLeads.map(lead => lead.id);

      this.selectedLeadIds =
        this.selectedLeadIds.filter(
          id => !visibleIds.includes(id)
        );

    }
  }

  isAllSelected(): boolean {

    return this.filteredLeads.length > 0 &&
      this.filteredLeads.every(
        lead => this.selectedLeadIds.includes(lead.id)
      );
  }

  // ==============================
  // BULK ASSIGN
  // ==============================

  assignSelectedLeads(): void {

    if (this.selectedLeadIds.length === 0) {

      this.errorMessage =
        'Please select at least one enquiry.';

      return;
    }

    if (this.selectedSalesUserId === null) {

      this.errorMessage =
        'Please select a Sales user.';

      return;
    }

    const leadIds = [...this.selectedLeadIds];
    const assignedUserId = this.selectedSalesUserId;

    const selectedUser = this.salesUsers.find(
      user => user.id === assignedUserId
    );

    if (!selectedUser) {

      this.errorMessage =
        'Selected Sales user not found.';

      return;
    }

    this.assigning = true;

    this.errorMessage = '';
    this.successMessage = '';

    this.leadService.bulkAssignLeads(
      leadIds,
      assignedUserId
    ).subscribe({

      next: (response) => {

        this.leads = this.leads.map(lead => {

          if (leadIds.includes(lead.id)) {

            return {
              ...lead,
              assignedToId: selectedUser.id,
              assignedToName:
                `${selectedUser.firstName} ${selectedUser.lastName || ''}`.trim()
            };

          }

          return lead;

        });

        this.applySearch();

        this.successMessage =
          response?.message ||
          'Enquiries assigned successfully.';

        this.selectedLeadIds = [];
        this.selectedSalesUserId = null;

        this.selectionMode = false;
        this.assigning = false;

      },

      error: (error) => {

        console.error('Bulk assign error:', error);

        this.errorMessage =
          error?.error?.message ||
          'Unable to assign enquiries.';

        this.assigning = false;
      }

    });
  }

  // ==============================
  // OPEN LEAD PROFILE
  // ==============================

  openLeadProfile(leadId: number): void {

    this.router.navigate(['/leads', leadId]);

  }

  // ==============================
  // BULK UNASSIGN
  // ==============================

  unassignSelectedLeads(): void {

    if (this.selectedLeadIds.length === 0) {

      this.errorMessage =
        'Please select enquiries to unassign.';

      return;
    }

    const leadIds = [...this.selectedLeadIds];

    this.unassigning = true;

    this.errorMessage = '';
    this.successMessage = '';

    this.leadService.bulkUnassignLeads(
      leadIds
    ).subscribe({

      next: (response) => {

        this.leads = this.leads.map(lead => {

          if (leadIds.includes(lead.id)) {

            return {
              ...lead,
              assignedToId: null,
              assignedToName: null
            };

          }

          return lead;

        });

        this.applySearch();

        this.successMessage =
          response?.message ||
          'Enquiries unassigned successfully.';

        this.selectedLeadIds = [];

        this.selectionMode = false;
        this.unassigning = false;

      },

      error: (error) => {

        console.error('Bulk unassign error:', error);

        this.errorMessage =
          error?.error?.message ||
          'Unable to unassign enquiries.';

        this.unassigning = false;
      }

    });
  }

  // ==============================
  // PAGINATION
  // ==============================

  previousPage(): void {

    if (this.currentPage > 0) {

      this.currentPage--;

      this.selectedLeadIds = [];

      this.loadMyEnquiries();
    }
  }

  nextPage(): void {

    if (this.currentPage < this.totalPages - 1) {

      this.currentPage++;

      this.selectedLeadIds = [];

      this.loadMyEnquiries();
    }
  }
getStatusCount(status: string): number {
  if (!status) {
    return this.totalElements;
  }

  return this.leads.filter(lead =>
    this.normalizeStatus(lead.status) === this.normalizeStatus(status)
  ).length;
}


  // ==============================
  // MESSAGES
  // ==============================

  clearMessages(): void {

    this.errorMessage = '';
    this.successMessage = '';
  }

  // ==============================
  // GETTERS
  // ==============================

  get selectedCount(): number {
    return this.selectedLeadIds.length;
  }

}
