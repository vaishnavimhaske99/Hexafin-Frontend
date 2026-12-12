
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {
  LeadService,
  ImportBatchHistory,
  ImportBatchResponse,
  LeadImportPreview,
  LeadImportSaveResponse,
  SalesUser
} from '../../services/lead.service';

@Component({
  selector: 'app-lead-import',
  templateUrl: './lead-import.component.html',
  styleUrls: ['./lead-import.component.css']
})
export class LeadImportComponent implements OnInit {

  activeTab: 'UPLOAD' | 'HISTORY' = 'UPLOAD';
isSheetSelectionMode = false;
// ENQUIRY SELECTION MODE
isEnquirySelectionMode = false;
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

  // SEARCH
  searchText = '';
  enquiryId: number | null = null;

  // SHEET SELECTION
  selectedBatchIds = new Set<number>();

  // ENQUIRY SELECTION
  selectedLeadIds = new Set<number>();

  // BULK ASSIGN
  salesUsers: SalesUser[] = [];
  selectedAssignedToId: number | null = null;
  isBulkProcessing = false;

  constructor(
    private leadService: LeadService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadImportHistory();
    this.loadSalesUsers();
  }

  // =====================================
  // TAB
  // =====================================

  selectTab(tab: 'UPLOAD' | 'HISTORY'): void {
    this.activeTab = tab;
    this.selectedBatch = null;
    this.batchLeads = null;

    this.selectedBatchIds.clear();
    this.selectedLeadIds.clear();

    if (tab === 'HISTORY') {
      this.loadImportHistory();
    }
  }

  // =====================================
  // FILE UPLOAD
  // =====================================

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


toggleSheetSelectionMode(): void {
  this.isSheetSelectionMode = !this.isSheetSelectionMode;
  this.selectedBatchIds.clear();
}

cancelSheetSelection(): void {
  this.isSheetSelectionMode = false;
  this.selectedBatchIds.clear();
}

toggleEnquirySelectionMode(): void {
  this.isEnquirySelectionMode = !this.isEnquirySelectionMode;
  this.selectedLeadIds.clear();
}

cancelEnquirySelection(): void {
  this.isEnquirySelectionMode = false;
  this.selectedLeadIds.clear();
}

openEmailComposer(): void {

  const ids = Array.from(this.selectedLeadIds);

  if (!ids.length) {
    alert('Please select at least one enquiry.');
    return;
  }

  this.router.navigate(['/email-campaign/compose'], {
    state: {
      leadIds: ids
    }
  });
}


openEmailTemplates(): void {
  console.log('Open Email Templates');
}

openEmailCampaignHistory(): void {
  console.log('Open Email Campaign History');
}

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

  // =====================================
  // SHEET HISTORY
  // =====================================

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
    this.searchText = '';
    this.enquiryId = null;
    this.batchLeads = null;
    this.selectedLeadIds.clear();

    this.loadBatchLeads();
  }

  // =====================================
  // RENAME SHEET
  // =====================================

  renameBatch(batch: ImportBatchHistory): void {
    const newName = prompt(
      'Enter new sheet name:',
      batch.sheetName
    );

    if (newName === null) return;

    const trimmedName = newName.trim();

    if (!trimmedName) {
      alert('Sheet name cannot be empty.');
      return;
    }

    this.leadService.renameImportBatch(batch.id, trimmedName)
      .subscribe({
        next: () => {
          alert('Sheet renamed successfully.');
          this.loadImportHistory();

          if (this.selectedBatch?.id === batch.id) {
            this.selectedBatch.sheetName = trimmedName;
          }
        },
        error: error => {
          console.error('Rename sheet error:', error);
          alert(error.error?.message || 'Unable to rename sheet.');
        }
      });
  }

  // =====================================
  // SHEET CHECKBOX SELECTION
  // =====================================

  toggleBatchSelection(batchId: number, checked: boolean): void {
    if (checked) {
      this.selectedBatchIds.add(batchId);
    } else {
      this.selectedBatchIds.delete(batchId);
    }
  }

  isBatchSelected(batchId: number): boolean {
    return this.selectedBatchIds.has(batchId);
  }

  toggleAllBatches(checked: boolean): void {
    if (checked) {
      this.importBatches.forEach(batch =>
        this.selectedBatchIds.add(batch.id)
      );
    } else {
      this.selectedBatchIds.clear();
    }
  }

  // =====================================
  // DELETE ONE SHEET
  // =====================================

  deleteBatch(batch: ImportBatchHistory): void {
    const confirmed = confirm(
      `Delete sheet "${batch.sheetName}" permanently?\n\n` +
      'All enquiries inside this sheet will also be permanently deleted from Main Leads.'
    );

    if (!confirmed) return;

    this.leadService.deleteImportBatch(batch.id).subscribe({
      next: () => {
        alert('Sheet and its enquiries deleted successfully.');

        this.selectedBatchIds.delete(batch.id);

        if (this.selectedBatch?.id === batch.id) {
          this.closeBatch();
        }

        this.loadImportHistory();
      },
      error: error => {
        console.error('Delete sheet error:', error);
        alert(error.error?.message || 'Unable to delete sheet.');
      }
    });
  }

  // =====================================
  // BULK DELETE SHEETS
  // =====================================

  deleteSelectedBatches(): void {
    const ids = Array.from(this.selectedBatchIds);

    if (!ids.length) {
      alert('Please select at least one sheet.');
      return;
    }

    const confirmed = confirm(
      `Permanently delete ${ids.length} selected sheet(s)?\n\n` +
      'All enquiries in these sheets will also be deleted from Main Leads.'
    );

    if (!confirmed) return;

    this.isBulkProcessing = true;

    let completed = 0;
    let failed = 0;

    ids.forEach(id => {
      this.leadService.deleteImportBatch(id).subscribe({
        next: () => {
          completed++;
          this.finishBatchDeletion(ids.length, completed, failed);
        },
        error: error => {
          console.error('Sheet deletion failed:', id, error);
          failed++;
          this.finishBatchDeletion(ids.length, completed, failed);
        }
      });
    });
  }

  private finishBatchDeletion(
    total: number,
    completed: number,
    failed: number
  ): void {
    if (completed + failed !== total) return;

    this.isBulkProcessing = false;
    this.selectedBatchIds.clear();

    if (
      this.selectedBatch &&
      !this.importBatches.some(b => b.id === this.selectedBatch?.id)
    ) {
      this.closeBatch();
    }

    this.loadImportHistory();

    alert(
      `${completed} sheet(s) deleted successfully.` +
      (failed ? ` ${failed} sheet(s) failed.` : '')
    );
  }

  // =====================================
  // BATCH ENQUIRIES
  // =====================================

  loadBatchLeads(): void {
    if (!this.selectedBatch) return;

    this.isBatchLoading = true;
    this.batchError = '';

    this.leadService.getImportBatchLeads(
      this.selectedBatch.id,
      this.currentPage,
      this.pageSize,
      this.searchText,
      this.enquiryId
    ).subscribe({
      next: response => {
        this.batchLeads = response;
        this.isBatchLoading = false;
        this.selectedLeadIds.clear();
      },
      error: error => {
        console.error('Batch enquiries error:', error);
        this.batchError =
          error.error?.message || 'Unable to load batch enquiries.';
        this.isBatchLoading = false;
      }
    });
  }

  applyBatchFilters(): void {
    this.currentPage = 0;
    this.loadBatchLeads();
  }

  clearBatchFilters(): void {
    this.searchText = '';
    this.enquiryId = null;
    this.currentPage = 0;
    this.batchError = '';
    this.loadBatchLeads();
  }

  // =====================================
  // ENQUIRY CHECKBOX SELECTION
  // =====================================

  toggleLeadSelection(leadId: number, checked: boolean): void {
    if (checked) {
      this.selectedLeadIds.add(leadId);
    } else {
      this.selectedLeadIds.delete(leadId);
    }
  }

  isLeadSelected(leadId: number): boolean {
    return this.selectedLeadIds.has(leadId);
  }

  toggleAllLeads(checked: boolean): void {
    if (!this.batchLeads) return;

    if (checked) {
      this.batchLeads.rows.forEach(row =>
        this.selectedLeadIds.add(row.leadId)
      );
    } else {
      this.selectedLeadIds.clear();
    }
  }

  isAllLeadsSelected(): boolean {
    if (!this.batchLeads?.rows?.length) return false;

    return this.batchLeads.rows.every(row =>
      this.selectedLeadIds.has(row.leadId)
    );
  }

  // =====================================
  // LOAD SALES USERS
  // =====================================

  loadSalesUsers(): void {
    this.leadService.getSalesUsers().subscribe({
      next: response => {
        this.salesUsers = response || [];
      },
      error: error => {
        console.error('Sales users error:', error);
      }
    });
  }

  // =====================================
  // BULK ASSIGN ENQUIRIES
  // =====================================

  bulkAssignSelected(): void {
    const ids = Array.from(this.selectedLeadIds);

    if (!ids.length) {
      alert('Please select enquiries first.');
      return;
    }

    if (this.selectedAssignedToId === null) {
      alert('Please select a sales user.');
      return;
    }

    if (!confirm(`Assign ${ids.length} selected enquiries?`)) {
      return;
    }

    this.isBulkProcessing = true;

    this.leadService.bulkAssignLeads(
      ids,
      this.selectedAssignedToId
    ).subscribe({
      next: () => {
        this.isBulkProcessing = false;
        this.selectedLeadIds.clear();
        this.selectedAssignedToId = null;
        alert('Selected enquiries assigned successfully.');
        this.loadBatchLeads();
      },
      error: error => {
        console.error('Bulk assign error:', error);
        this.isBulkProcessing = false;
        alert(error.error?.message || 'Unable to assign enquiries.');
      }
    });
  }

  // =====================================
  // BULK DELETE ENQUIRIES
  // =====================================

  bulkDeleteSelected(): void {
    const ids = Array.from(this.selectedLeadIds);

    if (!ids.length) {
      alert('Please select enquiries first.');
      return;
    }

    if (!confirm(
      `Permanently delete ${ids.length} selected enquiries?`
    )) {
      return;
    }

    this.isBulkProcessing = true;

    this.leadService.bulkDeleteLeads(ids).subscribe({
      next: () => {
        this.isBulkProcessing = false;
        this.selectedLeadIds.clear();
        alert('Selected enquiries deleted successfully.');
        this.loadBatchLeads();
      },
      error: error => {
        console.error('Bulk delete error:', error);
        this.isBulkProcessing = false;
        alert(error.error?.message || 'Unable to delete enquiries.');
      }
    });
  }

  // =====================================
  // INDIVIDUAL ENQUIRY CRUD
  // =====================================

  viewLead(leadId: number): void {
    this.router.navigate(['/leads', leadId]);
  }

  editLead(leadId: number): void {
    this.router.navigate(['/leads', leadId]);
  }

  deleteLead(leadId: number): void {
    if (!confirm(
      `Delete enquiry #${leadId} permanently?`
    )) {
      return;
    }

    this.leadService.deleteLead(leadId).subscribe({
      next: () => {
        alert('Enquiry deleted successfully.');
        this.selectedLeadIds.delete(leadId);
        this.loadBatchLeads();
      },
      error: error => {
        console.error('Delete enquiry error:', error);
        alert(error.error?.message || 'Unable to delete enquiry.');
      }
    });
  }

  // =====================================
  // PAGINATION
  // =====================================

  nextPage(): void {
    if (
      !this.batchLeads ||
      this.currentPage >= this.batchLeads.totalPages - 1
    ) {
      return;
    }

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
    this.selectedLeadIds.clear();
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
