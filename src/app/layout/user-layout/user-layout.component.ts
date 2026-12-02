
import { Component, OnInit, OnDestroy } from '@angular/core';
import { LeadService, ScheduledCall } from 'src/app/services/lead.service';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-user-layout',
  templateUrl: './user-layout.component.html',
  styleUrls: ['./user-layout.component.css']
})
export class UserLayoutComponent implements OnInit, OnDestroy {

  private reminderSubscription?: Subscription;
  private readonly shownReminderIds = new Set<number>();

  reminderPopupVisible = false;
  currentReminder: ScheduledCall | null = null;

  constructor(private leadService: LeadService) {}

  ngOnInit(): void {
    console.log('SALES REMINDER POLLING STARTED');

    this.checkDueReminders();

    this.reminderSubscription = interval(30000).subscribe(() => {
      console.log('CHECKING SALES REMINDERS...');
      this.checkDueReminders();
    });
  }

  checkDueReminders(): void {
    if (this.reminderPopupVisible) return;

    this.leadService.getMyDueReminders().subscribe({
      next: (reminders) => {
        console.log('MY DUE REMINDERS RESPONSE:', reminders);
        const dueReminder = (reminders || []).find(
          reminder => !this.shownReminderIds.has(reminder.id)
        );

        if (!dueReminder) return;

        this.currentReminder = dueReminder;
        this.reminderPopupVisible = true;
        this.shownReminderIds.add(dueReminder.id);

        console.log('DUE REMINDER FOUND:', dueReminder);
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
