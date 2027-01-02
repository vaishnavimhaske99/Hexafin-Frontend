import { Injectable } from '@angular/core';
import { HttpClient,HttpHeaders } from '@angular/common/http';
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

// ✅ NEW: Lead DTO (for team member profile page)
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

  getAllUsers(): Observable<UserResponseDTO[]> {
    return this.http.get<UserResponseDTO[]>(this.apiUrl);
      
  }

  getUserById(id: number): Observable<UserResponseDTO> {
    return this.http.get<UserResponseDTO>(`${this.apiUrl}/${id}`);
  }

  updateHierarchy(id: number, payload: UpdateHierarchyRequest): Observable<UserResponseDTO> {
    return this.http.put<UserResponseDTO>(`${this.apiUrl}/${id}/hierarchy`, payload);
  }


// GET /api/users/team
getTeamMembers(): Observable<UserResponseDTO[]> {
  return this.http.get<UserResponseDTO[]>(
    `${this.apiUrl}/team`,
    { headers: this.getHeaders() }
  );
}

// GET /api/users/reports-to/{teamLeadId}
getTeamMembersByTeamLead(
  teamLeadId: number
): Observable<UserResponseDTO[]> {
  return this.http.get<UserResponseDTO[]>(
    `${this.apiUrl}/reports-to/${teamLeadId}`,
    { headers: this.getHeaders() }
  );
}
  // ═══════════════════════════════════════════════════════
  // ✅ NEW METHOD — Get all leads
  // GET /api/leads
  // ═══════════════════════════════════════════════════════
  getAllLeads(): Observable<LeadResponseDTO[]> {
    return this.http.get<LeadResponseDTO[]>(this.leadsUrl);
  }
  // ═══════════════════════════════════════════════════════
  // ✅ NEW METHODS — Deactivate & Reactivate User
  // ═══════════════════════════════════════════════════════
private getHeaders(): HttpHeaders {
  const token =
    localStorage.getItem('crm_token') ||
    localStorage.getItem('token') ||
    localStorage.getItem('jwt');

  return new HttpHeaders({
    Authorization: `Bearer ${token}`
  });
}
 

getMyOrganization(): Observable<OrganizationHierarchyResponse> {
  return this.http.get<OrganizationHierarchyResponse>(
    `${this.apiUrl}/my-organization`,
    {
      headers: this.getHeaders()
    }
  );
}

// =========================================
// TRANSFER COMPLETE TEAM
// PUT /api/users/{id}/transfer-team
// =========================================

transferTeam(
  sourceSupervisorId: number,
  targetSupervisorId: number
): Observable<any> {

  return this.http.put<any>(
    `${this.apiUrl}/${sourceSupervisorId}/transfer-team`,
    {
      targetSupervisorId: targetSupervisorId
    },
    {
      headers: this.getHeaders()
    }
  );
}

  deactivateUser(id: number, reason: string): Observable<UserResponseDTO> {
    return this.http.put<UserResponseDTO>(
      `${this.apiUrl}/${id}/deactivate?reason=${encodeURIComponent(reason)}`, 
      {}
    );
  }

  reactivateUser(id: number): Observable<UserResponseDTO> {
    return this.http.put<UserResponseDTO>(`${this.apiUrl}/${id}/reactivate`, {});
  }
  // ═══════════════════════════════════════════════════════
  // ✅ NEW METHOD — Assign a lead to a sales user
  // PUT /api/leads/{leadId}/assign/{userId}
  // ═══════════════════════════════════════════════════════
  assignLead(leadId: number, userId: number): Observable<any> {
    return this.http.put<any>(
      `${this.leadsUrl}/${leadId}/assign/${userId}`,
      {}
    );
  }
}