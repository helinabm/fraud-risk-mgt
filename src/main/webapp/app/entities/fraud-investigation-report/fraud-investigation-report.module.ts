import { NgModule } from '@angular/core';
import { SharedModule } from 'app/shared/shared.module';
import { FraudInvestigationReportComponent } from './list/fraud-investigation-report.component';
import { FraudInvestigationReportDetailComponent } from './detail/fraud-investigation-report-detail.component';
import { FraudInvestigationReportUpdateComponent } from './update/fraud-investigation-report-update.component';
import { FraudInvestigationReportDeleteDialogComponent } from './delete/fraud-investigation-report-delete-dialog.component';
import { FraudInvestigationReportRoutingModule } from './route/fraud-investigation-report-routing.module';
import { ConfirmationDialogComponent } from './update/confirmation-dialog.component';
import { SubmittedReportComponent } from './submitted-report/submitted-report.component';
import { FraudInvestigationReportSubmitDialogComponent } from './submit/fraud-investigation-report-submit-dialog.component';
import { QuillModule } from 'ngx-quill';
import { ApprovedReportComponent } from './approved-report/approved-report.component';
import { FraudInvestigationReportApprovedDialogComponent } from './approved/fraud-investigation-report-approved-dialog.component';


@NgModule({
  imports: [SharedModule, FraudInvestigationReportRoutingModule, QuillModule.forRoot(),],
  declarations: [
    FraudInvestigationReportComponent,
    FraudInvestigationReportDetailComponent,
    FraudInvestigationReportUpdateComponent,
    FraudInvestigationReportDeleteDialogComponent,
    ConfirmationDialogComponent,
    SubmittedReportComponent,
    ApprovedReportComponent,
    FraudInvestigationReportSubmitDialogComponent,
    FraudInvestigationReportApprovedDialogComponent
  ],
})
export class FraudInvestigationReportModule {}
