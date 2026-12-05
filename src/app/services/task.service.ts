
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Task {
  id?: number;
  title: string;
  description?: string;
  taskType: string;
  priority: string;
  status?: string;
  startDate?: string;
  dueDate: string;
  reminderAt?: string;
  leadId?: number;
  assignedToId?: number;
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {

  private apiUrl = 'https://api.hexafin.cloud/api/tasks';

  constructor(private http: HttpClient) {}

  // CREATE TASK
  createTask(task: Task): Observable<Task> {
    return this.http.post<Task>(this.apiUrl, task);
  }
  updateTaskStatus(id: number, status: string): Observable<Task> {
  return this.http.patch<Task>(
    `${this.apiUrl}/${id}/status`,
    { status }
  );
}

  // GET ALL TASKS
  getAllTasks(): Observable<Task[]> {
    return this.http.get<Task[]>(this.apiUrl);
  }
getMyTasks(): Observable<Task[]> {
  return this.http.get<Task[]>(`${this.apiUrl}/my`);
}
  // GET TASK BY ID
  getTaskById(id: number): Observable<Task> {
    return this.http.get<Task>(`${this.apiUrl}/${id}`);
  }

  // UPDATE TASK
  updateTask(id: number, task: Partial<Task>): Observable<Task> {
    return this.http.put<Task>(`${this.apiUrl}/${id}`, task);
  }

  // DELETE TASK
  deleteTask(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      responseType: 'text'
    });
  }
}
