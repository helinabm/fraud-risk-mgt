import { Component } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ITEM_SUBMITTED_EVENT } from 'app/config/navigation.constants';
import { IFraudInvestigationReport } from '../fraud-investigation-report.model';
import { FraudInvestigationReportService } from '../service/fraud-investigation-report.service';

@Component({
  templateUrl: './fraud-investigation-report-submit-dialog.component.html',
})
export class FraudInvestigationReportSubmitDialogComponent {
  fraudInvestigationReport?: IFraudInvestigationReport;

  constructor(protected fraudInvestigationReportService: FraudInvestigationReportService, protected activeModal: NgbActiveModal) {}

  cancel(): void {
    this.activeModal.dismiss();
  }


  

  confirmSubmit(id: string): void {
    this.fraudInvestigationReportService.submitReport(id).subscribe({
      next: () => {
        // Successfully submitted, close the modal
        this.activeModal.dismiss(ITEM_SUBMITTED_EVENT);
      },
      error: (error) => {
        // Log or display error
        console.error('Failed to submit the report:', error);
      },
    });
}
}