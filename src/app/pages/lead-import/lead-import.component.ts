
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {
  LeadService,
  ImportBatchHistory,
  ImportBatchResponse,
  LeadImportPreview,
  LeadImportSaveResponse,
   LoanProductType,
     LeadFilter
} from '../../services/lead.service';

@Component({
  selector: 'app-lead-import',
  templateUrl: './lead-import.component.html',
  styleUrls: ['./lead-import.component.css']
})
export class LeadImportComponent implements OnInit {

  activeTab: 'UPLOAD' | 'HISTORY' = 'UPLOAD';

  selectedFile: File | null = null;
  preview: LeadImportPreview | null = null;
  uploadResult: LeadImportSaveResponse | null = null;

  isPreviewLoading = false;
  isSaving = false;
  errorMessage = '';

  importBatches: ImportBatchHistory[] = [];
  isHistoryLoading = false;

  selectedBatch: ImportBatchHistory | null = null;
  batchLeads: ImportBatchResponse | null = null;
  isBatchLoading = false;
  batchError = '';

  currentPage = 0;
  pageSize = 50;

  constructor(
    private leadService: LeadService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadImportHistory();
  }

  selectTab(tab: 'UPLOAD' | 'HISTORY'): void {
    this.activeTab = tab;
    this.selectedBatch = null;
    this.batchLeads = null;

    if (tab === 'HISTORY') {
      this.loadImportHistory();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase();

    if (!['xlsx', 'xls', 'csv'].includes(extension || '')) {
      this.errorMessage = 'Please select an Excel or CSV file.';
      this.selectedFile = null;
      this.preview = null;
      return;
    }

    this.selectedFile = file;
    this.preview = null;
    this.uploadResult = null;
    this.errorMessage = '';
  }

private buildBatchFilter(): LeadFilter {
  return {
    enquiryIdFrom: this.enquiryIdFrom,
    enquiryIdTo: this.enquiryIdTo,
    assignmentStatus: this.assignmentStatus,
    assignedToId: this.assignedToId,
    search: this.searchText,
    status: this.selectedStatus === 'ALL' ? null : this.selectedStatus,
    product: this.selectedProduct === 'ALL' ? null : this.selectedProduct
  };
}

applyBatchFilters(): void {
  if (
    this.enquiryIdFrom !== null &&
    this.enquiryIdTo !== null &&
    this.enquiryIdFrom > this.enquiryIdTo
  ) {
    this.batchError = 'Enquiry ID From cannot be greater than Enquiry ID To.';
    return;
  }

  this.currentPage = 0;
  this.loadBatchLeads();
}

clearBatchFilters(): void {
  this.searchText = '';
  this.enquiryIdFrom = null;
  this.enquiryIdTo = null;
  this.assignmentStatus = 'ALL';
  this.assignedToId = null;
  this.selectedStatus = 'ALL';
  this.selectedProduct = 'ALL';

  this.currentPage = 0;
  this.batchError = '';
  this.loadBatchLeads();
}

  previewFile(): void {
    if (!this.selectedFile) {
      this.errorMessage = 'Please select a file first.';
      return;
    }

    this.isPreviewLoading = true;
    this.errorMessage = '';

    this.leadService.previewRawLeadImport(this.selectedFile)
      .subscribe({
        next: response => {
          this.preview = response;
          this.isPreviewLoading = false;
        },
        error: error => {
          console.error('Import preview error:', error);
          this.errorMessage =
            error.error?.message || 'Unable to preview file.';
          this.isPreviewLoading = false;
        }
      });
  }


  // BATCH FILTERS
  searchText = '';
  enquiryIdFrom: number | null = null;
  enquiryIdTo: number | null = null;

  assignmentStatus: 'ALL' | 'ASSIGNED' | 'UNASSIGNED' = 'ALL';
  assignedToId: number | null = null;

  selectedStatus = 'ALL';
  selectedProduct: LoanProductType | 'ALL' = 'ALL';

  showFilters = true;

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


  saveImport(): void {
    if (!this.selectedFile || !this.preview) return;

    if (!confirm('Are you sure you want to import this file?')) {
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';

    this.leadService.saveRawLeadImport(this.selectedFile)
      .subscribe({
        next: response => {
          this.uploadResult = response;
          this.isSaving = false;
          this.loadImportHistory();
        },
        error: error => {
          console.error('Import save error:', error);
          this.errorMessage =
            error.error?.message || 'Unable to save import.';
          this.isSaving = false;
        }
      });
  }

  resetUpload(): void {
    this.selectedFile = null;
    this.preview = null;
    this.uploadResult = null;
    this.errorMessage = '';
  }

  loadImportHistory(): void {
    this.isHistoryLoading = true;

    this.leadService.getImportBatches().subscribe({
      next: response => {
        this.importBatches = response || [];
        this.isHistoryLoading = false;
      },
      error: error => {
        console.error('Upload history error:', error);
        this.isHistoryLoading = false;
        this.errorMessage = 'Unable to load upload history.';
      }
    });
  }

  openBatch(batch: ImportBatchHistory): void {
    this.selectedBatch = batch;
    this.currentPage = 0;
    this.batchLeads = null;
    this.loadBatchLeads();
  }

  loadBatchLeads(): void {
    if (!this.selectedBatch) return;

    this.isBatchLoading = true;
    this.batchError = '';

   this.leadService.getImportBatchLeads(
  this.selectedBatch.id,
  this.currentPage,
  this.pageSize,
  this.buildBatchFilter()
).subscribe({
      next: response => {
        this.batchLeads = response;
        this.isBatchLoading = false;
      },
      error: error => {
        console.error('Batch enquiries error:', error);
        this.batchError = 'Unable to load batch enquiries.';
        this.isBatchLoading = false;
      }
    });
  }

  nextPage(): void {
    if (!this.batchLeads ||
        this.currentPage >= this.batchLeads.totalPages - 1) return;

    this.currentPage++;
    this.loadBatchLeads();
  }

  previousPage(): void {
    if (this.currentPage <= 0) return;

    this.currentPage--;
    this.loadBatchLeads();
  }

  closeBatch(): void {
    this.selectedBatch = null;
    this.batchLeads = null;
    this.batchError = '';
  }

  viewLead(leadId: number): void {
    this.router.navigate(['/leads', leadId]);
  }

  editLead(leadId: number): void {
    this.router.navigate(['/leads', leadId]);
  }

  formatDate(date: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
