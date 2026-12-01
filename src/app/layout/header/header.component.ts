
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit {

  userName: string = 'User';
  userRole: string = 'User';
  initials: string = 'U';

  constructor(private router: Router) {}

  ngOnInit(): void {

    const name = localStorage.getItem('userName') || 'User';

    const role =
      localStorage.getItem('crm_role') ||
      localStorage.getItem('userRole') ||
      localStorage.getItem('role') ||
      'User';

    this.userName = name;
    this.userRole = role.replace(/_/g, ' ');

    this.initials = name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((n: string) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }
openProfile(): void {

  const role = (
    localStorage.getItem('crm_role') ||
    localStorage.getItem('userRole') ||
    localStorage.getItem('role') ||
    ''
  ).toUpperCase();

  // SALES: Open own profile
  if (role === 'SALES') {
    this.router.navigate(['/user-profile']);
    return;
  }

  // ADMIN / MANAGER / TEAM_LEAD: Open profile using user ID
  const userId =
    localStorage.getItem('crm_user_id') ||
    localStorage.getItem('userId');

  if (!userId || isNaN(Number(userId))) {
    console.error('User ID not found in localStorage');
    return;
  }

  this.router.navigate(['/users', Number(userId), 'profile']);
}}