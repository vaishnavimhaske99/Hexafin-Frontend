
import { Component, OnInit, OnDestroy } from '@angular/core';
import { LeadService, ScheduledCall } from 'src/app/services/lead.service';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.css']
})
export class MainLayoutComponent implements OnInit, OnDestroy {

  private reminderSubscription?: Subscription;
  private readonly shownReminderIds = new Set<number>();

  reminderPopupVisible = false;
  currentReminder: ScheduledCall | null = null;

  constructor(private leadService: LeadService) {}

  ngOnInit(): void {
    this.checkDueReminders();

    this.reminderSubscription = interval(30000).subscribe(() => {
      this.checkDueReminders();
    });
  }

  checkDueReminders(): void {
    if (this.reminderPopupVisible) return;

    this.leadService.getMyDueReminders().subscribe({
      next: (reminders) => {
        const dueReminder = (reminders || []).find(
          reminder => !this.shownReminderIds.has(reminder.id)
        );

        if (!dueReminder) return;

        this.currentReminder = dueReminder;
        this.reminderPopupVisible = true;
        this.shownReminderIds.add(dueReminder.id);
      },
      error: (err) => {
        console.error('Reminder check failed:', err);
      }
    });
  }

  closeReminderPopup(): void {
    this.reminderPopupVisible = false;

    if (!this.currentReminder) return;

    const reminderId = this.currentReminder.id;

    this.leadService.markReminderSent(reminderId).subscribe({
      next: () => {
        this.currentReminder = null;
      },
      error: (err) => {
        console.error('Unable to mark reminder as sent:', err);
        this.currentReminder = null;
      }
    });
  }

  ngOnDestroy(): void {
    this.reminderSubscription?.unsubscribe();
  }
}
