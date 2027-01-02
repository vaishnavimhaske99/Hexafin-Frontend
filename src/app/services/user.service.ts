
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export type UserRole = 'ADMIN' | 'MANAGER' | 'TEAM_LEAD' | 'SALES';

export interface UserResponseDTO {
  id: number;
  firstName: string;
  lastName: string | null;
  email: string;
  mobile: string | null;
  status: string;
  role: UserRole;
  reportsToId: number | null;
  reportsToName: string | null;

  // Employee Details
  employeeCode: string | null;
  profilePhotoUrl: string | null;
  designation: string | null;
  department: string | null;
  joiningDate: string | null;
  employmentType: string | null;
  alternateMobile: string | null;
  workLocation: string | null;
}

export interface UserRequestDTO {
  firstName: string;
  lastName: string | null;
  email: string;
  mobile: string | null;
  password?: string;
  role: UserRole;

  employeeCode?: string | null;
  designation?: string | null;
  department?: string | null;
  joiningDate?: string | null;
  employmentType?: string | null;
  alternateMobile?: string | null;
  workLocation?: string | null;
}

export interface UpdateHierarchyRequest {
  role: UserRole;
  reportsToId: number | null;
}

export interface OrganizationHierarchyResponse {
  ancestors: UserResponseDTO[];
  currentUser: UserResponseDTO;
  teamMembers: UserResponseDTO[];
}

export interface LeadResponseDTO {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  status: string;
  source: string;
  assignedToId: number | null;
  assignedToName: string | null;
  product: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  pincode: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private readonly apiUrl = 'https://api.hexafin.cloud/api/users';
  private readonly leadsUrl = 'https://api.hexafin.cloud/api/leads';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // =========================================
  // USER MANAGEMENT
  // =========================================

  getAllUsers(): Observable<UserResponseDTO[]> {
    return this.http.get<UserResponseDTO[]>(this.apiUrl, {
      headers: this.getHeaders()
    });
  }

  getUserById(id: number): Observable<UserResponseDTO> {
    return this.http.get<UserResponseDTO>(`${this.apiUrl}/${id}`, {
      headers: this.getHeaders()
    });
  }

  getMyProfile(): Observable<UserResponseDTO> {
    return this.http.get<UserResponseDTO>(`${this.apiUrl}/me`, {
      headers: this.getHeaders()
    });
  }

  // =========================================
  // ADMIN - CREATE USER
  // =========================================

  createUser(request: UserRequestDTO): Observable<UserResponseDTO> {
    return this.http.post<UserResponseDTO>(
      this.apiUrl,
      request,
      { headers: this.getHeaders() }
    );
  }

  createUserWithPhoto(
    request: UserRequestDTO,
    photo?: File | null
  ): Observable<UserResponseDTO> {

    const formData = new FormData();

    formData.append(
      'user',
      new Blob([JSON.stringify(request)], {
        type: 'application/json'
      })
    );

    if (photo) {
      formData.append('photo', photo, photo.name);
    }

    return this.http.post<UserResponseDTO>(
      this.apiUrl,
      formData,
      { headers: this.getHeaders() }
    );
  }

  // =========================================
  // ADMIN - UPDATE USER
  // =========================================

  updateUser(
    id: number,
    request: UserRequestDTO
  ): Observable<UserResponseDTO> {

    return this.http.put<UserResponseDTO>(
      `${this.apiUrl}/${id}`,
      request,
      { headers: this.getHeaders() }
    );
  }

  updateUserWithPhoto(
    id: number,
    request: UserRequestDTO,
    photo?: File | null
  ): Observable<UserResponseDTO> {

    const formData = new FormData();

    formData.append(
      'user',
      new Blob([JSON.stringify(request)], {
        type: 'application/json'
      })
    );

    if (photo) {
      formData.append('photo', photo, photo.name);
    }

    return this.http.put<UserResponseDTO>(
      `${this.apiUrl}/${id}`,
      formData,
      { headers: this.getHeaders() }
    );
  }

  // =========================================
  // PROFILE PHOTO - LOGGED-IN USER
  // =========================================

  updateMyProfilePhoto(photo: File): Observable<UserResponseDTO> {

    const formData = new FormData();
    formData.append('photo', photo, photo.name);

    return this.http.put<UserResponseDTO>(
      `${this.apiUrl}/me/profile-photo`,
      formData,
      { headers: this.getHeaders() }
    );
  }

  removeMyProfilePhoto(): Observable<UserResponseDTO> {
    return this.http.delete<UserResponseDTO>(
      `${this.apiUrl}/me/profile-photo`,
      { headers: this.getHeaders() }
    );
  }

  // =========================================
  // HIERARCHY
  // =========================================

  updateHierarchy(
    id: number,
    payload: UpdateHierarchyRequest
  ): Observable<UserResponseDTO> {

    return this.http.put<UserResponseDTO>(
      `${this.apiUrl}/${id}/hierarchy`,
      payload,
      { headers: this.getHeaders() }
    );
  }

  getTeamMembers(): Observable<UserResponseDTO[]> {
    return this.http.get<UserResponseDTO[]>(
      `${this.apiUrl}/team`,
      { headers: this.getHeaders() }
    );
  }

  getTeamMembersByTeamLead(
    teamLeadId: number
  ): Observable<UserResponseDTO[]> {

    return this.http.get<UserResponseDTO[]>(
      `${this.apiUrl}/reports-to/${teamLeadId}`,
      { headers: this.getHeaders() }
    );
  }

  getMyOrganization(): Observable<OrganizationHierarchyResponse> {
    return this.http.get<OrganizationHierarchyResponse>(
      `${this.apiUrl}/my-organization`,
      { headers: this.getHeaders() }
    );
  }

  // =========================================
  // TRANSFER COMPLETE TEAM
  // =========================================

  transferTeam(
    sourceSupervisorId: number,
    targetSupervisorId: number
  ): Observable<any> {

    return this.http.put<any>(
      `${this.apiUrl}/${sourceSupervisorId}/transfer-team`,
      { targetSupervisorId },
      { headers: this.getHeaders() }
    );
  }

  // =========================================
  // DEACTIVATE / REACTIVATE
  // =========================================

  deactivateUser(
    id: number,
    reason: string
  ): Observable<UserResponseDTO> {

    return this.http.put<UserResponseDTO>(
      `${this.apiUrl}/${id}/deactivate?reason=${encodeURIComponent(reason)}`,
      {},
      { headers: this.getHeaders() }
    );
  }

  reactivateUser(id: number): Observable<UserResponseDTO> {
    return this.http.put<UserResponseDTO>(
      `${this.apiUrl}/${id}/reactivate`,
      {},
      { headers: this.getHeaders() }
    );
  }

  // =========================================
  // LEADS
  // =========================================

  getAllLeads(): Observable<LeadResponseDTO[]> {
    return this.http.get<LeadResponseDTO[]>(this.leadsUrl, {
      headers: this.getHeaders()
    });
  }

  assignLead(leadId: number, userId: number): Observable<any> {
    return this.http.put<any>(
      `${this.leadsUrl}/${leadId}/assign/${userId}`,
      {},
      { headers: this.getHeaders() }
    );
  }
}
