import { Component, OnInit } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map } from 'rxjs/operators';
import { Validators } from '@angular/forms';
import { ITask, TaskSourceType } from '../task.model';
import { TaskFormService, TaskFormGroup } from './task-form.service';
import { TaskService } from '../service/task.service';
import { AlertError } from 'app/shared/alert/alert-error.model';
import { EventManager, EventWithContent } from 'app/core/util/event-manager.service';
import { DataUtils, FileLoadError } from 'app/core/util/data-util.service';
import { StatusEnum } from 'app/entities/enumerations/status-enum.model';
import { WhistleBlowerReportService } from 'app/entities/whistle-blower-report/service/whistle-blower-report.service';
import { IWhistleBlowerReport } from 'app/entities/whistle-blower-report/whistle-blower-report.model';

@Component({
  selector: 'jhi-task-update',
  templateUrl: './task-update.component.html',
})
export class TaskUpdateComponent implements OnInit {
  isSaving = false;
  task: ITask | null = null;
  statusEnumValues = Object.keys(StatusEnum);
  reportsSharedCollection: IWhistleBlowerReport[] = [];
  editForm: TaskFormGroup = this.taskFormService.createTaskFormGroup();

  sourceOptions = [
    // { value: TaskSourceType.BOD_CONCERN, label: 'BoDConcern' },
    // { value: TaskSourceType.INTERNAL_AUDIT_VP, label: 'Internal Audit VP' },
    { value: TaskSourceType.PRESIDENT_POLICE, label: 'Police' },
    // { value: TaskSourceType.PRESIDENT_ITSELF, label: 'President - Itself' },
    { value: TaskSourceType.PRESIDENT_WHISTLEBLOWER, label: 'Whistleblower' },
    { value: TaskSourceType.PRESIDENT_DIRECT_DISTRICT, label: 'Branch-to-District' },
  ];

  get fraudReports(): IWhistleBlowerReport[] {
    return this.reportsSharedCollection.filter(report => report.reportType === 'fraud');
  }

  constructor(
    protected dataUtils: DataUtils,
    protected eventManager: EventManager,
    protected taskService: TaskService,
    protected taskFormService: TaskFormService,
    protected activatedRoute: ActivatedRoute,
    protected whistleBlowerReportService: WhistleBlowerReportService,
    protected router: Router
  ) {}

  protected assignAfterCreate = false;
  protected prefillReportId?: string | null = null;

  compareReport = (o1: IWhistleBlowerReport | null, o2: IWhistleBlowerReport | null): boolean =>
    this.whistleBlowerReportService.compareWhistleBlowerReport(o1, o2);

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ task }) => {
      this.task = task;
      if (task) {
        this.updateForm(task);
      }
    });
    const sourceControl = this.editForm.get('sourceType');
    if (sourceControl) {
      this.configureSourceValidators(sourceControl.value as TaskSourceType | null);
      sourceControl.valueChanges.subscribe(source =>
        this.configureSourceValidators(source as TaskSourceType | null)
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    this.loadWhistleBlowerReport(() => {});

    // Check query params for whistleBlowerReportId (prefill) and assign flag
    this.activatedRoute.queryParamMap.subscribe(params => {
      const reportId = params.get('whistleBlowerReportId') ?? params.get('reportId');
      const assign = params.get('assign') ?? params.get('assignAfterCreate');
      if (assign && (assign === 'true' || assign === '1')) {
        this.assignAfterCreate = true;
      }
      if (reportId) {
        this.prefillReportId = reportId;
        // load single report and patch form
        this.whistleBlowerReportService.find(reportId).subscribe(resp => {
          const r = resp.body;
          if (r) {
            this.reportsSharedCollection = this.whistleBlowerReportService.addWhistleBlowerReportToCollectionIfMissing(this.reportsSharedCollection, r);
            this.editForm.patchValue({ whistleBlowerReport: r });
          }
        });
      }
    });
  }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    this.dataUtils.openFile(base64String, contentType);
  }

  setFileData(event: Event, field: string, isImage: boolean): void {
    this.dataUtils.loadFileToForm(event, this.editForm, field, isImage).subscribe({
      error: (err: FileLoadError) =>
        this.eventManager.broadcast(new EventWithContent<AlertError>('fraudMgtApp.error', { ...err, key: 'error.file.' + err.key })),
    });
  }

  previousState(): void {
    window.history.back();
  }

  save(): void {
    this.isSaving = true;
    const task = this.taskFormService.getTask(this.editForm);
    if (task.id !== null) {
      this.subscribeToSaveResponse(this.taskService.update(task));
    } else {
      this.subscribeToSaveResponse(this.taskService.create(task));
    }
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<ITask>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: resp => this.onSaveSuccess(resp.body ?? null),
      error: () => this.onSaveError(),
    });
  }

  protected onSaveSuccess(savedTask: ITask | null): void {
    if (this.assignAfterCreate && savedTask?.id) {
      const reportId = this.editForm.get('whistleBlowerReport')?.value?.id ?? this.prefillReportId;
      const queryParams: any = { taskId: savedTask.id };
      if (reportId) {
        queryParams.whistleBlowerReportId = reportId;
      }
      // navigate within the SPA to the assign-task creation page
      this.router.navigate(['/assign-task', 'new'], { queryParams });
      return;
    }
    this.previousState();
  }

  protected onSaveError(): void {
    // Api for inheritance.
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(task: ITask): void {
    this.task = task;
    this.taskFormService.resetForm(this.editForm, task);
    this.reportsSharedCollection = this.whistleBlowerReportService.addWhistleBlowerReportToCollectionIfMissing<IWhistleBlowerReport>(
      this.reportsSharedCollection,
      task.whistleBlowerReport
    );
  }

  protected loadWhistleBlowerReport(callback: () => void): void {
    this.whistleBlowerReportService
      .query()
      .pipe(map((res: HttpResponse<IWhistleBlowerReport[]>) => res.body ?? []))
      .pipe(
        map((reports: IWhistleBlowerReport[]) =>
          this.taskService.addTaskToCollectionIfMissing<IWhistleBlowerReport>(reports, this.task?.whistleBlowerReport)
        )
      )
      .subscribe((reports: IWhistleBlowerReport[]) => (this.reportsSharedCollection = reports));
  }

  isPresidentWhistleblowerSource(): boolean {
    const source = this.editForm.get('sourceType')?.value as TaskSourceType | null;
    return source === TaskSourceType.PRESIDENT_WHISTLEBLOWER;
  }

  isPoliceSource(): boolean {
    const source = this.editForm.get('sourceType')?.value as TaskSourceType | null;
    return source === TaskSourceType.PRESIDENT_POLICE;
  }

  isBranchToDistrictSource(): boolean {
    const source = this.editForm.get('sourceType')?.value as TaskSourceType | null;
    return source === TaskSourceType.PRESIDENT_DIRECT_DISTRICT;
  }

/*   isInternalAuditVpSource(): boolean {
    const source = this.editForm.get('sourceType')?.value as TaskSourceType | null;
    return source === TaskSourceType.INTERNAL_AUDIT_VP;
  } */

/*  isBodConcernSource(): boolean {
    const source = this.editForm.get('sourceType')?.value as TaskSourceType | null;
    return source === TaskSourceType.BOD_CONCERN;
 } */

  private configureSourceValidators(source: TaskSourceType | null): void {
    const whistleBlowerCtrl = this.editForm.get('whistleBlowerReport');
    const policeCaseNumberCtrl = this.editForm.get('policeCaseNumber');
    const reportingOfficerNameCtrl = this.editForm.get('reportingOfficerName');
    const policeStationDepartmentCtrl = this.editForm.get('policeStationDepartment');
    const officerContactInformationCtrl = this.editForm.get('officerContactInformation');
    const policeFraudTypeCtrl = this.editForm.get('policeFraudType');
    const branchNameCtrl = this.editForm.get('branchName');
    const districtNameCtrl = this.editForm.get('districtName');
    const submitterNameCtrl = this.editForm.get('submitterName');
    const submitterRolePositionCtrl = this.editForm.get('submitterRolePosition');
    const transactionIdsCtrl = this.editForm.get('transactionIds');
    const branchFraudTypeCtrl = this.editForm.get('branchFraudType');

    if (whistleBlowerCtrl) {
      whistleBlowerCtrl.clearValidators();
      if (source === TaskSourceType.PRESIDENT_WHISTLEBLOWER) {
        whistleBlowerCtrl.addValidators([Validators.required]);
      }
      whistleBlowerCtrl.updateValueAndValidity({ emitEvent: false });
    }

    if (policeCaseNumberCtrl && reportingOfficerNameCtrl && policeStationDepartmentCtrl && officerContactInformationCtrl && policeFraudTypeCtrl) {
      policeCaseNumberCtrl.clearValidators();
      reportingOfficerNameCtrl.clearValidators();
      policeStationDepartmentCtrl.clearValidators();
      officerContactInformationCtrl.clearValidators();
      policeFraudTypeCtrl.clearValidators();
      if (source === TaskSourceType.PRESIDENT_POLICE) {
        policeCaseNumberCtrl.addValidators([Validators.required]);
        reportingOfficerNameCtrl.addValidators([Validators.required]);
        policeStationDepartmentCtrl.addValidators([Validators.required]);
        officerContactInformationCtrl.addValidators([Validators.required]);
        policeFraudTypeCtrl.addValidators([Validators.required]);
      }
      policeCaseNumberCtrl.updateValueAndValidity({ emitEvent: false });
      reportingOfficerNameCtrl.updateValueAndValidity({ emitEvent: false });
      policeStationDepartmentCtrl.updateValueAndValidity({ emitEvent: false });
      officerContactInformationCtrl.updateValueAndValidity({ emitEvent: false });
      policeFraudTypeCtrl.updateValueAndValidity({ emitEvent: false });
    }

    if (branchNameCtrl && districtNameCtrl && submitterNameCtrl && submitterRolePositionCtrl && branchFraudTypeCtrl) {
      branchNameCtrl.clearValidators();
      districtNameCtrl.clearValidators();
      submitterNameCtrl.clearValidators();
      submitterRolePositionCtrl.clearValidators();
      transactionIdsCtrl?.clearValidators();
      branchFraudTypeCtrl.clearValidators();
      if (source === TaskSourceType.PRESIDENT_DIRECT_DISTRICT) {
        branchNameCtrl.addValidators([Validators.required]);
        districtNameCtrl.addValidators([Validators.required]);
        submitterNameCtrl.addValidators([Validators.required]);
        submitterRolePositionCtrl.addValidators([Validators.required]);
        branchFraudTypeCtrl.addValidators([Validators.required]);
      }
      branchNameCtrl.updateValueAndValidity({ emitEvent: false });
      districtNameCtrl.updateValueAndValidity({ emitEvent: false });
      submitterNameCtrl.updateValueAndValidity({ emitEvent: false });
      submitterRolePositionCtrl.updateValueAndValidity({ emitEvent: false });
      transactionIdsCtrl?.updateValueAndValidity({ emitEvent: false });
      branchFraudTypeCtrl.updateValueAndValidity({ emitEvent: false });
    }
  }
}
