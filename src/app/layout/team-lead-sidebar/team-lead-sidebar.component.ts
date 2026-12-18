
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-team-lead-sidebar',
  templateUrl: './team-lead-sidebar.component.html',
  styleUrls: ['./team-lead-sidebar.component.css']
})
export class TeamLeadSidebarComponent {

  isMobileMenuOpen = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  // Mobile Sidebar Open / Close
  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  // Menu click झाल्यावर Sidebar बंद
  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }

  // Logout
  logout(): void {
    this.isMobileMenuOpen = false;
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
