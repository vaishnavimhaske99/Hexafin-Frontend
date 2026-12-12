
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { LeadService } from '../../services/lead.service';

@Component({
  selector: 'app-email-campaign',
  templateUrl: './email-campaign.component.html',
  styleUrls: ['./email-campaign.component.css']
})
export class EmailCampaignComponent implements OnInit {

  selectedLeadIds: number[] = [];

  subject = '';
  emailBody = '';
sendingCampaign = false;
campaignMessage = '';
campaignError = '';
  emailConnected = false;
  connectedEmail = '';
  loadingEmailAccount = true;

  constructor(
    private router: Router,
    private leadService: LeadService
  ) {}

  ngOnInit(): void {
    const ids = history.state?.leadIds;

    if (Array.isArray(ids)) {
      this.selectedLeadIds = ids;
    }

    this.loadEmailAccount();
  }

  loadEmailAccount(): void {
    this.loadingEmailAccount = true;

    this.leadService.getMyEmailAccount().subscribe({
      next: (response) => {
        this.emailConnected = response.connected;
        this.connectedEmail = response.email || '';
        this.loadingEmailAccount = false;
      },
      error: (error) => {
        console.error('Email account error:', error);
        this.loadingEmailAccount = false;
      }
    });
  }

  sendCampaign(): void {
  this.campaignMessage = '';
  this.campaignError = '';

  if (!this.selectedLeadIds.length) {
    this.campaignError = 'Please select at least one enquiry.';
    return;
  }

  if (!this.subject.trim() || !this.emailBody.trim()) {
    this.campaignError = 'Please enter email subject and message.';
    return;
  }

  if (!this.emailConnected) {
    this.campaignError = 'Please connect your email account first.';
    return;
  }

  this.sendingCampaign = true;

  this.leadService.sendEmailCampaign(
    this.selectedLeadIds,
    this.subject,
    this.emailBody
  ).subscribe({
    next: (response) => {
      this.sendingCampaign = false;
      this.campaignMessage =
        `Campaign completed. Sent: ${response.sentCount}, Failed: ${response.failedCount}`;
    },
    error: (error) => {
      this.sendingCampaign = false;
      this.campaignError =
        error.error?.message || 'Campaign sending failed.';
      console.error('Campaign error:', error);
    }
  });
}
  goBack(): void {
    this.router.navigate(['/']);
  }
}
