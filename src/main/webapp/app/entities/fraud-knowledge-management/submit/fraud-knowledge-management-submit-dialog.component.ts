import { Component, OnInit } from '@angular/core';
import { IFraudKnowledgeManagement } from '../fraud-knowledge-management.model';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ITEM_SUBMITTED_EVENT } from 'app/config/navigation.constants';
import { FraudKnowledgeManagementService } from '../service/fraud-knowledge-management.service';

@Component({
  //selector: 'jhi-approved',
  templateUrl: './fraud-knowledge-management-submit-dialog.component.html',
  //styleUrls: ['./approved.component.scss']
})
export class FraudKnowledgeManagementsubmitDialogComponent {
  fraudKnowledgeManagement?: IFraudKnowledgeManagement;

  constructor(protected fraudKnowledgeManagementService: FraudKnowledgeManagementService , protected activeModal: NgbActiveModal) {}

  cancel(): void {
    this.activeModal.dismiss();
  }


  confirmSubmit(id: string): void {
    this.fraudKnowledgeManagementService.submitReport(id).subscribe(() => {
      this.activeModal.close(ITEM_SUBMITTED_EVENT);
    });
}
}
