
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

import {
  UserService,
  UserResponseDTO,
  UserRole,
  OrganizationHierarchyResponse
} from '../../services/user.service';

interface TreeNode extends UserResponseDTO {
  children: TreeNode[];
}

@Component({
  selector: 'app-my-organization',
  templateUrl: './my-organization.component.html',
  styleUrls: ['./my-organization.component.css']
})
export class MyOrganizationComponent implements OnInit {

  users: UserResponseDTO[] = [];

  loading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';

  // =====================================
  // TEAM LEADER VIEW
  // =====================================

  isTeamLeadView = false;
  currentUserId: number | null = null;

  // =====================================
  // MODAL STATE
  // =====================================

  showModal = false;

  modalParent: UserResponseDTO | null = null;
  modalParentLabel = '';

  modalSelectedUserId: number | null = null;
  modalSelectedRole: UserRole | null = null;

  modalError = '';
  modalWarning = '';

  // =====================================
  // HIERARCHY RULES
  // =====================================

  private readonly allowedChildren: Record<UserRole, UserRole[]> = {
    ADMIN: ['MANAGER'],
    MANAGER: ['TEAM_LEAD', 'SALES'],
    TEAM_LEAD: ['SALES'],
    SALES: []
  };

  private readonly defaultChildRole: Record<UserRole, UserRole | null> = {
    ADMIN: 'MANAGER',
    MANAGER: 'SALES',
    TEAM_LEAD: 'SALES',
    SALES: null
  };

  constructor(
    private userService: UserService,
    private router: Router
  ) {}

  // =====================================
  // INITIALIZATION
  // =====================================

  ngOnInit(): void {

    const role =
      localStorage.getItem('crm_role') ||
      localStorage.getItem('userRole') ||
      localStorage.getItem('role') ||
      '';

    this.isTeamLeadView =
      role.trim().toUpperCase() === 'TEAM_LEAD';

    if (this.isTeamLeadView) {
      this.loadTeamLeadOrganization();
    } else {
      this.loadUsers();
    }
  }

  // =====================================
  // TEAM LEADER ORGANIZATION API
  // =====================================

  loadTeamLeadOrganization(): void {

    this.loading = true;
    this.errorMessage = '';

    this.userService.getMyOrganization().subscribe({

      next: (response: OrganizationHierarchyResponse) => {

        if (!response || !response.currentUser) {
          this.users = [];
          this.loading = false;
          this.errorMessage = 'Organization information not found.';
          return;
        }

        this.currentUserId = response.currentUser.id;

        const ancestors = response.ancestors || [];
        const teamMembers = response.teamMembers || [];

        this.users = [
          ...ancestors,
          response.currentUser,
          ...teamMembers
        ];

        this.loading = false;
      },

      error: (err) => {

        this.loading = false;

        this.errorMessage =
          err?.error?.message ||
          'Failed to load your organization hierarchy.';
      }

    });
  }

  // =====================================
  // ADMIN / MANAGER ORGANIZATION API
  // =====================================

  loadUsers(): void {

    this.loading = true;
    this.errorMessage = '';

    this.userService.getAllUsers().subscribe({

      next: (data) => {

        this.users = data || [];

        this.loading = false;
      },

      error: (err) => {

        this.loading = false;

        this.errorMessage =
          err?.error?.message ||
          'Failed to load users.';
      }

    });
  }

  // =====================================
  // TREE BUILDING
  // =====================================

  get adminRoots(): UserResponseDTO[] {

    return this.users.filter(
      u => u.role === 'ADMIN'
    );
  }

  childrenOf(parentId: number): TreeNode[] {

    return this.users
      .filter(u => u.reportsToId === parentId)
      .map(u => ({
        ...u,
        children: this.childrenOf(u.id)
      }));
  }

  get unassignedUsers(): UserResponseDTO[] {

    return this.users.filter(
      u => u.role !== 'ADMIN' && u.reportsToId === null
    );
  }

  // =====================================
  // TEAM LEADER TREE ROOT
  // =====================================

  get teamLeadRoot(): UserResponseDTO | null {

    if (!this.isTeamLeadView || this.currentUserId === null) {
      return null;
    }

    return this.users.find(
      u => u.id === this.currentUserId
    ) || null;
  }

  get teamLeadAncestors(): UserResponseDTO[] {

    if (!this.isTeamLeadView || this.currentUserId === null) {
      return [];
    }

    return this.users.filter(
      u => u.id !== this.currentUserId &&
           u.role !== 'SALES'
    );
  }

  // =====================================
  // HELPERS
  // =====================================

  displayName(user: UserResponseDTO): string {

    const first = user.firstName || '';
    const last = user.lastName || '';

    return `${first} ${last}`.trim() || user.email;
  }

  roleLabel(role: UserRole): string {

    return role.replace('_', ' ');
  }

  canHaveChildren(user: UserResponseDTO): boolean {

    return this.allowedChildren[user.role].length > 0;
  }

  availableRolesForParent(): UserRole[] {

    if (!this.modalParent) {
      return [];
    }

    return this.allowedChildren[this.modalParent.role];
  }

  isCurrentUser(user: UserResponseDTO): boolean {

    return this.currentUserId !== null &&
           user.id === this.currentUserId;
  }

  openProfile(userId: number): void {

    this.router.navigate([
      '/users',
      userId,
      'profile'
    ]);
  }

  // =====================================
  // ACTIVATE / DEACTIVATE
  // =====================================

  toggleUserStatus(user: UserResponseDTO): void {

    if (this.isTeamLeadView) {
      return;
    }

    if (user.status === 'ACTIVE') {

      const reason = prompt(
        `Are you sure you want to deactivate ${this.displayName(user)}?\n\nPlease enter a reason:`
      );

      if (reason === null) {
        return;
      }

      if (reason.trim() === '') {
        alert('Reason is required to deactivate a user!');
        return;
      }

      this.loading = true;

      this.userService.deactivateUser(
        user.id,
        reason
      ).subscribe({

        next: () => {

          this.loading = false;

          this.successMessage =
            `${this.displayName(user)} has been deactivated.`;

          this.loadUsers();
          this.clearSuccessLater();
        },

        error: (err) => {

          this.loading = false;

          this.errorMessage =
            err?.error?.message ||
            'Failed to deactivate user.';

          this.clearSuccessLater();
        }

      });

    } else {

      if (!confirm(
        `Reactivate ${this.displayName(user)}? They will be able to login again.`
      )) {
        return;
      }

      this.loading = true;

      this.userService.reactivateUser(user.id).subscribe({

        next: () => {

          this.loading = false;

          this.successMessage =
            `${this.displayName(user)} is now ACTIVE.`;

          this.loadUsers();
          this.clearSuccessLater();
        },

        error: (err) => {

          this.loading = false;

          this.errorMessage =
            err?.error?.message ||
            'Failed to reactivate user.';

          this.clearSuccessLater();
        }

      });
    }
  }

  // =====================================
  // MODAL ACTIONS
  // =====================================

  openAddUnder(parent: UserResponseDTO): void {

    if (this.isTeamLeadView || !this.canHaveChildren(parent)) {
      return;
    }

    this.modalParent = parent;

    this.modalParentLabel =
      this.displayName(parent);

    this.modalSelectedUserId = null;

    this.modalSelectedRole =
      this.defaultChildRole[parent.role];

    this.modalError = '';
    this.modalWarning = '';

    this.showModal = true;
  }

  closeModal(): void {

    this.showModal = false;

    this.modalParent = null;
    this.modalParentLabel = '';

    this.modalSelectedUserId = null;
    this.modalSelectedRole = null;

    this.modalError = '';
    this.modalWarning = '';
  }

  get eligibleUsersForModal(): UserResponseDTO[] {

    if (!this.modalParent || this.isTeamLeadView) {
      return [];
    }

    const parentId = this.modalParent.id;

    return this.users.filter(u => {

      if (u.id === parentId) {
        return false;
      }

      if (u.role === 'ADMIN') {
        return false;
      }

      if (u.reportsToId !== null) {
        return false;
      }

      if (this.isAncestorOf(u.id, parentId)) {
        return false;
      }

      return true;
    });
  }

  private isAncestorOf(
    candidateId: number,
    nodeId: number
  ): boolean {

    let current = this.users.find(
      u => u.id === nodeId
    );

    while (current && current.reportsToId !== null) {

      if (current.reportsToId === candidateId) {
        return true;
      }

      const parentId = current.reportsToId;

      current = this.users.find(
        u => u.id === parentId
      );
    }

    return false;
  }

  onUserSelected(): void {

    this.modalWarning = '';
    this.modalError = '';

    if (!this.modalSelectedUserId) {
      return;
    }

    const selected = this.users.find(
      u => u.id === this.modalSelectedUserId
    );

    if (!selected) {
      return;
    }

    const validRoles = this.availableRolesForParent();

    if (!validRoles.includes(selected.role)) {

      this.modalWarning =
        `Selected user is currently ${this.roleLabel(selected.role)}. ` +
        `Role will be updated to ${validRoles[0]} on save.`;

      this.modalSelectedRole = validRoles[0];

    } else {

      this.modalSelectedRole = selected.role;
    }
  }

  saveModal(): void {

    if (this.isTeamLeadView) {
      return;
    }

    if (!this.modalParent) {
      return;
    }

    if (!this.modalSelectedUserId || !this.modalSelectedRole) {

      this.modalError =
        'Please select a user and role.';

      return;
    }

    this.saving = true;
    this.modalError = '';

    this.userService.updateHierarchy(
      this.modalSelectedUserId,
      {
        role: this.modalSelectedRole,
        reportsToId: this.modalParent.id
      }
    ).subscribe({

      next: () => {

        this.saving = false;

        this.successMessage =
          'Hierarchy updated successfully.';

        this.closeModal();
        this.loadUsers();
        this.clearSuccessLater();
      },

      error: (err) => {

        this.saving = false;

        this.modalError =
          err?.error?.message ||
          'Failed to update hierarchy.';
      }

    });
  }

  // =====================================
  // UNASSIGN USER
  // =====================================

  unlinkUser(user: UserResponseDTO): void {

    if (this.isTeamLeadView) {
      return;
    }

    if (user.role === 'ADMIN') {

      this.errorMessage =
        'ADMIN is a top-level role and cannot be unassigned.';

      this.clearSuccessLater();
      return;
    }

    const confirmed = confirm(
      `Remove ${this.displayName(user)} from their current supervisor?`
    );

    if (!confirmed) {
      return;
    }

    this.userService.updateHierarchy(
      user.id,
      {
        role: user.role,
        reportsToId: null
      }
    ).subscribe({

      next: () => {

        this.successMessage =
          `${this.displayName(user)} is now unassigned.`;

        this.loadUsers();
        this.clearSuccessLater();
      },

      error: (err) => {

        this.errorMessage =
          err?.error?.message ||
          'Failed to unassign user.';

        this.clearSuccessLater();
      }

    });
  }

  // =====================================
  // ALERT CLEANUP
  // =====================================

  private clearSuccessLater(): void {

    setTimeout(() => {

      this.successMessage = '';
      this.errorMessage = '';

    }, 4000);
  }

}
