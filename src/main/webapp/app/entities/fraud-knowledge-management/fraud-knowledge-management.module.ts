import { NgModule } from '@angular/core';
import { SharedModule } from 'app/shared/shared.module';
import { FraudKnowledgeManagementComponent } from './list/fraud-knowledge-management.component';
import { FraudKnowledgeManagementDetailComponent } from './detail/fraud-knowledge-management-detail.component';
import { FraudKnowledgeManagementUpdateComponent } from './update/fraud-knowledge-management-update.component';
import { FraudKnowledgeManagementDeleteDialogComponent } from './delete/fraud-knowledge-management-delete-dialog.component';
import { FraudKnowledgeManagementRoutingModule } from './route/fraud-knowledge-management-routing.module';
import { QuillModule } from 'ngx-quill';
import { ApprovedReportComponent } from './approved-report/approved-report.component';
import { SubmittedReportComponent } from './submitted-report/submitted-report.component';
import { FraudKnowledgeManagementApprovedDialogComponent } from './approved/fraud-knowledge-management-approved-dialog.component';
import { FraudKnowledgeManagementsubmitDialogComponent } from './submit/fraud-knowledge-management-submit-dialog.component';

@NgModule({
  imports: [SharedModule, FraudKnowledgeManagementRoutingModule, QuillModule.forRoot(),],
  declarations: [
    FraudKnowledgeManagementComponent,
    FraudKnowledgeManagementDetailComponent,
    FraudKnowledgeManagementUpdateComponent,
    FraudKnowledgeManagementDeleteDialogComponent,
    ApprovedReportComponent,
    SubmittedReportComponent,
    FraudKnowledgeManagementsubmitDialogComponent,
    FraudKnowledgeManagementApprovedDialogComponent,

    
  ],
})
export class FraudKnowledgeManagementModule {}
