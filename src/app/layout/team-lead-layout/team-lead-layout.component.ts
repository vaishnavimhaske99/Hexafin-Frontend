
import { Component, HostListener } from '@angular/core';

@Component({
  selector: 'app-team-lead-layout',
  templateUrl: './team-lead-layout.component.html',
  styleUrls: ['./team-lead-layout.component.css']
})
export class TeamLeadLayoutComponent {

  isMobileView = false;
  isSidebarOpen = false;

  constructor() {
    this.checkScreenSize();
  }

  // Screen size detect
  @HostListener('window:resize')
  checkScreenSize(): void {
    this.isMobileView = window.innerWidth <= 768;

    if (!this.isMobileView) {
      this.isSidebarOpen = false;
    }
  }

  // Sidebar toggle
  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  // Sidebar close
  closeSidebar(): void {
    this.isSidebarOpen = false;
  }
}
