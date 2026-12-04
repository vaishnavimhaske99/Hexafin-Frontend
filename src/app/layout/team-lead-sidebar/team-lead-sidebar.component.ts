
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-team-lead-sidebar',
  templateUrl: './team-lead-sidebar.component.html',
  styleUrls: ['./team-lead-sidebar.component.css']
})
export class TeamLeadSidebarComponent {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
