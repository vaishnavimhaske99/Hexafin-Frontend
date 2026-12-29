
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  FollowUpService,
  FollowUp
} from 'src/app/services/follow-up.service';
import {
  Lead,
  LeadActivity,
  LeadService,
  LeadNote,
  CreateLeadRequest,
  LoanProductType,
   ScheduledCall,
  ScheduledCallRequest
} from 'src/app/services/lead.service';

import {
  CustomerService,
  CustomerRequest
} from '../../../services/customer.service';
import { AuthService } from 'src/app/services/auth.service';

@Component({
  selector: 'app-lead-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './lead-profile.component.html',
  styleUrls: ['./lead-profile.component.css']
})
export class LeadProfileComponent implements OnInit, OnDestroy {

  lead: Lead | null = null;

  // Lead Edit
  isEditMode = false;
  isSavingLead = false;
  editSuccessMessage = '';
  editErrorMessage = '';
showTeamLeadBackButton = false;

previousUrl = '/team-enquiries';
  editForm: CreateLeadRequest = {
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    source: null,
    product: null,
    description: ''
  };

  loading = true;
  errorMessage = '';
  activeTab = 'overview';

  // Activities
  activities: LeadActivity[] = [];
  activitiesLoading = false;
  activitiesError = '';

  // Notes
  notes: LeadNote[] = [];
  notesLoading = false;
  notesError = '';
  newNoteContent = '';
  isSavingNote = false;
  editingNoteId: number | null = null;
  editingNoteContent = '';

  // Role
 userRole = '';

  // Action Modal
  showActionModal = false;
  actionType = '';
  actionDescription = '';

  // Follow-up Modal
 // Follow-up Modal
showFollowUpModal = false;

followUpDate = '';
followUpType: 'CALL' | 'WHATSAPP' | 'EMAIL' | 'MEETING' = 'CALL';
followUpPurpose = '';
followUpNotes = '';
followUpReminder = '';

isSavingFollowUp = false;
  // Call Modal
  showCallModal = false;
  callTimerInterval: any = null;
  callSeconds = 0;
  callNotes = '';
callOutcome:
  | 'INTERESTED'
  | 'NOT_INTERESTED'
  | 'CALLBACK_REQUESTED'
  | 'CALLBACK_TODAY'
  | 'CALLBACK_TOMORROW'
  | 'CALLBACK_SCHEDULED'
  | 'FOLLOW_UP_REQUIRED'
  | 'MORE_INFORMATION_REQUIRED'
  | 'DISCUSS_WITH_FAMILY'
  | 'BRANCH_VISIT_REQUESTED'
  | 'DOCUMENTS_REQUIRED'
  | 'DOCUMENTS_PROMISED'
  | 'LOAN_REQUIRED_LATER'
  | 'ALREADY_TAKEN_LOAN'
  | 'NOT_ELIGIBLE'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'SWITCHED_OFF'
  | 'NOT_REACHABLE'
  | 'CALL_REJECTED'
  | 'WRONG_NUMBER'
  | 'INVALID_NUMBER'
  | '' = '';
  isLoggingCall = false;

  // Status Change
  statusOptions = [
    'NEW',
    'CONTACTED',
    'QUALIFIED',
    'FOLLOW_UP',
    'PROPOSAL',
    'WON',
    'LOST'
  ];

  isUpdatingStatus = false;
  statusSuccessMessage = '';

  // Status History
  statusHistory: any[] = [];
  statusHistoryLoading = false;
  statusHistoryError = '';

  // Customer Conversion
  showCustomerForm = false;
  isConverting = false;
  showSuccessPopup = false;
  convertedCustomerName = '';
  convertedCustomerId = 0;
  convertedCustomerLoanType = '';

  // Dropdown Options
  employmentTypes = [
    'SALARIED',
    'SELF_EMPLOYED',
    'BUSINESS',
    'FREELANCER'
  ];

  genders = ['MALE', 'FEMALE', 'OTHER'];

  maritalStatuses = [
    'SINGLE',
    'MARRIED',
    'DIVORCED',
    'WIDOWED'
  ];

  urgencies = ['LOW', 'MEDIUM', 'HIGH'];

  leadSources = [
    'WALK_IN',
    'REFERRAL',
    'ONLINE',
    'CALL',
    'CAMPAIGN'
  ];

  loanStatuses = [
    'PENDING',
    'APPROVED',
    'REJECTED',
    'DISBURSED'
  ];

  previousLoanStatuses = [
    'ACTIVE',
    'CLOSED',
    'DEFAULT',
    'NPA'
  ];

  repaymentHistories = [
    'EXCELLENT',
    'GOOD',
    'LATE',
    'DEFAULTED'
  ];

  // Customer Form
  customerForm: CustomerRequest = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    alternatePhone: '',

    dateOfBirth: '',
    gender: '',
    maritalStatus: '',
    panNumber: '',
    aadhaarNumber: '',
    photoUrl: '',
    permanentAddress: '',

    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',

    employmentType: '',
    companyName: '',
    designation: '',
    experienceYears: undefined,
    itrFiled: false,

    loanType: '',
    loanPurpose: '',
    loanAmount: undefined,
    tenureMonths: undefined,
    interestRate: undefined,

    monthlyIncome: undefined,
    propertyValue: undefined,
    existingEmi: undefined,
    cibilScore: undefined,
    otherIncome: undefined,
    expectedEmi: undefined,
    downPayment: undefined,

    previousLoanTaken: false,
    previousLoanType: '',
    previousLoanLender: '',
    previousLoanAmount: undefined,
    previousLoanEmi: undefined,
    previousLoanTenure: undefined,
    previousLoanReason: '',
    previousLoanStatus: '',
    previousRepaymentHistory: '',

    urgency: 'MEDIUM',

    docPanCard: false,
    docAadhaarCard: false,
    docSalarySlips: false,
    docBankStatement: false,
    docItr: false,
    docPropertyPapers: false,
    docPhoto: false,

    bankName: '',
    accountNumber: '',
    loanStatus: 'PENDING',

    leadSource: '',
    notes: '',
    nextFollowUp: ''
  };
  // Amount unit options
amountUnits = [
  { label: 'Thousand', value: 'THOUSAND', multiplier: 1000 },
  { label: 'Lakh', value: 'LAKH', multiplier: 100000 },
  { label: 'Crore', value: 'CRORE', multiplier: 10000000 }
];

// Each amount field's display value
amountDisplay: any = {
  loanAmount: '',
  expectedEmi: '',
  downPayment: '',
  monthlyIncome: '',
  otherIncome: '',
  propertyValue: '',
  existingEmi: '',
  previousLoanAmount: '',
  previousLoanEmi: ''
};

// Each field's selected unit
amountUnit: any = {
  loanAmount: 'LAKH',
  expectedEmi: 'THOUSAND',
  downPayment: 'LAKH',
  monthlyIncome: 'THOUSAND',
  otherIncome: 'THOUSAND',
  propertyValue: 'LAKH',
  existingEmi: 'THOUSAND',
  previousLoanAmount: 'LAKH',
  previousLoanEmi: 'THOUSAND'
};

updateAmount(field: string): void {

  const rawValue = this.amountDisplay[field];

  // Empty input means no amount entered
  if (
    rawValue === '' ||
    rawValue === null ||
    rawValue === undefined
  ) {
    (this.customerForm as any)[field] = undefined;
    return;
  }

  const enteredValue = Number(rawValue);

  // Validate amount
  if (!Number.isFinite(enteredValue) || enteredValue < 0) {
    (this.customerForm as any)[field] = undefined;
    return;
  }

  const selectedUnit = this.amountUnits.find(
    unit => unit.value === this.amountUnit[field]
  );

  const multiplier = selectedUnit?.multiplier || 1;

  (this.customerForm as any)[field] =
    enteredValue * multiplier;
}
changeAmountUnit(field: string): void {
  this.updateAmount(field);
}

  // Current Lead
  private leadId: number | null = null;
previousLeadId: number | null = null;
nextLeadId: number | null = null;
  // Previous / Next Navigation
  leadIds: number[] = [];
  currentLeadIndex = -1;

  get hasPreviousLead(): boolean {
    return this.currentLeadIndex > 0;
  }

  get hasNextLead(): boolean {
    return (
      this.currentLeadIndex >= 0 &&
      this.currentLeadIndex < this.leadIds.length - 1
    );
  }

tabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'status-history', label: 'Status History' },
  { id: 'actions', label: 'Actions' },
  { id: 'notes', label: 'Notes' },
  { id: 'follow-up', label: 'Follow-up' },
  { id: 'history', label: 'Activity History' }
];

 constructor(
  private route: ActivatedRoute,
  private router: Router,
  private leadService: LeadService,
  private customerService: CustomerService,
  private authService: AuthService,
  private followUpService: FollowUpService
) {}

  // ==========================================
  // INIT
  // ==========================================
ngOnInit(): void {

  this.userRole = (
    this.authService.getRole() ||
    localStorage.getItem('crm_role') ||
    localStorage.getItem('userRole') ||
    localStorage.getItem('role') ||
    ''
  ).toUpperCase();

  this.previousUrl =
    window.history.state?.previousUrl || '/team-enquiries';

  this.showTeamLeadBackButton =
    this.userRole === 'TEAM_LEAD';

  console.log('ROLE:', this.userRole);
  console.log('PREVIOUS URL:', this.previousUrl);

  // तुमचा existing route.paramMap subscribe code इथून पुढे तसाच ठेवा.
  this.route.paramMap.subscribe(params => {

    const id = Number(params.get('id'));

    if (!id || !Number.isSafeInteger(id)) {
      this.errorMessage = 'Invalid lead ID.';
      this.loading = false;
      return;
    }

    // Read navigation state
    const navigationState =
      this.router.getCurrentNavigation()?.extras.state;

    const stateLeadIds =
      navigationState?.['leadIds'] ??
      window.history.state?.leadIds;

    if (Array.isArray(stateLeadIds)) {

      this.leadIds = [...new Set(
        stateLeadIds
          .map((value: any) => Number(value))
          .filter((value: number) =>
            Number.isSafeInteger(value) && value > 0
          )
      )];

    }

    // Find current lead position
    this.currentLeadIndex = this.leadIds.indexOf(id);

    // Update navigation IDs
    this.updateLeadNavigation();

    console.log('ROLE:', this.userRole);
    console.log('LEAD IDS:', this.leadIds);
    console.log('CURRENT LEAD:', id);
    console.log('CURRENT INDEX:', this.currentLeadIndex);
    console.log('PREVIOUS ID:', this.previousLeadId);
    console.log('NEXT ID:', this.nextLeadId);

    this.leadId = id;

    this.loadLead(id);

  });
}
  ngOnDestroy(): void {
    this.stopCallTimer();
  }

  // ==========================================
  // LOAD LEAD
  // ==========================================
private updateLeadNavigation(): void {

  this.previousLeadId =
    this.currentLeadIndex > 0
      ? this.leadIds[this.currentLeadIndex - 1]
      : null;

  this.nextLeadId =
    this.currentLeadIndex >= 0 &&
    this.currentLeadIndex < this.leadIds.length - 1
      ? this.leadIds[this.currentLeadIndex + 1]
      : null;
}
  loadLead(id: number, openEdit = false): void {

    this.loading = true;
    this.errorMessage = '';

    this.lead = null;

    this.activities = [];
    this.notes = [];
    this.statusHistory = [];
   
this.scheduledCalls = [];
this.scheduledCallsError = '';
this.scheduledCallsLoading = false;
    this.activitiesError = '';
    this.notesError = '';
    this.statusHistoryError = '';

    this.activitiesLoading = false;
    this.notesLoading = false;
    this.statusHistoryLoading = false;

    this.activeTab = 'overview';

    this.isEditMode = false;
    this.isSavingLead = false;
    this.editSuccessMessage = '';
    this.editErrorMessage = '';

    this.showActionModal = false;
    this.showFollowUpModal = false;
    this.showCallModal = false;
    this.showCustomerForm = false;
    this.showSuccessPopup = false;

    this.newNoteContent = '';
    this.editingNoteId = null;
    this.editingNoteContent = '';

    this.stopCallTimer();
    this.callSeconds = 0;
    this.callNotes = '';
    this.callOutcome = '';
    this.isLoggingCall = false;

    this.leadService.getLeadById(id).subscribe({
      next: (res: Lead) => {
        this.lead = res;
        this.loading = false;
this.loadScheduledCalls();
        if (openEdit) {
          this.startEdit();
        }
      },
      error: (err) => {
        console.error('Load Lead Error:', err);
        this.errorMessage = 'Lead details load zale nahit.';
        this.loading = false;
      }
    });
  }


previousManagerLead(): void {

  if (!this.previousLeadId || this.loading) {
    return;
  }

  const previousId = this.previousLeadId;

  this.router.navigate(['/leads', previousId], {
    state: {
      leadIds: this.leadIds
    }
  });
}

nextManagerLead(): void {

  if (!this.nextLeadId || this.loading) {
    return;
  }

  const nextId = this.nextLeadId;

  this.router.navigate(['/leads', nextId], {
    state: {
      leadIds: this.leadIds
    }
  });
}
  // ==========================================
  // PREVIOUS / NEXT NAVIGATION
  // ==========================================
previousLead(): void {

  if (!this.previousLeadId || this.loading) return;

  const role = this.authService.getRole()?.toUpperCase();

  const route = role === 'SALES'
    ? ['/my-leads', this.previousLeadId]
    : ['/leads', this.previousLeadId];

  this.router.navigate(route, {
    state: {
      leadIds: this.leadIds
    }
  });
}

nextLead(): void {

  if (!this.nextLeadId || this.loading) return;

  const role = this.authService.getRole()?.toUpperCase();

  const route = role === 'SALES'
    ? ['/my-leads', this.nextLeadId]
    : ['/leads', this.nextLeadId];

  this.router.navigate(route, {
    state: {
      leadIds: this.leadIds
    }
  });
}

openLeadProfile(leadId: number): void {
  this.router.navigate(['/leads', leadId], {
    state: {
      previousUrl: this.router.url
    }
  });
}
// ==========================================
  // LEAD EDIT
  // ==========================================

  startEdit(): void {

    if (!this.lead) return;

    this.editForm = {
      firstName: this.lead.firstName || '',
      lastName: this.lead.lastName || '',
      companyName: this.lead.companyName || '',
      email: this.lead.email || '',
      phone: this.lead.phone || '',
      addressLine1: this.lead.addressLine1 || '',
      addressLine2: this.lead.addressLine2 || '',
      city: this.lead.city || '',
      state: this.lead.state || '',
      country: this.lead.country || 'India',
      pincode: this.lead.pincode || '',
      source: this.lead.source || null,
      product: (this.lead.product as LoanProductType) || null,
      description: this.lead.description || ''
    };

    this.editErrorMessage = '';
    this.editSuccessMessage = '';
    this.isEditMode = true;
  }

  cancelEdit(): void {
    this.isEditMode = false;
    this.editErrorMessage = '';
  }

  saveLeadChanges(): void {

    if (!this.leadId || !this.lead) return;

    if (
      !this.editForm.firstName.trim() ||
      !this.editForm.phone.trim()
    ) {
      this.editErrorMessage = 'First Name and Phone are required.';
      return;
    }

    this.isSavingLead = true;
    this.editErrorMessage = '';

    this.leadService.updateLead(this.leadId, this.editForm).subscribe({
      next: (updatedLead) => {

        this.lead = { ...this.lead!, ...updatedLead };

        this.isSavingLead = false;
        this.isEditMode = false;

        this.editSuccessMessage =
          'Lead details updated successfully.';

        setTimeout(() => {
          this.editSuccessMessage = '';
        }, 3000);
      },
      error: (err) => {

        this.isSavingLead = false;

        this.editErrorMessage =
          err?.error?.message ||
          'Lead update failed. Please try again.';

        console.error(err);
      }
    });
  }
backToTeamEnquiries(): void {
  this.router.navigateByUrl(this.previousUrl);
}


  // ==========================================
  // STATUS CHANGE
  // ==========================================

  changeStatus(newStatus: string): void {

    if (!this.leadId || !this.lead) return;
    if (this.lead.status === newStatus) return;

    this.isUpdatingStatus = true;
    this.statusSuccessMessage = '';

    this.leadService.updateLeadStatus(this.leadId, newStatus).subscribe({
      next: () => {

        this.isUpdatingStatus = false;

        if (this.lead) {
          this.lead.status = newStatus;
        }

        this.statusSuccessMessage =
          `Status changed to ${newStatus.replace('_', ' ')}`;

        setTimeout(() => {
          this.statusSuccessMessage = '';
        }, 3000);

        this.statusHistory = [];

        if (this.activeTab === 'status-history') {
          this.loadStatusHistory();
        }
      },
      error: (err) => {

        this.isUpdatingStatus = false;

        alert(err?.error?.message || 'Failed to change status');
        console.error(err);
      }
    });
  }

  // ==========================================
  // STATUS HISTORY
  // ==========================================

  loadStatusHistory(): void {

    if (!this.leadId) return;

    this.statusHistoryLoading = true;
    this.statusHistoryError = '';

    this.leadService.getStatusHistory(this.leadId).subscribe({
      next: (res) => {

        this.statusHistory = (res || []).sort(
          (a, b) =>
            new Date(b.changedAt).getTime() -
            new Date(a.changedAt).getTime()
        );

        this.statusHistoryLoading = false;
      },
      error: (err) => {

        this.statusHistoryError =
          'Status history load zali nahi.';

        this.statusHistoryLoading = false;
        console.error(err);
      }
    });
  }

  // ==========================================
  // ACTIVITIES
  // ==========================================

  loadActivities(): void {

    if (!this.leadId) return;

    this.activitiesLoading = true;
    this.activitiesError = '';

    this.leadService.getActivitiesByLeadId(this.leadId).subscribe({
      next: (res) => {

        this.activities = (res || []).sort(
          (a, b) =>
            new Date(b.activityDateTime).getTime() -
            new Date(a.activityDateTime).getTime()
        );

        this.activitiesLoading = false;
      },
      error: (err) => {

        this.activitiesError =
          'Activity history load zali nahi.';

        this.activitiesLoading = false;
        console.error(err);
      }
    });
  }

  saveActivity(): void {

    if (
      !this.leadId ||
      !this.actionDescription.trim() ||
      !this.actionType
    ) {
      return;
    }

    const request = {
      type: this.actionType as
        | 'CALL'
        | 'WHATSAPP'
        | 'EMAIL'
        | 'TEXT'
        | 'MEETING'
        | 'OTHER',

      description: this.actionDescription.trim()
    };

    this.leadService.createActivity(this.leadId, request).subscribe({
      next: () => {

        this.showActionModal = false;
        this.actionDescription = '';

        this.setActiveTab('history');
        this.loadActivities();
      },
      error: (err) => {

        if (err.status === 401) {
          alert('Session expired. Please login again.');
        } else {
          alert('Activity save zali nahi. Please try again.');
        }

        console.error(err);
      }
    });
  }

  // ==========================================
  // NOTES
  // ==========================================

  loadNotes(): void {

    if (!this.leadId) return;

    this.notesLoading = true;
    this.notesError = '';

    this.leadService.getNotesByLeadId(this.leadId).subscribe({
      next: (res) => {

        this.notes = (res || []).sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
        );

        this.notesLoading = false;
      },
      error: (err) => {

        this.notesError = 'Notes load zale nahit.';
        this.notesLoading = false;

        console.error(err);
      }
    });
  }

  saveNote(): void {

    if (!this.newNoteContent.trim() || !this.leadId) return;

    this.isSavingNote = true;

    this.leadService.createNote(
      this.leadId,
      this.newNoteContent
    ).subscribe({
      next: (createdNote) => {

        this.notes = [createdNote, ...this.notes];
        this.newNoteContent = '';
        this.isSavingNote = false;
      },
      error: (err) => {

        alert('Note save zali nahi.');

        this.isSavingNote = false;
        console.error(err);
      }
    });
  }

  startEditNote(note: LeadNote): void {
    this.editingNoteId = note.id;
    this.editingNoteContent = note.content;
  }

  cancelEditNote(): void {
    this.editingNoteId = null;
    this.editingNoteContent = '';
  }

  updateNote(): void {

    if (
      !this.editingNoteId ||
      !this.editingNoteContent.trim()
    ) {
      return;
    }

    this.leadService.updateNote(
      this.editingNoteId,
      this.editingNoteContent
    ).subscribe({
      next: (updatedNote) => {

        this.notes = this.notes.map(n =>
          n.id === updatedNote.id ? updatedNote : n
        );

        this.editingNoteId = null;
        this.editingNoteContent = '';
      },
      error: (err) => {

        alert('Note update zali nahi.');
        console.error(err);
      }
    });
  }

  deleteNote(noteId: number): void {

    if (!confirm('Are you sure you want to delete this note?')) {
      return;
    }

    this.leadService.deleteNote(noteId).subscribe({
      next: () => {
        this.notes = this.notes.filter(n => n.id !== noteId);
      },
      error: (err) => {
        alert('Note delete zali nahi.');
        console.error(err);
      }
    });
  }

  // ==========================================
  // TAB SWITCHING
  // ==========================================

  setActiveTab(tabId: string): void {

    this.activeTab = tabId;

    if (
      tabId === 'notes' &&
      this.notes.length === 0 &&
      !this.notesLoading
    ) {
      this.loadNotes();
    }

    if (
      tabId === 'history' &&
      this.activities.length === 0 &&
      !this.activitiesLoading
    ) {
      this.loadActivities();
    }

    if (
      tabId === 'status-history' &&
      this.statusHistory.length === 0 &&
      !this.statusHistoryLoading
    ) {
      this.loadStatusHistory();
    }
  }

  // ==========================================
  // ACTION MODAL
  // ==========================================

  openActionModal(type: string): void {

    this.actionType = type;
    this.actionDescription = '';
    this.showActionModal = true;
  }

  // ==========================================
  // CALL MODAL
  // ==========================================

  makeCall(): void {

    if (!this.lead?.phone) return;

    window.location.href = `tel:${this.lead.phone}`;

    this.showCallModal = true;
    this.callSeconds = 0;
    this.callNotes = '';
    this.callOutcome = '';

    this.startCallTimer();
  }

  startCallTimer(): void {

    if (this.callTimerInterval) {
      clearInterval(this.callTimerInterval);
    }

    this.callTimerInterval = setInterval(() => {

      this.callSeconds++;

      if (this.callSeconds >= 1800) {
        this.stopCallTimer();
        this.closeCallModal();
      }

    }, 1000);
  }

  stopCallTimer(): void {

    if (this.callTimerInterval) {
      clearInterval(this.callTimerInterval);
      this.callTimerInterval = null;
    }
  }

  get formattedCallDuration(): string {

    const mins = Math.floor(this.callSeconds / 60);
    const secs = this.callSeconds % 60;

    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  }

  closeCallModal(): void {

    this.stopCallTimer();

    this.showCallModal = false;
    this.callSeconds = 0;
    this.callNotes = '';
    this.callOutcome = '';
  }

saveCallLog(): void {
  if (!this.leadId || !this.callOutcome) {
    alert('Please select a call outcome.');
    return;
  }

  this.isLoggingCall = true;

  const outcome = this.callOutcome;

  const request = {
    type: 'CALL' as const,
    description:
      `Call outcome: ${outcome.replace(/_/g, ' ')} | ` +
      `Duration: ${this.formattedCallDuration} | ` +
      `Notes: ${this.callNotes || 'No notes'}`
  };

  // First update main lead status automatically
  this.leadService.updateCallOutcome(
    this.leadId,
    outcome
  ).subscribe({

    next: (updatedLead) => {

      if (this.lead) {
        this.lead.status = updatedLead.status;
        this.loadStatusHistory();
      }

      // Then save call activity
      this.leadService.createActivity(
        this.leadId!,
        request
      ).subscribe({

        next: () => {
          this.isLoggingCall = false;
          this.stopCallTimer();
          this.showCallModal = false;

          this.callNotes = '';
          this.callOutcome = '';

          this.setActiveTab('history');
          this.loadActivities();

          alert(
            `Call logged successfully. Lead status updated to ${updatedLead.status}.`
          );
        },

        error: (err) => {
          this.isLoggingCall = false;
          console.error(err);

          alert(
            'Lead status updated, but call activity could not be saved.'
          );
        }
      });
    },

    error: (err) => {
      this.isLoggingCall = false;
      console.error(err);

      alert(
        err?.error?.message ||
        'Failed to update lead status.'
      );
    }
  });
}

  // ==========================================
// SCHEDULE CALL MANAGEMENT
// ==========================================

loadScheduledCalls(): void {

  if (!this.leadId) return;

  this.scheduledCallsLoading = true;
  this.scheduledCallsError = '';

  this.leadService.getScheduledCallsByLead(this.leadId).subscribe({
    next: (res) => {

      this.scheduledCalls = (res || []).sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() -
          new Date(b.scheduledAt).getTime()
      );

      this.scheduledCallsLoading = false;
    },
    error: (err) => {

      this.scheduledCallsError = 'Scheduled calls load is not here';
      this.scheduledCallsLoading = false;

      console.error('Scheduled Calls Error:', err);
    }
  });
}


openScheduleCallModal(): void {

  this.editingScheduledCallId = null;
  this.scheduleCallDateTime = '';
  this.scheduleCallReminderMinutes = 15;
  this.scheduleCallNotes = '';

  this.showScheduleCallModal = true;
}


editScheduledCall(call: ScheduledCall): void {

  this.editingScheduledCallId = call.id;

  this.scheduleCallDateTime = call.scheduledAt?.substring(0, 16) || '';

  this.scheduleCallReminderMinutes = Math.max(
    0,
    Math.round(
      (new Date(call.scheduledAt).getTime() -
       new Date(call.reminderAt).getTime()) / 60000
    )
  );

  this.scheduleCallNotes = call.notes || '';

  this.showScheduleCallModal = true;
}


closeScheduleCallModal(): void {

  this.showScheduleCallModal = false;
  this.editingScheduledCallId = null;
}


private toLocalDateTimeString(date: Date): string {

  const pad = (value: number) => String(value).padStart(2, '0');

  return (
    date.getFullYear() + '-' +
    pad(date.getMonth() + 1) + '-' +
    pad(date.getDate()) + 'T' +
    pad(date.getHours()) + ':' +
    pad(date.getMinutes()) + ':' +
    pad(date.getSeconds())
  );
}


saveScheduledCall(): void {

  if (!this.leadId || !this.scheduleCallDateTime) {
    alert('Please select call date and time.');
    return;
  }

  const scheduledDate = new Date(this.scheduleCallDateTime);

  if (Number.isNaN(scheduledDate.getTime())) {
    alert('Please select a valid date and time.');
    return;
  }

  if (scheduledDate.getTime() <= Date.now()) {
    alert('Please select a future date and time.');
    return;
  }

  const reminderDate = new Date(
    scheduledDate.getTime() -
    this.scheduleCallReminderMinutes * 60 * 1000
  );

  const request: ScheduledCallRequest = {
    leadId: this.leadId,
    scheduledAt: this.toLocalDateTimeString(scheduledDate),
    reminderAt: this.toLocalDateTimeString(reminderDate),
    notes: this.scheduleCallNotes.trim()
  };

  this.isSavingScheduledCall = true;

  const request$ = this.editingScheduledCallId
    ? this.leadService.updateScheduledCall(
        this.editingScheduledCallId,
        request
      )
    : this.leadService.createScheduledCall(request);
const isEditing = this.editingScheduledCallId !== null;
  request$.subscribe({

    next: () => {

      this.isSavingScheduledCall = false;
      this.closeScheduleCallModal();

      this.loadScheduledCalls();

      alert(
        this.editingScheduledCallId
          ? 'Scheduled call updated successfully.'
          : 'Call scheduled successfully.'
      );
    },

    error: (err) => {

      this.isSavingScheduledCall = false;

      console.error('Schedule Call Save Error:', err);

      alert(
        err?.error?.message ||
        'Unable to save scheduled call. Please try again.'
      );
    }
  });
}


cancelScheduledCall(call: ScheduledCall): void {

  if (!confirm('Are you sure you want to cancel this scheduled call?')) {
    return;
  }

  this.leadService.cancelScheduledCall(call.id).subscribe({

    next: () => {
      this.loadScheduledCalls();
    },

    error: (err) => {
      console.error(err);
      alert('Unable to cancel scheduled call.');
    }
  });
}


completeScheduledCall(call: ScheduledCall): void {

  if (!confirm('Mark this call as completed?')) {
    return;
  }

  this.leadService.completeScheduledCall(call.id).subscribe({

    next: () => {
      this.loadScheduledCalls();
    },

    error: (err) => {
      console.error(err);
      alert('Unable to complete scheduled call.');
    }
  });
}

  // ==========================================
  // FOLLOW-UP
  // ==========================================

  openFollowUpModal(): void {
    this.showFollowUpModal = true;
    this.followUpDate = '';
  }

saveFollowUp(): void {

  if (!this.leadId) {
    alert('Lead not found.');
    return;
  }

  if (!this.followUpDate || !this.followUpPurpose.trim()) {
    alert('Please enter follow-up date and purpose.');
    return;
  }

  const scheduledDate = new Date(this.followUpDate);

  if (Number.isNaN(scheduledDate.getTime()) ||
      scheduledDate.getTime() <= Date.now()) {
    alert('Please select a valid future date and time.');
    return;
  }

  let reminderAt: string | undefined;

  if (this.followUpReminder) {

    const reminderDate = new Date(this.followUpReminder);

    if (Number.isNaN(reminderDate.getTime())) {
      alert('Please select a valid reminder date and time.');
      return;
    }

    if (reminderDate >= scheduledDate) {
      alert('Reminder must be before follow-up date and time.');
      return;
    }

    reminderAt = this.toLocalDateTimeString(reminderDate);
  }

  const request: FollowUp = {
    leadId: this.leadId,
    type: this.followUpType,
    scheduledAt: this.toLocalDateTimeString(scheduledDate),
    reminderAt: reminderAt,
    purpose: this.followUpPurpose.trim(),
    notes: this.followUpNotes.trim(),
    status: 'PENDING'
  };

  this.isSavingFollowUp = true;

  this.followUpService.createFollowUp(request).subscribe({

    next: (response) => {

      this.isSavingFollowUp = false;
      this.showFollowUpModal = false;

      this.followUpDate = '';
      this.followUpType = 'CALL';
      this.followUpPurpose = '';
      this.followUpNotes = '';
      this.followUpReminder = '';

      alert('Follow-up created successfully!');

    },

    error: (err) => {

      this.isSavingFollowUp = false;

      console.error('Follow-up Save Error:', err);

      alert(
        err?.error?.message ||
        'Unable to create follow-up. Please try again.'
      );
    }
  });
}
// ==========================================
// SCHEDULE CALL
// ==========================================

showScheduleCallModal = false;

scheduledCalls: ScheduledCall[] = [];
scheduledCallsLoading = false;
scheduledCallsError = '';

isSavingScheduledCall = false;

editingScheduledCallId: number | null = null;

scheduleCallDateTime = '';
scheduleCallReminderMinutes = 15;
scheduleCallNotes = '';

reminderOptions = [
  { label: 'At call time', value: 0 },
  { label: '5 minutes before', value: 5 },
  { label: '15 minutes before', value: 15 },
  { label: '30 minutes before', value: 30 },
  { label: '1 hour before', value: 60 }
];
  // ==========================================
  // CUSTOMER CONVERSION
  // ==========================================

  openConvertForm(): void {

    if (!this.lead) return;

    this.customerForm = {

      firstName: this.lead.firstName || '',
      lastName: this.lead.lastName || '',
      email: this.lead.email || '',
      phone: this.lead.phone || '',
      alternatePhone: '',

      dateOfBirth: '',
      gender: '',
      maritalStatus: '',
      panNumber: '',
      aadhaarNumber: '',
      photoUrl: '',
      permanentAddress: '',

      addressLine1: (this.lead as any).addressLine1 || '',
      addressLine2: (this.lead as any).addressLine2 || '',
      city: this.lead.city || '',
      state: (this.lead as any).state || '',
      country: (this.lead as any).country || 'India',
      pincode: (this.lead as any).pincode || '',

      employmentType: '',
      companyName: this.lead.companyName || '',
      designation: '',
      experienceYears: undefined,
      itrFiled: false,

      loanType: this.lead.product || '',
      loanPurpose: '',
      loanAmount: undefined,
      tenureMonths: undefined,
      interestRate: undefined,

      monthlyIncome: undefined,
      propertyValue: undefined,
      existingEmi: undefined,
      cibilScore: undefined,
      otherIncome: undefined,
      expectedEmi: undefined,
      downPayment: undefined,

      previousLoanTaken: false,
      previousLoanType: '',
      previousLoanLender: '',
      previousLoanAmount: undefined,
      previousLoanEmi: undefined,
      previousLoanTenure: undefined,
      previousLoanReason: '',
      previousLoanStatus: '',
      previousRepaymentHistory: '',

      urgency: 'MEDIUM',

      docPanCard: false,
      docAadhaarCard: false,
      docSalarySlips: false,
      docBankStatement: false,
      docItr: false,
      docPropertyPapers: false,
      docPhoto: false,

      bankName: '',
      accountNumber: '',
      loanStatus: 'PENDING',

      leadSource: this.lead.source || '',
      notes: '',
      nextFollowUp: ''
    };

    this.showCustomerForm = true;
  }

  closeConvertForm(): void {
    this.showCustomerForm = false;
  }

 saveCustomer(): void {

  if (!this.leadId) return;

  if (
    !this.customerForm.firstName ||
    !this.customerForm.phone
  ) {
    alert('First name and phone are required.');
    return;
  }

  // Convert all amount fields into actual rupees
  Object.keys(this.amountDisplay).forEach(field => {
    this.updateAmount(field);
  });

  this.isConverting = true;

  this.customerService.convertLeadToCustomer(
    this.leadId,
    this.customerForm
  ).subscribe({
    next: (customer) => {

      this.isConverting = false;
      this.showCustomerForm = false;

      this.convertedCustomerName =
        `${customer.firstName} ${customer.lastName || ''}`.trim();

      this.convertedCustomerId = customer.id;
      this.convertedCustomerLoanType =
        customer.loanType || 'N/A';

      this.showSuccessPopup = true;

      if (this.lead) {
        this.lead.status = 'WON';
      }
    },
    error: (err) => {

      this.isConverting = false;

      alert(
        err?.error?.message ||
        'Conversion failed. Please try again.'
      );

      console.error(err);
    }
  });
}

  closeSuccessPopup(): void {
    this.showSuccessPopup = false;
  }

  goToCustomersList(): void {

    this.showSuccessPopup = false;

    this.router.navigate(['/customers']);
  }

  // ==========================================
  // EMI CALCULATOR
  // ==========================================

  get calculatedEmi(): number {

    const p = this.customerForm.loanAmount;
    const r = this.customerForm.interestRate;
    const n = this.customerForm.tenureMonths;

    if (!p || !r || !n) return 0;

    const monthlyRate = r / (12 * 100);

    const emi =
      (p * monthlyRate * Math.pow(1 + monthlyRate, n)) /
      (Math.pow(1 + monthlyRate, n) - 1);

    return Math.round(emi);
  }

  get totalPayment(): number {
    return this.calculatedEmi *
      (this.customerForm.tenureMonths || 0);
  }

  get totalInterest(): number {
    return this.totalPayment -
      (this.customerForm.loanAmount || 0);
  }

  // Annual Income Preview
  get formTotalAnnualIncome(): number {

    const monthly =
      (Number(this.customerForm.monthlyIncome) || 0) +
      (Number(this.customerForm.otherIncome) || 0);

    return monthly * 12;
  }

  // ==========================================
  // HELPERS
  // ==========================================

  get fullName(): string {
    return this.lead
      ? `${this.lead.firstName} ${this.lead.lastName}`
      : '';
  }

  get whatsappUrl(): string {

    const phone =
      this.lead?.phone?.replace(/\D/g, '') ?? '';

    return `https://wa.me/${phone}`;
  }

  goBack(): void {
    this.router.navigate(['/leads']);
  }
}
