
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface FollowUp {
  id?: number;
  leadId: number;
  leadName?: string;
  createdById?: number;
  createdByName?: string;
  assignedToId?: number;
  assignedToName?: string;
  type: 'CALL' | 'WHATSAPP' | 'EMAIL' | 'MEETING';
  scheduledAt: string;
  reminderAt?: string;
  purpose?: string;
  notes?: string;
  status: 'PENDING' | 'COMPLETED' | 'RESCHEDULED' | 'MISSED' | 'CANCELLED';
  reminderSent?: boolean;
  completedAt?: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FollowUpService {

  private apiUrl = 'https://api.hexafin.cloud/api/follow-ups';

  constructor(private http: HttpClient,
    
  ) {}

  private getHeaders(): HttpHeaders {
    const token =
      localStorage.getItem('crm_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('jwt');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  createFollowUp(data: FollowUp): Observable<FollowUp> {
    return this.http.post<FollowUp>(
      this.apiUrl,
      data,
      { headers: this.getHeaders() }
    );
  }
  getMyFollowUps(): Observable<FollowUp[]> {
  return this.http.get<FollowUp[]>(
    `${this.apiUrl}/my`,
    { headers: this.getHeaders() }
  );
}

  getFollowUpsByLead(leadId: number): Observable<FollowUp[]> {
    return this.http.get<FollowUp[]>(
      `${this.apiUrl}/lead/${leadId}`,
      { headers: this.getHeaders() }
    );
  }
}
