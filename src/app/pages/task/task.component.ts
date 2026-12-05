
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TaskService, Task } from '../../services/task.service';
import { AuthService } from '../../services/auth.service';
import { UserService, UserResponseDTO } from '../../services/user.service';
import { LeadService, Lead } from '../../services/lead.service';
@Component({
  selector: 'app-task',
  templateUrl: './task.component.html',
  styleUrls: ['./task.component.css']
})
export class TaskComponent implements OnInit {

  taskForm!: FormGroup;
  showCreateForm = false;
isAdmin = false;
  isSaving = false;
  successMessage = '';
  errorMessage = '';
  searchText = '';
selectedStatus = '';
selectedPriority = '';

  tasks: Task[] = [];

  taskTypes = [
    'CALL',
    'EMAIL',
    'FOLLOW_UP',
    'MEETING',
    'OTHER'
  ];

  priorities = [
    'LOW',
    'MEDIUM',
    'HIGH',
    'URGENT'
  ];

  constructor(
   private fb: FormBuilder,
  private taskService: TaskService,
  private authService: AuthService,
  private userService: UserService,
  private leadService: LeadService
  ) {}

  ngOnInit(): void {
    this.taskForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(150)]],
      description: ['', Validators.maxLength(1000)],
      leadId: ['', Validators.required],
      assignedToId: ['', Validators.required],
      taskType: ['', Validators.required],
      priority: ['', Validators.required],
      startDate: [''],
      dueDate: ['', Validators.required],
      reminderAt: ['']
    });
this.isAdmin = this.authService.getRole() === 'ADMIN';

if (this.isAdmin) {
  this.loadLeads();
  this.loadSalesUsers();
}

    this.loadTasks();
  }

  loadTasks(): void {
  const role = this.authService.getRole();

  const taskRequest = role === 'ADMIN'
    ? this.taskService.getAllTasks()
    : this.taskService.getMyTasks();

  taskRequest.subscribe({
    next: (response) => {
      this.tasks = response || [];
      this.errorMessage = '';
    },
    error: (error) => {
      console.error('Error loading tasks:', error);
      this.errorMessage = 'Error is there to generate new task -Tasks load ';
    }
  });
}

leads: Lead[] = [];
salesUsers: UserResponseDTO[] = [];

leadSearchText = '';
userSearchText = '';

get filteredLeads(): Lead[] {
  const search = this.leadSearchText.toLowerCase().trim();

  return this.leads.filter(lead =>
    `${lead.firstName} ${lead.lastName} ${lead.companyName} ${lead.phone}`
      .toLowerCase()
      .includes(search)
  );
}

get filteredSalesUsers(): UserResponseDTO[] {
  const search = this.userSearchText.toLowerCase().trim();

  return this.salesUsers.filter(user =>
    `${user.firstName} ${user.lastName || ''} ${user.email}`
      .toLowerCase()
      .includes(search)
  );
}
selectLead(lead: Lead): void {
  this.taskForm.patchValue({
    leadId: lead.id
  });

  this.leadSearchText =
    `${lead.firstName} ${lead.lastName || ''} - ${lead.phone}`;
}

selectSalesUser(user: UserResponseDTO): void {
  this.taskForm.patchValue({
    assignedToId: user.id
  });

  this.userSearchText =
    `${user.firstName} ${user.lastName || ''} - ${user.email}`;
}

getLeadName(leadId?: number): string {
  const lead = this.leads.find(l => l.id === leadId);

  return lead
    ? `${lead.firstName} ${lead.lastName || ''}`.trim()
    : String(leadId || '-');
}

getAssignedUserName(userId?: number): string {
  const user = this.salesUsers.find(u => u.id === userId);

  return user
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : String(userId || '-');
}

loadLeads(): void {
  this.leadService.getAllLeads().subscribe({
    next: (response) => {
      this.leads = response || [];
    },
    error: (error) => {
      console.error('Leads loading error:', error);
      this.errorMessage = 'Leads load करण्यात अडचण आली.';
    }
  });
}

loadSalesUsers(): void {
  this.userService.getAllUsers().subscribe({
    next: (response) => {
      this.salesUsers = (response || []).filter(user =>
        user.role === 'SALES' && user.status === 'ACTIVE'
      );
    },
    error: (error) => {
      console.error('Users loading error:', error);
      this.errorMessage = 'Sales users load करण्यात अडचण आली.';
    }
  });
}

updateStatus(task: Task, status: string): void {
  if (!task.id) return;

  this.taskService.updateTaskStatus(task.id, status).subscribe({
    next: (updatedTask) => {
      const index = this.tasks.findIndex(t => t.id === updatedTask.id);

      if (index !== -1) {
        this.tasks[index] = updatedTask;
      }

      this.successMessage = 'Task status updated successfully!';
    },
    error: (error) => {
      console.error('Status update error:', error);
      this.errorMessage = error?.error?.message || 'Status update करण्यात अडचण आली.';
    }
  });
}

getTaskCount(status: string): number {
  return this.tasks.filter(
    task => task.status === status
  ).length;
}
get filteredTasks(): Task[] {
  return this.tasks.filter(task => {
    const matchesSearch =
      !this.searchText ||
      task.title.toLowerCase().includes(this.searchText.toLowerCase());

    const matchesStatus =
      !this.selectedStatus ||
      task.status === this.selectedStatus;

    const matchesPriority =
      !this.selectedPriority ||
      task.priority === this.selectedPriority;

    return matchesSearch && matchesStatus && matchesPriority;
  });
}

getOverdueCount(): number {
  const today = new Date().toISOString().split('T')[0];

  return this.tasks.filter(task =>
    task.dueDate < today &&
    task.status !== 'COMPLETED' &&
    task.status !== 'CANCELLED'
  ).length;
}
  openCreateForm(): void {
  if (!this.isAdmin) {
    return;
  }

  this.successMessage = '';
  this.errorMessage = '';

  this.taskForm.reset({
    title: '',
    description: '',
    leadId: '',
    assignedToId: '',
    taskType: '',
    priority: '',
    startDate: '',
    dueDate: '',
    reminderAt: ''
  });

  this.showCreateForm = true;
}

  closeCreateForm(): void {
    this.showCreateForm = false;
  }

  submitTask(): void {
    this.successMessage = '';
    this.errorMessage = '';
if (!this.isAdmin) {
  return;
}
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;

    const taskData: Task = {
      ...this.taskForm.value,
      leadId: Number(this.taskForm.value.leadId),
      assignedToId: Number(this.taskForm.value.assignedToId),
      reminderAt: this.taskForm.value.reminderAt || undefined,
      startDate: this.taskForm.value.startDate || undefined
    };

    this.taskService.createTask(taskData).subscribe({
      next: (response) => {
        this.isSaving = false;
        this.successMessage = 'Task successfully created!';
        this.showCreateForm = false;
        
        this.loadTasks();
        this.taskForm.reset();
      },
      error: (error) => {
        this.isSaving = false;
        console.error('Create task error:', error);
        this.errorMessage =
          error?.error?.message || 'Task create करण्यात अडचण आली.';
      }
    });
  }
}
