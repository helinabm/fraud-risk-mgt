import { Component } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { IWhistleBlowerReport } from '../whistle-blower-report.model';
import { WhistleBlowerReportService } from '../service/whistle-blower-report.service';
import { ITEM_REJECTED_EVENT } from 'app/config/navigation.constants';

@Component({
  templateUrl: './whistle-blower-report-reject-dialog.component.html',
})
export class WhistleBlowerReportRejectDialogComponent {
  whistleBlowerReport?: IWhistleBlowerReport;
  isSubmitting = false;
  errorMsg?: string;

  constructor(
    protected whistleBlowerReportService: WhistleBlowerReportService,
    protected activeModal: NgbActiveModal
  ) {}

  cancel(): void {
    this.activeModal.dismiss();
  }

  confirmReject(id: string): void {
    this.isSubmitting = true;
    this.errorMsg = undefined;

    this.whistleBlowerReportService.rejectReport(id).subscribe({
      next: res => {
        this.activeModal.close(ITEM_REJECTED_EVENT);
      },
      error: (err: any) => {
        this.isSubmitting = false;
  let serverMsg: string | undefined;
        const raw = err?.error;
        if (typeof raw === 'string') {
          serverMsg = raw;
        } else if (raw && typeof raw.message === 'string') {
          serverMsg = raw.message;
        } else if (typeof err?.statusText === 'string' && err.statusText) {
          serverMsg = err.statusText;
        }

        if (err?.status === 404) {
          this.errorMsg = serverMsg || 'Report not found.';
        } else if (err?.status === 401 || err?.status === 403) {
          this.errorMsg = 'You are not authorized to perform this action.';
        } else {
          this.errorMsg = serverMsg || 'Failed to reject report. Please try again.';
        }
      },
    });
  }
}
