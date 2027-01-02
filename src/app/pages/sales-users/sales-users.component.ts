
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

interface SalesUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  status: string;

  role?: string | {
    name?: string;
    roleName?: string;
  };

  roleName?: string;
  reportsToId?: number;
  reportsToName?: string;

  employeeCode?: string;
  profilePhotoUrl?: string;
  designation?: string;
  department?: string;
  joiningDate?: string;
  employmentType?: string;
  alternateMobile?: string;
  workLocation?: string;
}

@Component({
  selector: 'app-sales-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sales-users.component.html',
  styleUrls: ['./sales-users.component.css']
})
export class SalesUsersComponent implements OnInit, OnDestroy {

  salesUsers: SalesUser[] = [];

  isLoading = false;
  errorMessage = '';
  successMessage = '';

  searchText = '';
  selectedStatus = 'ALL';

  // Modal state
  showUserModal = false;
  showDeleteModal = false;

  isEditMode = false;
  isSaving = false;
  isDeleting = false;

  actionLoadingId: number | null = null;

  selectedUser: SalesUser | null = null;

  // Profile photo
  selectedProfilePhoto: File | null = null;
  profilePhotoPreview = '';
  existingProfilePhotoUrl = '';

  private objectUrl = '';

  // User form
  userForm = {
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    password: '',
    role: 'SALES',

    employeeCode: '',
    designation: '',
    department: '',
    joiningDate: '',
    employmentType: '',
    alternateMobile: '',
    workLocation: ''
  };

  deleteUserId: number | null = null;

  private readonly usersUrl =
    'https://api.hexafin.cloud/api/users';

  private readonly apiBaseUrl =
    'https://api.hexafin.cloud';

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSalesUsers();
  }

  ngOnDestroy(): void {
    this.clearObjectUrl();
  }

  // =====================================
  // LOAD USERS
  // =====================================
  loadSalesUsers(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<SalesUser[]>(this.usersUrl).subscribe({

      next: (users) => {

        this.salesUsers = users || [];
        this.isLoading = false;

      },

      error: (error) => {

        console.error('Users API error:', error);

        this.salesUsers = [];

        this.errorMessage =
          'Users load झाले नाहीत. कृपया पुन्हा प्रयत्न करा.';

        this.isLoading = false;

      }
    });
  }

  // =====================================
  // GET PROFILE PHOTO URL
  // =====================================
  getProfilePhotoUrl(photoUrl?: string): string {

    if (!photoUrl) return '';

    if (
      photoUrl.startsWith('http://') ||
      photoUrl.startsWith('https://') ||
      photoUrl.startsWith('blob:')
    ) {
      return photoUrl;
    }

    return `${this.apiBaseUrl}${
      photoUrl.startsWith('/') ? '' : '/'
    }${photoUrl}`;
  }

  // =====================================
  // PHOTO OBJECT URL CLEANUP
  // =====================================
  private clearObjectUrl(): void {

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = '';
    }
  }

  private resetProfilePhoto(): void {

    this.clearObjectUrl();

    this.selectedProfilePhoto = null;
    this.profilePhotoPreview = '';
    this.existingProfilePhotoUrl = '';

  }

  // =====================================
  // SELECT PROFILE PHOTO
  // =====================================
  onProfilePhotoSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/png',
      'image/jpeg'
    ];

    if (!allowedTypes.includes(file.type)) {

      this.errorMessage =
        'Only PNG, JPG and JPEG images are allowed.';

      input.value = '';
      return;

    }

    const maxSize = 2 * 1024 * 1024;

    if (file.size > maxSize) {

      this.errorMessage =
        'Profile photo size must not exceed 2 MB.';

      input.value = '';
      return;

    }

    this.errorMessage = '';

    this.clearObjectUrl();

    this.selectedProfilePhoto = file;

    this.objectUrl = URL.createObjectURL(file);

    this.profilePhotoPreview = this.objectUrl;

  }

  // =====================================
  // REMOVE SELECTED PROFILE PHOTO
  // =====================================
  removeSelectedProfilePhoto(): void {

    // Existing server photo is not deleted by this action.
    // This action clears only a newly selected replacement.

    if (!this.selectedProfilePhoto) {

      this.errorMessage =
        'To change the existing photo, please select a new photo.';

      return;

    }

    this.clearObjectUrl();

    this.selectedProfilePhoto = null;

    this.profilePhotoPreview =
      this.existingProfilePhotoUrl
        ? this.getProfilePhotoUrl(this.existingProfilePhotoUrl)
        : '';

    const input = document.getElementById(
      'profilePhoto'
    ) as HTMLInputElement | null;

    if (input) {
      input.value = '';
    }

  }

  // =====================================
  // GET ROLE NAME
  // =====================================
  getRoleName(user: SalesUser): string {

    const role = user.role;

    const name =
      typeof role === 'string'
        ? role
        : role?.name ||
          role?.roleName ||
          user.roleName ||
          '';

    return name.toUpperCase();
  }

  // =====================================
  // OPEN USER PROFILE
  // =====================================
  openSalesUserDashboard(userId: number): void {

    if (!userId) return;

    this.router.navigate(['/users', userId, 'profile']);

  }

  // =====================================
  // RESET USER FORM
  // =====================================
  private resetUserForm(): void {

    this.userForm = {
      firstName: '',
      lastName: '',
      email: '',
      mobile: '',
      password: '',
      role: 'SALES',

      employeeCode: '',
      designation: '',
      department: '',
      joiningDate: '',
      employmentType: '',
      alternateMobile: '',
      workLocation: ''
    };

    this.resetProfilePhoto();

  }

  // =====================================
  // ADD USER MODAL
  // =====================================
  openAddUserModal(): void {

    this.isEditMode = false;
    this.selectedUser = null;

    this.resetUserForm();

    this.showUserModal = true;
    this.successMessage = '';
    this.errorMessage = '';

  }

  // =====================================
  // EDIT USER MODAL
  // =====================================
  openEditUserModal(user: SalesUser, event?: Event): void {

    event?.stopPropagation();

    this.isEditMode = true;
    this.selectedUser = user;

    this.resetUserForm();

    this.userForm = {

      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      mobile: user.mobile || '',
      password: '',
      role: this.getRoleName(user) || 'SALES',

      employeeCode: user.employeeCode || '',
      designation: user.designation || '',
      department: user.department || '',
      joiningDate: user.joiningDate || '',
      employmentType: user.employmentType || '',
      alternateMobile: user.alternateMobile || '',
      workLocation: user.workLocation || ''

    };

    this.existingProfilePhotoUrl =
      user.profilePhotoUrl || '';

    this.profilePhotoPreview =
      this.getProfilePhotoUrl(user.profilePhotoUrl);

    this.showUserModal = true;
    this.successMessage = '';
    this.errorMessage = '';

  }

  // =====================================
  // CLOSE USER MODAL
  // =====================================
  closeUserModal(): void {

    if (this.isSaving) return;

    this.showUserModal = false;
    this.selectedUser = null;

    this.resetProfilePhoto();

    this.errorMessage = '';

  }

  // =====================================
  // BUILD USER PAYLOAD
  // =====================================
  private buildUserPayload(): any {

    return {

      firstName: this.userForm.firstName.trim(),
      lastName: this.userForm.lastName.trim(),
      email: this.userForm.email.trim(),
      mobile: this.userForm.mobile.trim(),

      role: this.userForm.role,

      employeeCode:
        this.userForm.employeeCode.trim(),

      designation:
        this.userForm.designation.trim(),

      department:
        this.userForm.department.trim(),

      joiningDate:
        this.userForm.joiningDate || null,

      employmentType:
        this.userForm.employmentType,

      alternateMobile:
        this.userForm.alternateMobile.trim(),

      workLocation:
        this.userForm.workLocation.trim()

    };

  }

  // =====================================
  // SAVE USER
  // =====================================
  saveUser(): void {

    if (this.isSaving) return;

    if (
      !this.userForm.firstName.trim() ||
      !this.userForm.email.trim() ||
      !this.userForm.role
    ) {

      this.errorMessage =
        'First Name, Email आणि Role आवश्यक आहेत.';

      return;

    }

    if (!this.isEditMode && this.userForm.password.length < 8) {

      this.errorMessage =
        'Password कमीत कमी 8 characters चा असावा.';

      return;

    }

    if (
      !this.isEditMode &&
      this.userForm.employeeCode.trim() === ''
    ) {

      // Employee Code is optional.
      // No validation required.

    }

    if (this.isEditMode && !this.selectedUser) {

      this.errorMessage = 'User information not found.';
      return;

    }

    this.isSaving = true;
    this.errorMessage = '';

    const payload = this.buildUserPayload();

    if (!this.isEditMode) {
      payload.password = this.userForm.password;
    }

    // Multipart request for backend @RequestPart("user")
    const formData = new FormData();

    formData.append(
      'user',
      new Blob(
        [JSON.stringify(payload)],
        { type: 'application/json' }
      )
    );

    if (this.selectedProfilePhoto) {

      formData.append(
        'photo',
        this.selectedProfilePhoto
      );

    }

    let request;

    if (this.isEditMode && this.selectedUser) {

      request = this.http.put(
        `${this.usersUrl}/${this.selectedUser.id}`,
        formData
      );

    } else {

      request = this.http.post(
        this.usersUrl,
        formData
      );

    }

    request.subscribe({

      next: () => {

        this.isSaving = false;
        this.showUserModal = false;

        this.resetProfilePhoto();

        this.successMessage = this.isEditMode
          ? 'User details updated successfully.'
          : 'New user created successfully.';

        this.loadSalesUsers();

      },

      error: (error) => {

        console.error('Save user error:', error);

        this.isSaving = false;

        this.errorMessage =
          error.error?.message ||
          error.error?.error ||
          'User save करताना error आला.';

      }

    });

  }

  // =====================================
  // CHANGE USER ROLE
  // =====================================
  changeUserRole(user: SalesUser, event: Event): void {

    event.stopPropagation();

    const newRole = this.getRoleName(user);

    const role = window.prompt(
      'Enter new role: ADMIN, MANAGER, TEAM_LEAD or SALES',
      newRole
    );

    if (!role) return;

    const allowedRoles = [
      'ADMIN',
      'MANAGER',
      'TEAM_LEAD',
      'SALES'
    ];

    const selectedRole = role.trim().toUpperCase();

    if (!allowedRoles.includes(selectedRole)) {

      window.alert('Invalid role selected.');
      return;

    }

    if (selectedRole === newRole) return;

    this.actionLoadingId = user.id;

    const params = new HttpParams()
      .set('role', selectedRole);

    this.http.put(
      `${this.usersUrl}/${user.id}/role`,
      {},
      { params }
    ).subscribe({

      next: () => {

        this.actionLoadingId = null;

        this.successMessage =
          'User role updated successfully.';

        this.loadSalesUsers();

      },

      error: (error) => {

        this.actionLoadingId = null;

        window.alert(
          error.error?.message ||
          error.error?.error ||
          'Role update failed.'
        );

      }

    });

  }

  // =====================================
  // ACTIVATE / DEACTIVATE USER
  // =====================================
  toggleUserStatus(user: SalesUser, event: Event): void {

    event.stopPropagation();

    const isActive =
      (user.status || '').toUpperCase() === 'ACTIVE';

    const action = isActive
      ? 'deactivate'
      : 'reactivate';

    const message = isActive
      ? `Are you sure you want to deactivate ${user.firstName}?`
      : `Are you sure you want to activate ${user.firstName}?`;

    if (!window.confirm(message)) return;

    this.actionLoadingId = user.id;

    let request;

    if (isActive) {

      const reason = window.prompt(
        'Enter deactivation reason:',
        'Deactivated by ADMIN'
      );

      if (reason === null) {

        this.actionLoadingId = null;
        return;

      }

      const params = new HttpParams()
        .set('reason', reason);

      request = this.http.put(
        `${this.usersUrl}/${user.id}/deactivate`,
        {},
        { params }
      );

    } else {

      request = this.http.put(
        `${this.usersUrl}/${user.id}/reactivate`,
        {}
      );

    }

    request.subscribe({

      next: () => {

        this.actionLoadingId = null;

        this.successMessage = isActive
          ? 'User deactivated successfully.'
          : 'User activated successfully.';

        this.loadSalesUsers();

      },

      error: (error) => {

        this.actionLoadingId = null;

        window.alert(
          error.error?.message ||
          error.error?.error ||
          `Unable to ${action} user.`
        );

      }

    });

  }

  // =====================================
  // OPEN DELETE CONFIRMATION
  // =====================================
  openDeleteModal(user: SalesUser, event: Event): void {

    event.stopPropagation();

    this.selectedUser = user;
    this.deleteUserId = user.id;
    this.showDeleteModal = true;

  }

  // =====================================
  // CLOSE DELETE MODAL
  // =====================================
  closeDeleteModal(): void {

    if (this.isDeleting) return;

    this.showDeleteModal = false;
    this.deleteUserId = null;
    this.selectedUser = null;

  }

  // =====================================
  // PERMANENT DELETE USER
  // =====================================
  confirmDeleteUser(): void {

    if (!this.deleteUserId || this.isDeleting) return;

    this.isDeleting = true;

    this.http.delete(
      `${this.usersUrl}/${this.deleteUserId}`
    ).subscribe({

      next: () => {

        this.isDeleting = false;
        this.showDeleteModal = false;
        this.deleteUserId = null;
        this.selectedUser = null;

        this.successMessage =
          'User permanently deleted successfully.';

        this.loadSalesUsers();

      },

      error: (error) => {

        console.error('Delete user error:', error);

        this.isDeleting = false;

        window.alert(
          error.error?.message ||
          error.error?.error ||
          'User delete करता आला नाही. संबंधित records तपासा.'
        );

      }

    });

  }

  // =====================================
  // FILTER USERS
  // =====================================
  get filteredSalesUsers(): SalesUser[] {

    const search = this.searchText.trim().toLowerCase();

    return this.salesUsers.filter(user => {

      const matchesSearch =
        !search ||

        `${user.firstName || ''} ${user.lastName || ''}`
          .toLowerCase()
          .includes(search) ||

        (user.email || '').toLowerCase().includes(search) ||

        (user.mobile || '').includes(search) ||

        (user.employeeCode || '').toLowerCase().includes(search) ||

        String(user.id).includes(search);

      const matchesStatus =
        this.selectedStatus === 'ALL' ||
        (user.status || '').toUpperCase() ===
          this.selectedStatus;

      return matchesSearch && matchesStatus;

    });

  }

  // =====================================
  // RESET FILTERS
  // =====================================
  resetFilters(): void {

    this.searchText = '';
    this.selectedStatus = 'ALL';

  }

}
