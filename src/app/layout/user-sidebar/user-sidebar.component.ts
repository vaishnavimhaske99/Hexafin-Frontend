
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-user-sidebar',
  templateUrl: './user-sidebar.component.html',
  styleUrls: ['./user-sidebar.component.css']
})
export class UserSidebarComponent {

  isMobileMenuOpen = false;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  navigateTo(path: string): void {
    const targetPath = path.startsWith('/') ? path : `/${path}`;

    this.closeMenu();

    this.router.navigateByUrl(targetPath).then(success => {
      if (!success) {
        console.error('Navigation failed:', targetPath);
      }
    }).catch(error => {
      console.error('Navigation error:', error);
    });
  }

  isActive(path: string): boolean {
    const targetPath = path.startsWith('/') ? path : `/${path}`;

    return this.router.url === targetPath ||
      this.router.url.startsWith(targetPath + '/');
  }

  toggleMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMenu(): void {
    this.isMobileMenuOpen = false;
  }

  logout(): void {
    this.closeMenu();
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
