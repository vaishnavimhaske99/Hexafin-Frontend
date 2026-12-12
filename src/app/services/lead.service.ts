
import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpHeaders,
  HttpParams
} from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { LeadDateSummary } from '../pages/leads/leads.component';

export type LoanProductType =
  | 'HOME_LOAN'
  | 'PERSONAL_LOAN'
  | 'BUSINESS_LOAN'
  | 'LOAN_AGAINST_PROPERTY'
  | 'CAR_LOAN'
  | 'LOAN_AGAINST_SECURITIES';

// ==========================================
// LEAD INTERFACE
// ==========================================

export interface Lead {
  id: number;
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  source: string;
  product: LoanProductType | null;
  status: string;
  description: string;
  assignedToId: number | null;
  assignedToName: string | null;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// PAGINATION RESPONSE
// ==========================================

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  numberOfElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

// ==========================================
// SALES USER INTERFACE
// ==========================================

export interface SalesUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  status: string;
  assignedLeadCount: number;
}

// ==========================================
// CREATE LEAD REQUEST
// ==========================================

export interface CreateLeadRequest {
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  source: string | null;
  product: LoanProductType | null;
  description: string;
}

// ==========================================
// OLD BULK UPLOAD RESPONSE
// ==========================================

export interface BulkUploadResponse {
  totalRows: number;
  successCount: number;
  failedCount: number;
  skippedCount: number;
  errors: string[];
}

// ==========================================
// LEAD ACTIVITY
// ==========================================

export interface LeadActivity {
  id: number;
  leadId: number;
  type: 'CALL' | 'WHATSAPP' | 'EMAIL' | 'TEXT' | 'MEETING' | 'OTHER';
  activityDateTime: string;
  createdAt: string;
  createdById: number | null;
  createdByName: string | null;
  description: string;
}

export interface CreateActivityRequest {
  type: 'CALL' | 'WHATSAPP' | 'EMAIL' | 'TEXT' | 'MEETING' | 'OTHER';
  description: string;
  activityDateTime?: string;
}

// ==========================================
// LEAD NOTES
// ==========================================

export interface LeadNote {
  id: number;
  leadId: number;
  content: string;
  createdById?: number;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadNoteRequest {
  content: string;
}
// ==========================================
// SCHEDULED CALL
// ==========================================

export interface ScheduledCall {
  id: number;
  leadId: number;
  scheduledById: number;
  scheduledAt: string;
  reminderAt: string;
  notes: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  reminderSent: boolean;
}

export interface ScheduledCallRequest {
  leadId: number;
  scheduledAt: string;
  reminderAt: string;
  notes: string;
}
// ==========================================
// RAW LEAD
// ==========================================

export type LeadImportStatus =
  | 'RAW'
  | 'VALIDATED'
  | 'IMPORTED'
  | 'FAILED';

export interface RawLead extends Lead {
  raw: boolean;
  importStatus: LeadImportStatus;
}

// ==========================================
// SMART LEAD IMPORT RESPONSE
// ==========================================

export interface LeadImportSaveResponse {
  message: string;
  batchId: number;
  totalRows: number;
  savedCount: number;
  duplicateCount: number;
  failedCount: number;
  skippedCount: number;
  errors: string[];
}

// ==========================================
// SMART LEAD IMPORT PREVIEW
// ==========================================

export interface LeadImportPreview {
  headers: string[];
  autoMappings: { [key: string]: string };
  unknownColumns: string[];
  previewRows: { [key: string]: string }[];
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  warnings: string[];
}

// ==========================================
// IMPORT BATCH ROW
// ==========================================

export interface ImportBatchRow {
  leadId: number;
  rawData: { [key: string]: any };
  assignedToId: number | null;
  assignedToName: string | null;
}

export interface LeadFilter {
  enquiryIdFrom?: number | null;
  enquiryIdTo?: number | null;
  assignmentStatus?: 'ALL' | 'ASSIGNED' | 'UNASSIGNED';
  assignedToId?: number | null;
  importBatchId?: number | null;
  status?: string | null;
  product?: LoanProductType | null;
  search?: string | null;
}



// ==========================================
// IMPORT BATCH HISTORY
// ==========================================

export interface ImportBatchHistory {
  id: number;
  fileName: string;
  sheetName: string;
  createdAt: string;
  totalRows: number;
  savedCount: number;
  uploadedById: number | null;
  uploadedByName: string | null;
  uploadedByEmail: string | null;
}


// ==========================================
// IMPORT BATCH RESPONSE
// ==========================================

export interface ImportBatchResponse {
  batchId: number;
  fileName: string;
  headers: string[];
  rows: ImportBatchRow[];
  currentPage: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
}

// ==========================================
// LEAD SERVICE
// ==========================================

@Injectable({
  providedIn: 'root'
})
export class LeadService {

  private readonly apiUrl = 'https://api.hexafin.cloud/api/leads';
  private readonly adminUrl = 'https://api.hexafin.cloud/api/admin';
private readonly scheduledCallUrl =
  'https://api.hexafin.cloud/api/scheduled-calls';
  private readonly emailAccountUrl =
  'https://api.hexafin.cloud/api/email-account';
  private readonly emailCampaignUrl =
  'https://api.hexafin.cloud/api/email-campaign';
private readonly defaultPageSize = 100;

  constructor(private http: HttpClient) {}

  // ==========================================
  // AUTH HEADERS
  // ==========================================

  private getAuthHeaders(): HttpHeaders {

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

  // ==========================================
  // PAGINATION PARAMS
  // ==========================================

  private getPageParams(
    page: number = 0,
    size: number = this.defaultPageSize
  ): HttpParams {

    return new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
  }

  // ==========================================
  // ACTIVITY API METHODS
  // ==========================================

  createActivity(
    leadId: number,
    request: CreateActivityRequest
  ): Observable<LeadActivity> {

    return this.http.post<LeadActivity>(
      `${this.apiUrl}/${leadId}/activities`,
      request,
      { headers: this.getAuthHeaders() }
    );
  }

  updateActivity(
    activityId: number,
    request: CreateActivityRequest
  ): Observable<LeadActivity> {

    return this.http.put<LeadActivity>(
      `${this.apiUrl}/activities/${activityId}`,
      request,
      { headers: this.getAuthHeaders() }
    );
  }

  getLeadsByAssignedTo(userId: number): Observable<Lead[]> {

    return this.getLeadsByAssignedToPage(userId)
      .pipe(map(response => response.content));
  }

  getLeadsAssignedToUser(userId: number): Observable<Lead[]> {

    return this.getLeadsByAssignedTo(userId);
  }

  getLeadsByAssignedToPage(
    userId: number,
    page: number = 0,
    size: number = this.defaultPageSize
  ): Observable<PageResponse<Lead>> {

    return this.http.get<PageResponse<Lead>>(
      `${this.apiUrl}/assigned-to/${userId}`,
      {
        headers: this.getAuthHeaders(),
        params: this.getPageParams(page, size)
      }
    );
  }

  deleteActivity(activityId: number): Observable<void> {

    return this.http.delete<void>(
      `${this.apiUrl}/activities/${activityId}`,
      { headers: this.getAuthHeaders() }
    );
  }

getImportBatches(): Observable<ImportBatchHistory[]> {
  return this.http.get<ImportBatchHistory[]>(
    `${this.apiUrl}/import-batches`,
    { headers: this.getAuthHeaders() }
  );
}

// ==========================================
// EMAIL ACCOUNT APIs
// ==========================================
sendEmailCampaign(
  leadIds: number[],
  subject: string,
  body: string
): Observable<any> {
  return this.http.post(
    `${this.emailCampaignUrl}/send`,
    {
      leadIds,
      subject,
      body
    },
    {
      headers: this.getAuthHeaders()
    }
  );
}
connectEmailAccount(email: string, password: string): Observable<any> {

  return this.http.post(
    `${this.emailAccountUrl}/connect`,
    { email, password },
    { headers: this.getAuthHeaders() }
  );
}

getMyEmailAccount(): Observable<any> {

  return this.http.get(
    `${this.emailAccountUrl}/me`,
    { headers: this.getAuthHeaders() }
  );
}

// ==========================================
// ADVANCED FILTERED LEADS - PAGINATED
// ==========================================

getFilteredLeads(
  filter: LeadFilter,
  page: number = 0,
  size: number = this.defaultPageSize
): Observable<PageResponse<Lead>> {

  let params = this.getPageParams(page, size);

  if (filter.enquiryIdFrom != null) {
    params = params.set(
      'enquiryIdFrom',
      filter.enquiryIdFrom.toString()
    );
  }

  if (filter.enquiryIdTo != null) {
    params = params.set(
      'enquiryIdTo',
      filter.enquiryIdTo.toString()
    );
  }

  if (filter.assignmentStatus) {
    params = params.set(
      'assignmentStatus',
      filter.assignmentStatus
    );
  }

  if (filter.assignedToId != null) {
    params = params.set(
      'assignedToId',
      filter.assignedToId.toString()
    );
  }

  if (filter.importBatchId != null) {
    params = params.set(
      'importBatchId',
      filter.importBatchId.toString()
    );
  }

  if (filter.status) {
    params = params.set('status', filter.status);
  }

  if (filter.product) {
    params = params.set('product', filter.product);
  }

  if (filter.search?.trim()) {
    params = params.set('search', filter.search.trim());
  }

  return this.http.get<PageResponse<Lead>>(
    `${this.apiUrl}/filtered`,
    {
      headers: this.getAuthHeaders(),
      params
    }
  );
}

// ==========================================
// DAY / MONTH / YEAR ENQUIRY SUMMARY API
// ==========================================

getLeadDateSummary(
  filter: LeadFilter,
  groupBy: 'DAY' | 'MONTH' | 'YEAR'
): Observable<LeadDateSummary[]> {

  let params = new HttpParams()
    .set('groupBy', groupBy)
    .set('assignmentStatus', filter.assignmentStatus || 'ALL');

  if (filter.enquiryIdFrom != null) {
    params = params.set('enquiryIdFrom', filter.enquiryIdFrom.toString());
  }

  if (filter.enquiryIdTo != null) {
    params = params.set('enquiryIdTo', filter.enquiryIdTo.toString());
  }

  if (filter.assignedToId != null) {
    params = params.set('assignedToId', filter.assignedToId.toString());
  }

  if (filter.importBatchId != null) {
    params = params.set('importBatchId', filter.importBatchId.toString());
  }

  if (filter.status) {
    params = params.set('status', filter.status);
  }

  if (filter.product) {
    params = params.set('product', filter.product);
  }

  if (filter.search?.trim()) {
    params = params.set('search', filter.search.trim());
  }

  return this.http.get<LeadDateSummary[]>(
    `${this.apiUrl}/date-summary`,
    {
      headers: this.getAuthHeaders(),
      params
    }
  );
}

  // ==========================================
  // LEAD STATUS APIs
  // ==========================================

  updateLeadStatus(leadId: number, status: string): Observable<any> {

    return this.http.put<any>(
      `${this.apiUrl}/${leadId}/status`,
      { status },
      { headers: this.getAuthHeaders() }
    );
  }

  getStatusHistory(leadId: number): Observable<any[]> {

    return this.http.get<any[]>(
      `${this.apiUrl}/${leadId}/status-history`,
      { headers: this.getAuthHeaders() }
    );
  }

  // ==========================================
  // RAW LEAD MANAGEMENT APIs
  // ==========================================

  // OLD METHOD - FIRST PAGE ONLY

  getRawLeads(): Observable<RawLead[]> {

    return this.getRawLeadsPage()
      .pipe(map(response => response.content));
  }

  // NEW PAGINATED METHOD

  getRawLeadsPage(
    page: number = 0,
    size: number = this.defaultPageSize
  ): Observable<PageResponse<RawLead>> {

    return this.http.get<PageResponse<RawLead>>(
      `${this.apiUrl}/raw`,
      {
        headers: this.getAuthHeaders(),
        params: this.getPageParams(page, size)
      }
    );
  }

  // OLD METHOD - FIRST PAGE ONLY

  getRawLeadsByStatus(
    status: LeadImportStatus
  ): Observable<RawLead[]> {

    return this.getRawLeadsByStatusPage(status)
      .pipe(map(response => response.content));
  }

  // NEW PAGINATED METHOD

  getRawLeadsByStatusPage(
    status: LeadImportStatus,
    page: number = 0,
    size: number = this.defaultPageSize
  ): Observable<PageResponse<RawLead>> {

    return this.http.get<PageResponse<RawLead>>(
      `${this.apiUrl}/raw/status/${status}`,
      {
        headers: this.getAuthHeaders(),
        params: this.getPageParams(page, size)
      }
    );
  }

  getRawLeadsCount(): Observable<number> {

    return this.http.get<number>(
      `${this.apiUrl}/raw/count`,
      { headers: this.getAuthHeaders() }
    );
  }

  // ==========================================
  // SMART LEAD IMPORT APIs
  // ==========================================

  // PREVIEW EXCEL / CSV

  previewRawLeadImport(file: File): Observable<LeadImportPreview> {

    const formData = new FormData();
    formData.append('file', file);

    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt') ||
      '';

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.post<LeadImportPreview>(
      `${this.apiUrl}/import/preview`,
      formData,
      { headers }
    );
  }

  // SAVE IMPORT DATA

  saveRawLeadImport(file: File): Observable<LeadImportSaveResponse> {

    const formData = new FormData();
    formData.append('file', file);

    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt') ||
      '';

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.post<LeadImportSaveResponse>(
      `${this.apiUrl}/import/save-raw`,
      formData,
      { headers }
    );
  }

  // ==========================================
  // GET BATCH-WISE IMPORTED LEADS
  // ==========================================

getImportBatchLeads(
  batchId: number,
  page: number = 0,
  size: number = 100,
  search?: string,
  enquiryId?: number | null
): Observable<ImportBatchResponse> {

  let params = this.getPageParams(page, size);

  if (search?.trim()) {
    params = params.set('search', search.trim());
  }

  if (enquiryId != null) {
    params = params.set('enquiryId', enquiryId.toString());
  }

  return this.http.get<ImportBatchResponse>(
    `${this.apiUrl}/import-batches/${batchId}/leads`,
    {
      headers: this.getAuthHeaders(),
      params
    }
  );
}

  // ==========================================
  // LEAD LIST APIs
  // ==========================================

  // OLD METHOD - FIRST PAGE ONLY

getMyLeads(): Observable<Lead[]> {
  return this.getMyLeadsPage(0, 100)
    .pipe(map(response => response.content));
}

  // NEW PAGINATED METHOD

  getMyLeadsPage(
    page: number = 0,
    size: number = this.defaultPageSize
  ): Observable<PageResponse<Lead>> {

    return this.http.get<PageResponse<Lead>>(
      `${this.apiUrl}/my-leads`,
      {
        headers: this.getAuthHeaders(),
        params: this.getPageParams(page, size)
      }
    );
  }

  // OLD METHOD - FIRST PAGE ONLY

  getLeadsBySalesUser(userId: number): Observable<Lead[]> {

    return this.getLeadsBySalesUserPage(userId)
      .pipe(map(response => response.content));
  }

  // NEW PAGINATED METHOD

  getLeadsBySalesUserPage(
    userId: number,
    page: number = 0,
    size: number = this.defaultPageSize
  ): Observable<PageResponse<Lead>> {

    return this.http.get<PageResponse<Lead>>(
      `${this.apiUrl}/sales-user/${userId}`,
      {
        headers: this.getAuthHeaders(),
        params: this.getPageParams(page, size)
      }
    );
  }

  // OLD METHOD - FIRST PAGE ONLY

  getAllLeads(): Observable<Lead[]> {

    return this.getAllLeadsPage()
      .pipe(map(response => response.content));
  }

  // NEW PAGINATED METHOD

  getAllLeadsPage(
    page: number = 0,
    size: number = this.defaultPageSize
  ): Observable<PageResponse<Lead>> {

    return this.http.get<PageResponse<Lead>>(
      this.apiUrl,
      {
        headers: this.getAuthHeaders(),
        params: this.getPageParams(page, size)
      }
    );
  }

  // TEAM LEADS - PAGINATED

  getTeamLeadsPage(
    page: number = 0,
    size: number = this.defaultPageSize
  ): Observable<PageResponse<Lead>> {

    return this.http.get<PageResponse<Lead>>(
      `${this.apiUrl}/team-leads`,
      {
        headers: this.getAuthHeaders(),
        params: this.getPageParams(page, size)
      }
    );
  }

  getLeadById(id: number): Observable<Lead> {

    return this.http.get<Lead>(
      `${this.apiUrl}/${id}`,
      { headers: this.getAuthHeaders() }
    );
  }

  getActivitiesByLeadId(leadId: number): Observable<LeadActivity[]> {

    return this.http.get<LeadActivity[]>(
      `${this.apiUrl}/${leadId}/activities`,
      { headers: this.getAuthHeaders() }
    );
  }

  // ==========================================
  // SALES USERS APIs
  // ==========================================

  getSalesUsers(): Observable<SalesUser[]> {

    return this.http.get<SalesUser[]>(
      `${this.adminUrl}/sales-users`,
      { headers: this.getAuthHeaders() }
    );
  }

  getSalesUserLeads(userId: number): Observable<Lead[]> {

    return this.http.get<Lead[]>(
      `${this.adminUrl}/sales-users/${userId}/leads`,
      { headers: this.getAuthHeaders() }
    );
  }


  // RENAME SHEET
renameImportBatch(batchId: number, sheetName: string): Observable<any> {
  return this.http.put(
    `${this.apiUrl}/import-batches/${batchId}/rename`,
    { sheetName },
    { headers: this.getAuthHeaders() }
  );
}

// DELETE SHEET WITH ALL ITS LEADS
deleteImportBatch(batchId: number): Observable<any> {
  return this.http.delete(
    `${this.apiUrl}/import-batches/${batchId}`,
    { headers: this.getAuthHeaders() }
  );
}

// BULK ASSIGN
bulkAssignLeads(
  leadIds: number[],
  assignedToId: number
): Observable<any> {
  return this.http.put(
    `${this.apiUrl}/bulk-assign`,
    { leadIds, assignedToId },
    { headers: this.getAuthHeaders() }
  );
}

// BULK DELETE
bulkDeleteLeads(leadIds: number[]): Observable<any> {
  return this.http.request(
    'DELETE',
    `${this.apiUrl}/bulk-delete`,
    {
      body: { leadIds },
      headers: this.getAuthHeaders()
    }
  );
}

  // ==========================================
  // LEAD ASSIGNMENT
  // ==========================================

  assignLead(
    leadId: number,
    assignedToId: number
  ): Observable<Lead> {

    return this.http.put<Lead>(
      `${this.apiUrl}/${leadId}/assign/${assignedToId}`,
      {},
      { headers: this.getAuthHeaders() }
    );
  }

  // ==========================================
  // CREATE LEAD
  // ==========================================

  createLead(request: CreateLeadRequest): Observable<Lead> {

    return this.http.post<Lead>(
      this.apiUrl,
      request,
      { headers: this.getAuthHeaders() }
    );
  }

  // ==========================================
  // UPDATE LEAD
  // ==========================================

  updateLead(
    leadId: number,
    request: CreateLeadRequest
  ): Observable<Lead> {

    return this.http.put<Lead>(
      `${this.apiUrl}/${leadId}`,
      request,
      { headers: this.getAuthHeaders() }
    );
  }

  // ==========================================
  // DELETE LEAD
  // ==========================================

  deleteLead(leadId: number): Observable<void> {

    return this.http.delete<void>(
      `${this.apiUrl}/${leadId}`,
      { headers: this.getAuthHeaders() }
    );
  }

  // ==========================================
  // OLD BULK UPLOAD API
  // ==========================================

  bulkUploadLeads(file: File): Observable<BulkUploadResponse> {

    const formData = new FormData();
    formData.append('file', file);

    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt') ||
      '';

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.post<BulkUploadResponse>(
      `${this.apiUrl}/import`,
      formData,
      { headers }
    );
  }

  // ==========================================
  // NOTES API METHODS
  // ==========================================

  getNotesByLeadId(leadId: number): Observable<LeadNote[]> {

    return this.http.get<LeadNote[]>(
      `${this.apiUrl}/${leadId}/notes`,
      { headers: this.getAuthHeaders() }
    );
  }

  createNote(
    leadId: number,
    content: string
  ): Observable<LeadNote> {

    const body: LeadNoteRequest = { content };

    return this.http.post<LeadNote>(
      `${this.apiUrl}/${leadId}/notes`,
      body,
      { headers: this.getAuthHeaders() }
    );
  }

  updateNote(
    noteId: number,
    content: string
  ): Observable<LeadNote> {

    const body: LeadNoteRequest = { content };

    return this.http.put<LeadNote>(
      `${this.apiUrl}/notes/${noteId}`,
      body,
      { headers: this.getAuthHeaders() }
    );
  }

  deleteNote(noteId: number): Observable<void> {

    return this.http.delete<void>(
      `${this.apiUrl}/notes/${noteId}`,
      { headers: this.getAuthHeaders() }
    );
  }
// ==========================================
// SCHEDULED CALL APIs
// ==========================================

// CREATE SCHEDULED CALL

createScheduledCall(
  request: ScheduledCallRequest
): Observable<ScheduledCall> {

  return this.http.post<ScheduledCall>(
    this.scheduledCallUrl,
    request,
    { headers: this.getAuthHeaders() }
  );
}


// GET SCHEDULED CALLS BY LEAD

getScheduledCallsByLead(
  leadId: number
): Observable<ScheduledCall[]> {

  return this.http.get<ScheduledCall[]>(
    `${this.scheduledCallUrl}/lead/${leadId}`,
    { headers: this.getAuthHeaders() }
  );
}


// UPDATE SCHEDULED CALL

updateScheduledCall(
  id: number,
  request: ScheduledCallRequest
): Observable<ScheduledCall> {

  return this.http.put<ScheduledCall>(
    `${this.scheduledCallUrl}/${id}`,
    request,
    { headers: this.getAuthHeaders() }
  );
}


// CANCEL SCHEDULED CALL

cancelScheduledCall(id: number): Observable<any> {

  return this.http.delete(
    `${this.scheduledCallUrl}/${id}`,
    { headers: this.getAuthHeaders() }
  );
}


// COMPLETE SCHEDULED CALL

completeScheduledCall(id: number): Observable<ScheduledCall> {

  return this.http.put<ScheduledCall>(
    `${this.scheduledCallUrl}/${id}/complete`,
    {},
    { headers: this.getAuthHeaders() }
  );
}


// GET MY DUE REMINDERS

getMyDueReminders(): Observable<ScheduledCall[]> {

  return this.http.get<ScheduledCall[]>(
    `${this.scheduledCallUrl}/my-reminders/due`,
    { headers: this.getAuthHeaders() }
  );
}


// MARK REMINDER AS SENT

markReminderSent(id: number): Observable<ScheduledCall> {

  return this.http.put<ScheduledCall>(
    `${this.scheduledCallUrl}/${id}/reminder-sent`,
    {},
    { headers: this.getAuthHeaders() }
  );
}
}
