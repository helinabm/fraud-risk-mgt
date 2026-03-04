import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';
import { finalize, map } from 'rxjs/operators';

import { FraudKnowledgeManagementFormService, FraudKnowledgeManagementFormGroup } from './fraud-knowledge-management-form.service';
import { IFraudKnowledgeManagement } from '../fraud-knowledge-management.model';
import { FraudKnowledgeManagementService } from '../service/fraud-knowledge-management.service';
import { IEmployee } from 'app/entities/employee/employee.model';
import { EmployeeService } from 'app/entities/employee/service/employee.service';
import { IFraudInvestigationReport } from 'app/entities/fraud-investigation-report/fraud-investigation-report.model';
import { FraudInvestigationReportService } from 'app/entities/fraud-investigation-report/service/fraud-investigation-report.service';
import { IFraudType } from 'app/entities/fraud-type/fraud-type.model';
import { FraudTypeService } from 'app/entities/fraud-type/service/fraud-type.service';
import { IBankAccount } from 'app/entities/bank-account/bank-account.model';
import { BankAccountService } from 'app/entities/bank-account/service/bank-account.service';
import { IBankService } from 'app/entities/bank-service/bank-service.model';
import { BankServiceService } from 'app/entities/bank-service/service/bank-service.service';
import { IInternalEmployee } from 'app/entities/internal-employee/internal-employee.model';
import { InternalEmployeeService } from 'app/entities/internal-employee/service/internal-employee.service';
import { IExternalEmployee } from 'app/entities/external-employee/external-employee.model';
import { ExternalEmployeeService } from 'app/entities/external-employee/service/external-employee.service';
import { FraudTypeByIncident } from 'app/entities/enumerations/fraud-type-by-incident.model';
import { SuspectedFraudster } from 'app/entities/enumerations/suspected-fraudster.model';
import { Validators } from '@angular/forms';

@Component({
  selector: 'jhi-fraud-knowledge-management-update',
  templateUrl: './fraud-knowledge-management-update.component.html',
})
export class FraudKnowledgeManagementUpdateComponent implements OnInit {
  isSaving = false;
  fraudKnowledgeManagement: IFraudKnowledgeManagement | null = null;
  fraudTypeByIncidentValues = Object.keys(FraudTypeByIncident);
  suspectedFraudsterValues = Object.keys(SuspectedFraudster);
  openSections: Set<string> = new Set([
    'message',
    '',
  ]);
  employeesSharedCollection: IEmployee[] = [];
  fraudInvestigationReportsSharedCollection: IFraudInvestigationReport[] = [];
  fraudTypesSharedCollection: IFraudType[] = [];
  bankAccountsSharedCollection: IBankAccount[] = [];
  bankServicesSharedCollection: IBankService[] = [];
  internalEmployeesSharedCollection: IInternalEmployee[] = [];
  externalEmployeesSharedCollection: IExternalEmployee[] = [];

  editForm: FraudKnowledgeManagementFormGroup = this.fraudKnowledgeManagementFormService.createFraudKnowledgeManagementFormGroup();
  @Output() formSubmitted = new EventEmitter<string>(); // Emit the ID of the submitted item
  
  constructor(
    protected fraudKnowledgeManagementService: FraudKnowledgeManagementService,
    protected fraudKnowledgeManagementFormService: FraudKnowledgeManagementFormService,
    protected employeeService: EmployeeService,
    protected fraudInvestigationReportService: FraudInvestigationReportService,
    protected fraudTypeService: FraudTypeService,
    protected bankAccountService: BankAccountService,
    protected bankServiceService: BankServiceService,
    protected internalEmployeeService: InternalEmployeeService,
    protected externalEmployeeService: ExternalEmployeeService,
    protected activatedRoute: ActivatedRoute,
    private router: Router
  ) {}

  compareEmployee = (o1: IEmployee | null, o2: IEmployee | null): boolean => this.employeeService.compareEmployee(o1, o2);

  compareFraudInvestigationReport = (o1: IFraudInvestigationReport | null, o2: IFraudInvestigationReport | null): boolean =>
    this.fraudInvestigationReportService.compareFraudInvestigationReport(o1, o2);

  compareFraudType = (o1: IFraudType | null, o2: IFraudType | null): boolean => this.fraudTypeService.compareFraudType(o1, o2);

  compareBankAccount = (o1: IBankAccount | null, o2: IBankAccount | null): boolean => this.bankAccountService.compareBankAccount(o1, o2);

  compareBankService = (o1: IBankService | null, o2: IBankService | null): boolean => this.bankServiceService.compareBankService(o1, o2);

  compareInternalEmployee = (o1: IInternalEmployee | null, o2: IInternalEmployee | null): boolean =>
    this.internalEmployeeService.compareInternalEmployee(o1, o2);

  compareExternalEmployee = (o1: IExternalEmployee | null, o2: IExternalEmployee | null): boolean =>
    this.externalEmployeeService.compareExternalEmployee(o1, o2);

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ fraudKnowledgeManagement }) => {
      this.fraudKnowledgeManagement = fraudKnowledgeManagement;
      if (fraudKnowledgeManagement) {
        this.updateForm(fraudKnowledgeManagement);
      }

      this.loadRelationshipsOptions();
    });
   /*  this.editForm.get('fraudIncident')?.valueChanges.subscribe(value => {
      this.updateConditionalValidators(value);
    }); */
  }
/*   updateValidators(fraudIncidentValue: FraudTypeByIncident | null | undefined): void {
    const actualIncidentControl = this.editForm.get('actualIncident');
    const attemptIncidentControl = this.editForm.get('attemptIncident');
    const reasonForFailureControl = this.editForm.get('reasonForFailure');
  
    // Ensure fraudIncidentValue is a string by providing a default
    const incidentType = fraudIncidentValue ?? "";
  
    // Clear existing validators
    actualIncidentControl?.clearValidators();
    attemptIncidentControl?.clearValidators();
    reasonForFailureControl?.clearValidators();
  
    // Conditionally add validators
    if (incidentType === 'ACTUAL') {
      actualIncidentControl?.addValidators([Validators.required]);
    } else if (incidentType === 'ATTEMPT') {
      attemptIncidentControl?.addValidators([Validators.required]);
      reasonForFailureControl?.addValidators([Validators.required]);
    }
  
    // Update the validation status
    actualIncidentControl?.updateValueAndValidity();
    attemptIncidentControl?.updateValueAndValidity();
    reasonForFailureControl?.updateValueAndValidity();
  } */
  
    updateConditionalValidators(fraudIncident: string | null | undefined): void {
      const actualIncidentControl = this.editForm.get('actualIncident');
      const attemptIncidentControl = this.editForm.get('attemptIncident');
      const reasonForFailureControl = this.editForm.get('reasonForFailure');
  
      // Clear all validators first
      actualIncidentControl?.clearValidators();
      attemptIncidentControl?.clearValidators();
      reasonForFailureControl?.clearValidators();
  
      if (fraudIncident === 'ACTUAL') {
        actualIncidentControl?.setValidators([Validators.required]);
      } else if (fraudIncident === 'ATTEMPT') {
        attemptIncidentControl?.setValidators([Validators.required]);
        reasonForFailureControl?.setValidators([Validators.required]);
      }
  
      // Update validators
      actualIncidentControl?.updateValueAndValidity();
      attemptIncidentControl?.updateValueAndValidity();
      reasonForFailureControl?.updateValueAndValidity();
    }

  previousState(): void {
    window.history.back();
  }

  save(): void {
    this.isSaving = true;
    const fraudKnowledgeManagement = this.fraudKnowledgeManagementFormService.getFraudKnowledgeManagement(this.editForm);
    if (fraudKnowledgeManagement.id !== null) {
      this.subscribeToSaveResponse(this.fraudKnowledgeManagementService.update(fraudKnowledgeManagement));
      this.formSubmitted.emit(fraudKnowledgeManagement.id); // Emit the ID on submit
    } else {
      this.subscribeToSaveResponse(this.fraudKnowledgeManagementService.create(fraudKnowledgeManagement));
    }
  }
/*   onSubmit(): void {
    this.isSaving = true;
    this.fraudKnowledgeManagementService.submitFraudKnowledgeManagement(this.editForm.value as IFraudKnowledgeManagement).subscribe(
      response => {
        this.isSaving = false;
        // Handle successful response
      },
      error => {
        this.isSaving = false;
        // Handle error
      }
    );
  } */
   /*  onSubmit(): void {
      if (this.fraudKnowledgeManagement?.id != null) {
        this.formSubmitted.emit(this.fraudKnowledgeManagement.id); // Emit the ID directly as a string
      } else {
        console.error('fraudKnowledgeManagement is null or does not have an id.');
      }
    }    
     */
    onSubmit(): void {
      if (this.fraudKnowledgeManagement?.id != null) {
        const fraudId = Number(this.fraudKnowledgeManagement.id);
        if (!isNaN(fraudId)) {
          this.isSaving = true;
          // Call save logic (API call, etc.)
          this.fraudKnowledgeManagementService.update(this.fraudKnowledgeManagement).subscribe({
            next: () => {
              this.formSubmitted.emit(this.fraudKnowledgeManagement?.id); // Emit the event if needed for a global handler
              this.router.navigate(['/fraud-knowledge-management'], {
                queryParams: { submittedId: fraudId },
              });
            },
            error: () => (this.isSaving = false),
          });
        } else {
          console.error('Invalid ID format. Could not convert to a number.');
        }
      } else {
        console.error('fraudKnowledgeManagement is null or does not have an id.');
      }
    }

      protected subscribeToSaveResponse(result: Observable<HttpResponse<IFraudKnowledgeManagement>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: () => this.onSaveSuccess(),
      error: () => this.onSaveError(),
    });
  }

  protected onSaveSuccess(): void {
    this.previousState();
  }

  protected onSaveError(): void {
    // Api for inheritance.
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(fraudKnowledgeManagement: IFraudKnowledgeManagement): void {
    this.fraudKnowledgeManagement = fraudKnowledgeManagement;
    this.fraudKnowledgeManagementFormService.resetForm(this.editForm, fraudKnowledgeManagement);

    this.employeesSharedCollection = this.employeeService.addEmployeeToCollectionIfMissing<IEmployee>(
      this.employeesSharedCollection,
      fraudKnowledgeManagement.employee
    );
    this.fraudInvestigationReportsSharedCollection =
      this.fraudInvestigationReportService.addFraudInvestigationReportToCollectionIfMissing<IFraudInvestigationReport>(
        this.fraudInvestigationReportsSharedCollection,
        fraudKnowledgeManagement.fraudInvestigationReport
      );
    this.fraudTypesSharedCollection = this.fraudTypeService.addFraudTypeToCollectionIfMissing<IFraudType>(
      this.fraudTypesSharedCollection,
      fraudKnowledgeManagement.fraudType
    );
    this.bankAccountsSharedCollection = this.bankAccountService.addBankAccountToCollectionIfMissing<IBankAccount>(
      this.bankAccountsSharedCollection,
      fraudKnowledgeManagement.bankAccount
    );
    this.bankServicesSharedCollection = this.bankServiceService.addBankServiceToCollectionIfMissing<IBankService>(
      this.bankServicesSharedCollection,
      fraudKnowledgeManagement.bankService
    );
    this.internalEmployeesSharedCollection = this.internalEmployeeService.addInternalEmployeeToCollectionIfMissing<IInternalEmployee>(
      this.internalEmployeesSharedCollection,
      fraudKnowledgeManagement.internalEmployee
    );
    this.externalEmployeesSharedCollection = this.externalEmployeeService.addExternalEmployeeToCollectionIfMissing<IExternalEmployee>(
      this.externalEmployeesSharedCollection,
      fraudKnowledgeManagement.externalEmployee
    );
  }

  toggleSection(section: string): void {
    if (this.isSectionOpen(section)) {
      this.openSections.delete(section);
    } else {
      this.openSections.add(section);
    }
  }

  isSectionOpen(section: string): boolean {
    return this.openSections.has(section);
  }






  quillModules = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],
      ['blockquote', 'code-block'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ header: [1, 2, 3, 4, 5, 6, false] }],
      [{ color: [] }, { background: [] }],
      ['link'],
      ['clean'],
    ],
  };
/*   protected loadRelationshipsOptions(): void {
    this.employeeService
      .query()
      .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
      .pipe(
        map((employees: IEmployee[]) =>
          this.employeeService.addEmployeeToCollectionIfMissing<IEmployee>(employees, this.fraudKnowledgeManagement?.employee)
        )
      )
      .subscribe((employees: IEmployee[]) => (this.employeesSharedCollection = employees));

    this.fraudInvestigationReportService
      .query()
      .pipe(map((res: HttpResponse<IFraudInvestigationReport[]>) => res.body ?? []))
      .pipe(
        map((fraudInvestigationReports: IFraudInvestigationReport[]) =>
          this.fraudInvestigationReportService.addFraudInvestigationReportToCollectionIfMissing<IFraudInvestigationReport>(
            fraudInvestigationReports,
            this.fraudKnowledgeManagement?.fraudInvestigationReport
          )
        )
      )
      .subscribe(
        (fraudInvestigationReports: IFraudInvestigationReport[]) =>
          (this.fraudInvestigationReportsSharedCollection = fraudInvestigationReports)
      );

    this.fraudTypeService
      .query()
      .pipe(map((res: HttpResponse<IFraudType[]>) => res.body ?? []))
      .pipe(
        map((fraudTypes: IFraudType[]) =>
          this.fraudTypeService.addFraudTypeToCollectionIfMissing<IFraudType>(fraudTypes, this.fraudKnowledgeManagement?.fraudType)
        )
      )
      .subscribe((fraudTypes: IFraudType[]) => (this.fraudTypesSharedCollection = fraudTypes));

    this.bankAccountService
      .query()
      .pipe(map((res: HttpResponse<IBankAccount[]>) => res.body ?? []))
      .pipe(
        map((bankAccounts: IBankAccount[]) =>
          this.bankAccountService.addBankAccountToCollectionIfMissing<IBankAccount>(
            bankAccounts,
            this.fraudKnowledgeManagement?.bankAccount
          )
        )
      )
      .subscribe((bankAccounts: IBankAccount[]) => (this.bankAccountsSharedCollection = bankAccounts));

    this.bankServiceService
      .query()
      .pipe(map((res: HttpResponse<IBankService[]>) => res.body ?? []))
      .pipe(
        map((bankServices: IBankService[]) =>
          this.bankServiceService.addBankServiceToCollectionIfMissing<IBankService>(
            bankServices,
            this.fraudKnowledgeManagement?.bankService
          )
        )
      )
      .subscribe((bankServices: IBankService[]) => (this.bankServicesSharedCollection = bankServices));

    this.internalEmployeeService
      .query()
      .pipe(map((res: HttpResponse<IInternalEmployee[]>) => res.body ?? []))
      .pipe(
        map((internalEmployees: IInternalEmployee[]) =>
          this.internalEmployeeService.addInternalEmployeeToCollectionIfMissing<IInternalEmployee>(
            internalEmployees,
            this.fraudKnowledgeManagement?.internalEmployee
          )
        )
      )
      .subscribe((internalEmployees: IInternalEmployee[]) => (this.internalEmployeesSharedCollection = internalEmployees));

    this.externalEmployeeService
      .query()
      .pipe(map((res: HttpResponse<IExternalEmployee[]>) => res.body ?? []))
      .pipe(
        map((externalEmployees: IExternalEmployee[]) =>
          this.externalEmployeeService.addExternalEmployeeToCollectionIfMissing<IExternalEmployee>(
            externalEmployees,
            this.fraudKnowledgeManagement?.externalEmployee
          )
        )
      )
      .subscribe((externalEmployees: IExternalEmployee[]) => (this.externalEmployeesSharedCollection = externalEmployees));
  } */

      protected loadRelationshipsOptions(): void {
        forkJoin({
          employees: this.employeeService.query().pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? [])),
          fraudReports: this.fraudInvestigationReportService.query().pipe(map((res: HttpResponse<IFraudInvestigationReport[]>) => res.body ?? [])),
          fraudTypes: this.fraudTypeService.query().pipe(map((res: HttpResponse<IFraudType[]>) => res.body ?? [])),
          bankAccounts: this.bankAccountService.query().pipe(map((res: HttpResponse<IBankAccount[]>) => res.body ?? [])),
          bankServices: this.bankServiceService.query().pipe(map((res: HttpResponse<IBankService[]>) => res.body ?? [])),
          internalEmployees: this.internalEmployeeService.query().pipe(map((res: HttpResponse<IInternalEmployee[]>) => res.body ?? [])),
          externalEmployees: this.externalEmployeeService.query().pipe(map((res: HttpResponse<IExternalEmployee[]>) => res.body ?? [])),
        }).subscribe(({ employees, fraudReports, fraudTypes, bankAccounts, bankServices, internalEmployees, externalEmployees }) => {
          this.employeesSharedCollection = this.employeeService.addEmployeeToCollectionIfMissing(employees, this.fraudKnowledgeManagement?.employee);
          this.fraudInvestigationReportsSharedCollection = this.fraudInvestigationReportService.addFraudInvestigationReportToCollectionIfMissing(
            fraudReports, this.fraudKnowledgeManagement?.fraudInvestigationReport
          );
          this.fraudTypesSharedCollection = this.fraudTypeService.addFraudTypeToCollectionIfMissing(fraudTypes, this.fraudKnowledgeManagement?.fraudType);
          this.bankAccountsSharedCollection = this.bankAccountService.addBankAccountToCollectionIfMissing(bankAccounts, this.fraudKnowledgeManagement?.bankAccount);
          this.bankServicesSharedCollection = this.bankServiceService.addBankServiceToCollectionIfMissing(bankServices, this.fraudKnowledgeManagement?.bankService);
          this.internalEmployeesSharedCollection = this.internalEmployeeService.addInternalEmployeeToCollectionIfMissing(internalEmployees, this.fraudKnowledgeManagement?.internalEmployee);
          this.externalEmployeesSharedCollection = this.externalEmployeeService.addExternalEmployeeToCollectionIfMissing(externalEmployees, this.fraudKnowledgeManagement?.externalEmployee);
        });
      }
      
    }
