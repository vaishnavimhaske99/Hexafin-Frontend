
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

    // Check immediately after login
    this.checkDueReminders();

    // Check every 30 seconds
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

        console.log('SELECTED REMINDER:', dueReminder);

        if (!dueReminder) {
          console.log('NO DUE REMINDER FOUND');
          return;
        }

        this.currentReminder = dueReminder;
        this.reminderPopupVisible = true;
        this.shownReminderIds.add(dueReminder.id);

        console.log('POPUP OPEN:', this.currentReminder);
      },

      error: (err) => {
        console.error('REMINDER API FAILED:', err);
        console.error('STATUS:', err.status);
        console.error('ERROR DETAILS:', err.error);
      }

    });
  }

  closeReminderPopup(): void {

    if (!this.currentReminder) return;

    const reminderId = this.currentReminder.id;

    this.leadService.markReminderSent(reminderId).subscribe({

      next: () => {
        console.log('REMINDER MARKED AS SENT:', reminderId);

        this.reminderPopupVisible = false;
        this.currentReminder = null;
      },

      error: (err) => {
        console.error('UNABLE TO MARK REMINDER AS SENT:', err);

        this.reminderPopupVisible = false;
        this.currentReminder = null;
      }

    });
  }

  ngOnDestroy(): void {
    this.reminderSubscription?.unsubscribe();
    console.log('SALES REMINDER POLLING STOPPED');
  }

}
