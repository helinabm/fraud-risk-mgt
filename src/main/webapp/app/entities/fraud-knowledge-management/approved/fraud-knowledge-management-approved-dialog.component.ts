import { Component, OnInit } from '@angular/core';
import { IFraudKnowledgeManagement } from '../fraud-knowledge-management.model';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ITEM_APPROVED_EVENT } from 'app/config/navigation.constants';
import { FraudKnowledgeManagementService } from '../service/fraud-knowledge-management.service';

@Component({
  //selector: 'jhi-approved',
  templateUrl: './fraud-knowledge-management-approved-dialog.component.html',
  //styleUrls: ['./approved.component.scss']
})
export class FraudKnowledgeManagementApprovedDialogComponent {
  fraudKnowledgeManagement?: IFraudKnowledgeManagement;

  constructor(protected fraudKnowledgeManagementService: FraudKnowledgeManagementService , protected activeModal: NgbActiveModal) {}

  cancel(): void {
    this.activeModal.dismiss();
  }


  confirmApprove(id: string): void {
    this.fraudKnowledgeManagementService.approveReport(id).subscribe(() => {
      this.activeModal.close(ITEM_APPROVED_EVENT);
    });
}
}
