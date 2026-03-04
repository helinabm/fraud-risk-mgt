import { Component } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ITEM_APPROVED_EVENT } from 'app/config/navigation.constants';
import { IFraudInvestigationReport } from '../fraud-investigation-report.model';
import { FraudInvestigationReportService } from '../service/fraud-investigation-report.service';

@Component({
  templateUrl: './fraud-investigation-report-approved-dialog.component.html',
})
export class FraudInvestigationReportApprovedDialogComponent {
  fraudInvestigationReport?: IFraudInvestigationReport;
  isSubmitting = false;
  errorMsg?: string;

  constructor(
    protected fraudInvestigationReportService: FraudInvestigationReportService,
    protected activeModal: NgbActiveModal
  ) {}

  cancel(): void {
    this.activeModal.dismiss();
  }

  confirmApprove(id: string): void {
    this.isSubmitting = true;
    this.errorMsg = undefined;

    this.fraudInvestigationReportService.approveReport(id).subscribe({
      next: () => {
        this.activeModal.close(ITEM_APPROVED_EVENT);
      },
      error: (err: any) => {
        this.isSubmitting = false;
        // Extract readable message
        let serverMsg: string | undefined;
        const raw = err?.error;
        if (typeof raw === 'string') serverMsg = raw;
        else if (raw && typeof raw.message === 'string') serverMsg = raw.message;
        else if (typeof err?.statusText === 'string') serverMsg = err.statusText;

        if (err?.status === 404) this.errorMsg = serverMsg || 'Report not found.';
        else if (err?.status === 401 || err?.status === 403) this.errorMsg = 'You are not authorized to perform this action.';
        else this.errorMsg = serverMsg || 'Failed to approve report. Please try again.';
      },
    });
  }
}