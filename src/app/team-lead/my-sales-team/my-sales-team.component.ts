
import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';

interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile?: string;
  role: string;
  status?: string;
  reportsToId: number | null;
  reportsToName?: string | null;
}

@Component({
  selector: 'app-my-sales-team',
  templateUrl: './my-sales-team.component.html',
  styleUrls: ['./my-sales-team.component.css']
})
export class MySalesTeamComponent implements OnInit {

  currentUserId: number | null = null;
  currentUserName = 'Team Leader';

  teamMembers: UserDto[] = [];
  searchText = '';

  isLoading = false;
  errorMessage = '';

  private readonly usersUrl =
    'https://api.hexafin.cloud/api/users';

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = localStorage.getItem('userId');

    this.currentUserId = id ? Number(id) : null;
    this.currentUserName =
      localStorage.getItem('userName') || 'Team Leader';

    if (!this.currentUserId || Number.isNaN(this.currentUserId)) {
      this.errorMessage = 'Session expired. Please login again.';
      return;
    }

    this.loadTeamMembers();
  }

  private getHeaders(): HttpHeaders {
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

  loadTeamMembers(): void {
    if (!this.currentUserId) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<any>(
      `${this.usersUrl}/reports-to/${this.currentUserId}`,
      { headers: this.getHeaders() }
    ).pipe(
      finalize(() => this.isLoading = false)
    ).subscribe({
      next: response => {
        const users = this.extractUsers(response);

        // Only direct SALES users reporting to logged-in Team Leader
        this.teamMembers = users.filter(user =>
          user.role?.toUpperCase() === 'SALES' &&
          Number(user.reportsToId) === this.currentUserId
        );
      },
      error: error => {
        console.error('My Sales Team loading failed:', error);

        this.teamMembers = [];
        this.errorMessage =
          error?.error?.message ||
          'Unable to load your Sales Team.';
      }
    });
  }

  private extractUsers(response: any): UserDto[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.content)) {
      return response.content;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    if (Array.isArray(response?.users)) {
      return response.users;
    }

    return [];
  }

  get filteredTeamMembers(): UserDto[] {
    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      return this.teamMembers;
    }

    return this.teamMembers.filter(user => {
      const name = this.getFullName(user).toLowerCase();
      const email = (user.email || '').toLowerCase();
      const mobile = (user.mobile || '').toLowerCase();

      return (
        name.includes(search) ||
        email.includes(search) ||
        mobile.includes(search) ||
        String(user.id).includes(search)
      );
    });
  }

  get activeMembers(): number {
    return this.teamMembers.filter(
      user => user.status?.toUpperCase() === 'ACTIVE'
    ).length;
  }

  get inactiveMembers(): number {
    return this.teamMembers.filter(
      user => user.status?.toUpperCase() !== 'ACTIVE'
    ).length;
  }

  getFullName(user: UserDto): string {
    return (
      `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
      'Unnamed User'
    );
  }

  getInitials(user: UserDto): string {
    const first = (user.firstName || '').trim().charAt(0);
    const last = (user.lastName || '').trim().charAt(0);

    return (first + last).toUpperCase() || '?';
  }

  getStatusClass(status?: string): string {
    return status?.toUpperCase() === 'ACTIVE'
      ? 'active'
      : 'inactive';
  }

  openUserProfile(userId: number): void {
    this.router.navigate(['/users', userId, 'profile']);
  }

  goBack(): void {
    this.router.navigate(['/team-lead-dashboard']);
  }

  refreshTeam(): void {
    this.loadTeamMembers();
  }
}
