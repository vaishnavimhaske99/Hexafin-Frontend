
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface UserPerformance {
  userId: number;
  name: string;
  role: string;
  status: string;
  leadCount: number;
  newLeadCount: number;
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  contactedLeads: number;
  qualifiedLeads: number;
  followUpLeads: number;
  proposalLeads: number;
  wonLeads: number;
  lostLeads: number;
  assignedLeads: number;
  unassignedLeads: number;
  totalSalesUsers: number;
  allUsers: UserPerformance[];
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private readonly apiUrl =
    'https://api.hexafin.cloud/api/dashboard/admin';

  constructor(private http: HttpClient) {}

  getAdminDashboard(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(this.apiUrl);
  }
}
