
import { Component, OnInit } from '@angular/core';
import { Lead, LeadService } from 'src/app/services/lead.service';

type CallStatus =
  | 'ALL'
  | 'CALL_DONE'
  | 'CALL_NOT_DONE'
  | 'CONNECTED'
  | 'NOT_CONNECTED'
  | 'CALL_BACK';

@Component({
  selector: 'app-call-tracking',
  templateUrl: './call-tracking.component.html',
  styleUrls: ['./call-tracking.component.css']
})
export class CallTrackingComponent implements OnInit {

  selectedCallStatus: CallStatus = 'ALL';

  callStatusFilters: { label: string; value: CallStatus }[] = [
    { label: 'All Enquiries', value: 'ALL' },
    { label: 'Call Done', value: 'CALL_DONE' },
    { label: 'Call Not Done', value: 'CALL_NOT_DONE' },
    { label: 'Connected', value: 'CONNECTED' },
    { label: 'Not Connected', value: 'NOT_CONNECTED' },
    { label: 'Call Back', value: 'CALL_BACK' }
  ];

  leads: Lead[] = [];

  loading = false;
  errorMessage = '';

  currentPage = 1;
  pageSize = 100;
  totalElements = 0;
  totalPages = 0;

  constructor(private leadService: LeadService) {}

  ngOnInit(): void {
    this.loadEnquiries();
  }

  selectCallStatus(status: CallStatus): void {
    if (this.selectedCallStatus === status) {
      return;
    }

    this.selectedCallStatus = status;
    this.currentPage = 1;
    this.loadEnquiries();
  }

  loadEnquiries(): void {
    this.loading = true;
    this.errorMessage = '';

    this.leadService.getMyEnquiriesByCallStatus(
      this.selectedCallStatus,
      this.currentPage - 1,
      this.pageSize
    ).subscribe({
      next: (response: any) => {
        this.leads = response?.content || [];
        this.totalElements = response?.totalElements || 0;
        this.totalPages = response?.totalPages || 0;
        this.loading = false;
      },
      error: (error) => {
        console.error('Call Tracking API Error:', error);

        this.leads = [];
        this.totalElements = 0;
        this.totalPages = 0;
        this.errorMessage =
          error?.error?.message ||
          'Unable to load enquiries. Please try again.';

        this.loading = false;
      }
    });
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadEnquiries();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadEnquiries();
    }
  }

  getLeadName(lead: Lead): string {
    const name = `${lead.firstName || ''} ${lead.lastName || ''}`.trim();
    return name || lead.companyName || 'N/A';
  }

  getFirstRecordNumber(): number {
    return this.totalElements === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  getLastRecordNumber(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalElements);
  }

  refresh(): void {
    this.loadEnquiries();
  }
}
