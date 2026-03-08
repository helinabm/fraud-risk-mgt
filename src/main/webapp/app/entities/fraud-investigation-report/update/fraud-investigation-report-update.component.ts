import { Component, OnInit } from '@angular/core';
import { HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map } from 'rxjs/operators';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { FraudInvestigationReportFormService, FraudInvestigationReportFormGroup } from './fraud-investigation-report-form.service';
import { IFraudInvestigationReport } from '../fraud-investigation-report.model';
import { FraudInvestigationReportService } from '../service/fraud-investigation-report.service';
import { AlertError } from 'app/shared/alert/alert-error.model';
import { EventManager, EventWithContent } from 'app/core/util/event-manager.service';
import { DataUtils, FileLoadError } from 'app/core/util/data-util.service';
import { IEmployee } from 'app/entities/employee/employee.model';
import { EmployeeService } from 'app/entities/employee/service/employee.service';
import { ITask } from 'app/entities/task/task.model';
import { TaskService } from 'app/entities/task/service/task.service';
import { ITeam } from 'app/entities/team/team.model';
import { TeamService } from 'app/entities/team/service/team.service';
import { ISignature } from 'app/entities/signature/signature.model';
import { SignatureService } from 'app/entities/signature/service/signature.service';
import { User } from 'app/entities/user/user.model';
import { ConfirmationDialogComponent } from './confirmation-dialog.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ITEM_CONFIRMED_EVENT } from 'app/config/navigation.constants';
import { IWhistleBlowerReport } from 'app/entities/whistle-blower-report/whistle-blower-report.model';
import { WhistleBlowerReportService } from 'app/entities/whistle-blower-report/service/whistle-blower-report.service';
import { IAssignTask } from 'app/entities/assign-task/assign-task.model';
import { AssignTaskService } from 'app/entities/assign-task/service/assign-task.service';
import { AlertService } from 'app/core/util/alert.service';
import { AdditionalFindingFormModel } from 'app/shared/additionalFinding.model';

@Component({
  selector: 'jhi-fraud-investigation-report-update',
  templateUrl: './fraud-investigation-report-update.component.html',
  styleUrls: ['./fraud-investigation-report-update.component.scss'],
})
export class FraudInvestigationReportUpdateComponent implements OnInit {
  isSaving = false;
  isSubmitted = false; 
  fraudInvestigationReport: IFraudInvestigationReport | null = null;
  employee: IEmployee[] | undefined | null = [];
  employeesSharedCollection: IEmployee[] = [];
  tasksSharedCollection: ITask[] = [];
  teamsSharedCollection: ITeam[] = [];
  selectedEmployees: IEmployee[] = [];
  selectedItems: any[] = [];
  dropdownSettings = {};
  nameOfMembers: IEmployee[] | undefined | null = [];
  signature: ISignature[] | undefined | null = [];
  editForm: FraudInvestigationReportFormGroup = this.fraudInvestigationReportFormService.createFraudInvestigationReportFormGroup();

  comments: string[] = [];
  objectiveComments: string[] = [];
  currentUser: User | null = null;
  openSections: Set<string> = new Set([
    'introduction',
    'objective',
    'scope',
    'limitation',
    'methodology',
    'findingAndAnalysis',
    'conclusion',
    'recommendation',
    '',
  ]);

  assignTask: IAssignTask | undefined;
  whistleBlowerReport: IWhistleBlowerReport | null = null;
  task: ITask | null = null;
  selectedSection: string | null = null;
  sectionVisibility: { [key: string]: boolean } = {};
  commentsField: { [key: string]: string[] } = {};
  newCommentText = '';
  activeCommentField = '';
  activeSection: string | null = null;

  constructor(
    protected dataUtils: DataUtils,
    protected eventManager: EventManager,
    protected fraudInvestigationReportService: FraudInvestigationReportService,
    protected fraudInvestigationReportFormService: FraudInvestigationReportFormService,
    protected employeeService: EmployeeService,
    protected taskService: TaskService,
    protected teamService: TeamService,
    protected activatedRoute: ActivatedRoute,
    protected signatureService: SignatureService,
    private fb: FormBuilder,
    private modalService: NgbModal,
    protected whistleBlowerReportService: WhistleBlowerReportService,
    private alertService: AlertService
  ) {}

  compareEmployee = (o1: IEmployee | null, o2: IEmployee | null): boolean => this.employeeService.compareEmployee(o1, o2);

  compareTask = (o1: ITask | null, o2: ITask | null): boolean => this.taskService.compareTask(o1, o2);

  compareTeam = (o1: ITeam | null, o2: ITeam | null): boolean => this.teamService.compareTeam(o1, o2);

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ fraudInvestigationReport }) => {
      this.fraudInvestigationReport = fraudInvestigationReport;
      if (fraudInvestigationReport) {
        this.updateForm(fraudInvestigationReport);
        this.comments = fraudInvestigationReport.comments || [];
        this.objectiveComments = fraudInvestigationReport.objectiveComments || [];
      }

      const userString = localStorage.getItem('user');
      if (userString) {
        this.currentUser = JSON.parse(userString) as User;
      }

      this.loadRelationshipsOptions();
      this.loadEmployees();
      this.setSelectedEmployees();
    });

    this.activatedRoute.queryParams.subscribe(params => {
      const whistleBlowerReportId = params['whistleBlowerReportId'];
      const taskId = params['taskId'];

      if (whistleBlowerReportId) {
        this.whistleBlowerReportService.find(whistleBlowerReportId).subscribe(response => {
          this.whistleBlowerReport = response.body;
        });
      }

      if (taskId) {
        this.taskService.find(taskId).subscribe(response => {
          const task = response.body;
          if (task) {
            this.editForm.patchValue({ task });
          }
        });
      }
    });
  }

  onFileSelected(event: any, index: number): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];

        const attachmentsArray = this.editForm.controls['additionalAttachments'] as FormArray;
        attachmentsArray.at(index).patchValue({
          file: base64String, 
          contentType: file.type,
        });
      };
    }
  }

  // eslint-disable-next-line @typescript-eslint/member-ordering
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

  toggleField(section: string): void {
    this.activeSection = this.activeSection === section ? null : section;
  }

  isSectionVisible(section: string): boolean {
    return this.activeSection === section;
  }

  openCommentPopup(field: string): void {
    this.activeCommentField = field;
    this.newCommentText = '';
    const modal = new (window as any).bootstrap.Modal(document.getElementById('commentModal')!);

    modal.show();
  }

  addComments(field: string): void {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!this.commentsField[field]) {
      this.commentsField[field] = [];
    }
    if (this.newCommentText.trim()) {
      this.commentsField[field].push(this.newCommentText.trim());
      this.newCommentText = '';
    }
    const modalInstance = (window as any).bootstrap.Modal.getInstance(document.getElementById('commentModal')!);
    modalInstance?.hide();
  }

  removeAttachment(index: number): void {
    const findingGroup = this.additionalFindingsControls.at(index) as FormGroup;
    const attachments = findingGroup.get('attachments') as FormArray | null;
    if (attachments && attachments.length > 0) {
      attachments.removeAt(attachments.length - 1);
    }
  }
  

  addComment(commentType: 'comments' | 'objectiveComments'): void {
    const newCommentControl = this.editForm.get(commentType === 'comments' ? 'newComment' : 'newObjectiveComment');
    const newComment = newCommentControl!.value?.trim();

    if (newComment && this.currentUser) {
      const newCommentWithAuthor = `${newComment} - ${this.currentUser.login}`;

      if (commentType === 'comments') {
        this.comments.push(newCommentWithAuthor);
      } else {
        this.objectiveComments.push(newCommentWithAuthor);
      }

      newCommentControl!.reset();
    }
  }

  get additionalFindingsControls(): FormArray {
    return this.editForm.get('additionalFindings') as FormArray;
  }

  markFindingTouched(index: number): void {
    const arr = this.editForm.get('additionalFindings') as FormArray;
    const group = arr?.at(index) as FormGroup | undefined;
    group?.get('text')?.markAsTouched();
  }

  groupInvalid(index: number): boolean {
    const arr = this.editForm.get('additionalFindings') as FormArray;
    const group = arr?.at(index) as FormGroup | undefined;
    const ctrl = group?.get('text');
    return !!ctrl && ctrl.invalid && (ctrl.touched || this.isSubmitted);
  }

  onFindingChanged(index: number): void {
    const arr = this.editForm.get('additionalFindings') as FormArray;
    const group = arr?.at(index) as FormGroup | undefined;
    const ctrl = group?.get('text');
    ctrl?.updateValueAndValidity({ onlySelf: true, emitEvent: false });
  }

  hasContent(controlName: string): boolean {
    const value: string = (this.editForm.get(controlName)?.value ?? '') as string;
    const stripped = value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    return stripped.length > 0;
  }

  addFinding(): void {
    const fa = this.editForm.get('additionalFindings') as FormArray;
    fa.push(this.createFindingForm());
  }

  removeFinding(index: number): void {
    (this.editForm.get('additionalFindings') as FormArray).removeAt(index);
  }
  
  loadEmployees(): void {
    this.employeeService
      .query()
      .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
      .subscribe((employees: IEmployee[]) => {
        this.employee = employees;
        this.setSelectedEmployees();
      });
  }

  setSelectedEmployees(): void {
    if (this.fraudInvestigationReport && this.employee) {
      const selectedEmployeeIds = this.fraudInvestigationReport.employee?.map(employee => employee.id) ?? [];
      this.selectedEmployees = this.employee.filter(employee => selectedEmployeeIds.includes(employee.id));
      this.selectedItems = this.selectedEmployees.map(employee => employee.id);
    }
  }
openExecutiveSummaryAnnex(): void {
  const file = this.editForm.get('executiveSummaryAnnex')?.value as string;
  const type = this.editForm.get('executiveSummaryAnnexContentType')?.value as string;

  if (file && type) {
    this.openFile(file, type);
  }
}

getExecutiveSummaryAnnexSize(): string {
  const file = this.editForm.get('executiveSummaryAnnex')?.value as string;
  return file ? this.byteSize(file) : '';
}

openIntroductionAnnex(): void {
  const file = this.editForm.get('introductionAnnex')?.value as string;
  const type = this.editForm.get('introductionAnnexContentType')?.value as string;

  if (file && type) {
    this.openFile(file, type);
  }
}

getIntroductionAnnexSize(): string {
  const file = this.editForm.get('introductionAnnex')?.value as string;
  return file ? this.byteSize(file) : '';
}

byteSize(base64String: string | null | undefined): string {
  if (!base64String) {
    return '';
  }
  return this.dataUtils.byteSize(base64String);
}

// openFile(base64String: string | null | undefined, contentType: string | null | undefined): void {
//   if (!base64String) {
//     return;
//   }
//   this.dataUtils.openFile(base64String, contentType);
// }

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

  get additionalAttachments(): FormArray {
    return this.editForm.get('additionalAttachments') as FormArray;
  }

  addAttachmentRow(): void {
    const group = this.fb.group({
      file: new FormControl<string | null>(null),
      contentType: new FormControl<string | null>(null),
    });
    this.additionalAttachments.push(group);
  }

  removeAttachmentRow(index: number): void {
    this.additionalAttachments.removeAt(index);
  }

  // Dynamic section annex attachments
  getSectionAnnexes(section: string): FormArray {
    return this.editForm.get(`${section}Annexes`) as FormArray;
  }

  addSectionAnnex(section: string): void {
    const annexes = this.getSectionAnnexes(section);
    const group = this.fb.group({
      file: new FormControl<string | null>(null),
      contentType: new FormControl<string | null>(null),
    });
    annexes.push(group);
  }

  removeSectionAnnex(section: string, index: number): void {
    const annexes = this.getSectionAnnexes(section);
    annexes.removeAt(index);
  }

  onSectionAnnexSelected(event: Event, section: string): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const maxBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > maxBytes) {
      this.alertService.addAlert({ type: 'danger', message: 'File exceeds 5MB.' });
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      this.addSectionAnnex(section);
      const annexes = this.getSectionAnnexes(section);
      const lastAnnex = annexes.at(annexes.length - 1) as FormGroup;
      lastAnnex.patchValue({
        file: base64,
        contentType: file.type || null,
      });
      input.value = '';
    };
  }

  openSectionAnnex(section: string, index: number): void {
    const annexes = this.getSectionAnnexes(section);
    const annex = annexes.at(index) as FormGroup;
    const file = annex.get('file')?.value;
    const contentType = annex.get('contentType')?.value;
    if (file) {
      this.dataUtils.openFile(file, contentType);
    }
  }

  removeSectionAnnexFile(section: string, index: number): void {
    this.removeSectionAnnex(section, index);
  }

  setFileData(event: Event, field: string, isImage: boolean): void {
    this.dataUtils.loadFileToForm(event, this.editForm, field, isImage).subscribe({
      error: (err: FileLoadError) =>
        this.eventManager.broadcast(new EventWithContent<AlertError>('fraudMgtApp.error', { ...err, key: 'error.file.' + err.key })),
    });
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    this.dataUtils.openFile(base64String, contentType);
  }

  onFindingAttachmentSelected(event: Event, findingIndex: number): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const maxBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > maxBytes) {
      this.alertService.addAlert({ type: 'danger', message: 'File exceeds 5MB.' });
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      const findings = this.editForm.get('additionalFindings') as FormArray;
      const findingGroup = findings.at(findingIndex) as FormGroup;
      const attachments = findingGroup.get('attachments') as FormArray;
      attachments.push(this.fb.group({
        file: new FormControl<string | null>(base64),
        contentType: new FormControl<string | null>(file.type || null),
      }));
    };
  }

  getFindingAttachments(index: number): FormArray {
    const findings = this.editForm.get('additionalFindings') as FormArray;
    const findingGroup = findings.at(index) as FormGroup;
    return findingGroup.get('attachments') as FormArray;
  }

  removeFindingAttachment(findingIndex: number, attachmentIndex: number): void {
    const attachments = this.getFindingAttachments(findingIndex);
    attachments.removeAt(attachmentIndex);
  }

  openFindingAttachment(findingIndex: number, attachmentIndex: number): void {
    const attachments = this.getFindingAttachments(findingIndex);
    const row = attachments.at(attachmentIndex) as FormGroup;
    const file = row.get('file')?.value as string | null;
    const type = row.get('contentType')?.value as string | null;
    if (file) {
      this.openFile(file, type);
    }
  }

  trackFinding = (index: number, _item: AbstractControl) => index;

  previousState(): void {
    window.history.back();
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async save(event: Event): Promise<void> {
    event.preventDefault();
    this.isSaving = true;
  
    const fraudInvestigationReport = await this.fraudInvestigationReportFormService.getFraudInvestigationReport(this.editForm);
    // eslint-disable-next-line no-console
    console.log('Saving Fraud Investigation Report:', fraudInvestigationReport);
  
    if (fraudInvestigationReport.id !== null) {
      this.subscribeToSaveResponse(this.fraudInvestigationReportService.update(fraudInvestigationReport));
    } else {
      this.subscribeToSaveResponse(this.fraudInvestigationReportService.create(fraudInvestigationReport));
    }
  }
  
  confirmSubmit(event: Event): void {
    event.preventDefault();

    const modalRef = this.modalService.open(ConfirmationDialogComponent);
    modalRef.componentInstance.message = 'Are you sure you want to submit? Once submitted, no further edits will be allowed.';

    modalRef.result.then(result => {
      if (result === ITEM_CONFIRMED_EVENT) {
        this.submit(event);
      }
    });
  }

  async submit(event: Event): Promise<void> {
    event.preventDefault();
    this.isSaving = true;

    const fraudInvestigationReport = await this.fraudInvestigationReportFormService.getFraudInvestigationReport(this.editForm);

    if (fraudInvestigationReport.id !== null) {
      this.subscribeToSaveResponse(this.fraudInvestigationReportService.update(fraudInvestigationReport));
    } else {
      this.subscribeToSaveResponse(this.fraudInvestigationReportService.create(fraudInvestigationReport));
    }

    this.isSubmitted = true;
    this.editForm.disable();
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<IFraudInvestigationReport>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: () => this.onSaveSuccess(),
    });
  }

  protected onSaveSuccess(): void {
    this.previousState();
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  } 
  
  // eslint-disable-next-line @typescript-eslint/member-ordering
  createFindingForm(text = '', attachment: string | null = null, contentType: string | null = null): FormGroup {
    const attachmentsArray = this.fb.array([] as FormGroup[]);
    if (attachment) {
      attachmentsArray.push(this.fb.group({
        file: new FormControl<string | null>(attachment),
        contentType: new FormControl<string | null>(contentType ?? null),
      }));
    }
    return this.fb.group({
      text: new FormControl<string>(text, this.richTextRequired),
      attachments: attachmentsArray,
    });
  }

  private richTextRequired = (control: AbstractControl): ValidationErrors | null => {
    const value: string = control.value ?? '';
    const stripped = value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    return stripped.length > 0 ? null : { required: true };
  };
    
  protected initializeFindings(findings: AdditionalFindingFormModel[]): FormArray {
    return this.fb.array(
      findings.map(f => this.createFindingForm(f.text, f.attachment, f.attachmentContentType))
    );
  }
  
  protected updateForm(fraudInvestigationReport: IFraudInvestigationReport): void {
    this.fraudInvestigationReport = fraudInvestigationReport;
    this.fraudInvestigationReportFormService.resetForm(this.editForm, fraudInvestigationReport);

    const raw = fraudInvestigationReport.additionalFindings ?? [];
    const models: AdditionalFindingFormModel[] = raw.map((txt: any) => ({
      text: typeof txt === 'string' ? txt : (txt?.text ?? ''),
      attachment: null,
      attachmentContentType: null,
    }));
    const array = this.initializeFindings(models);
    this.editForm.setControl('additionalFindings', array);
  }
  
  // onEmployeeChange(event: Event): void {
  //   const target = event.target as HTMLSelectElement;
  //   const selectedOptions = Array.from(target.selectedOptions);
  //   const selectedEmployeeIds = selectedOptions.map(option => option.value);
  // }

  protected loadRelationshipsOptions(): void {
    this.taskService
      .query()
      .pipe(map((res: HttpResponse<ITask[]>) => res.body ?? []))
      .pipe(map((tasks: ITask[]) => this.taskService.addTaskToCollectionIfMissing<ITask>(tasks, this.fraudInvestigationReport?.task)))
      .subscribe((tasks: ITask[]) => (this.tasksSharedCollection = tasks));

    this.teamService.query().pipe(map((res: HttpResponse<ITeam[]>) => res.body ?? []));
    this.signatureService
      .query()
      .pipe(map((res: HttpResponse<ISignature[]>) => res.body ?? []))
      .subscribe((signatures: ISignature[]) => {
        this.signature = signatures;
      });
  }
}
