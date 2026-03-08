import { Component, Input, OnInit } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map } from 'rxjs/operators';
import { ChangeDetectorRef } from '@angular/core';

import { AssignTaskFormService, AssignTaskFormGroup } from './assign-task-form.service';
import { IAssignTask } from '../assign-task.model';
import { AssignTaskService } from '../service/assign-task.service';
import { AlertError } from 'app/shared/alert/alert-error.model';
import { EventManager, EventWithContent } from 'app/core/util/event-manager.service';
import { DataUtils, FileLoadError } from 'app/core/util/data-util.service';
import { IDirector } from 'app/entities/director/director.model';
import { DirectorService } from 'app/entities/director/service/director.service';
import { IManagerial } from 'app/entities/managerial/managerial.model';
import { ManagerialService } from 'app/entities/managerial/service/managerial.service';
import { ITeamLead } from 'app/entities/team-lead/team-lead.model';
import { TeamLeadService } from 'app/entities/team-lead/service/team-lead.service';
import { IEmployee } from 'app/entities/employee/employee.model';
import { EmployeeService } from 'app/entities/employee/service/employee.service';
import { ITask } from 'app/entities/task/task.model';
import { TaskService } from 'app/entities/task/service/task.service';
import { ITeam } from 'app/entities/team/team.model';
import { TeamService } from 'app/entities/team/service/team.service';
import { IWhistleBlowerReport } from 'app/entities/whistle-blower-report/whistle-blower-report.model';
import { WhistleBlowerReportService } from 'app/entities/whistle-blower-report/service/whistle-blower-report.service';
import { Authority } from 'app/config/authority.constants';
import { User } from 'app/admin/user-management/user-management.model';
import { Account } from 'app/core/auth/account.model';
import { AccountService } from 'app/core/auth/account.service';
import { Router } from '@angular/router'; // Import Router

@Component({
  selector: 'jhi-assign-task-update',
  templateUrl: './assign-task-update.component.html',
  styleUrls: ['../assign-task.component.scss'],
})
export class AssignTaskUpdateComponent implements OnInit {
  isSaving = false;
  assignTask: IAssignTask | null = null;
  directorsSharedCollection: IDirector[] = [];
  managerialsSharedCollection: IManagerial[] = [];
  teamLeadsSharedCollection: ITeamLead[] = [];
  employeesSharedCollection: IEmployee[] = [];
  tasksSharedCollection: ITask[] = [];
  teamsSharedCollection: ITeam[] = [];

  editForm: AssignTaskFormGroup = this.assignTaskFormService.createAssignTaskFormGroup();
  whistleBlowerReportId: string | null = null; // Change this line

  fullName?: string;
  genderType?: string;
  attachmentContentType?: string;
  attachment?: string;
  emailAddress?: string;
  message?: string;
  whistleBlowerProperty: any;
  isChecked = false;
  role?: Authority;
  roleId?: string;

  teams: ITeam[] = [];
  selectedTeamId = 0;

  @Input() reports?: IWhistleBlowerReport[];
  selectedReport?: IWhistleBlowerReport | null;
  account1: Account | null = null;
  getTitle: any;
  getId: any;


  private readonly CANNOT_EDIT_END_DATE_ROLES = [
    'ROLE_MANAGER',
    'ROLE_AUDITOR',
    'ROLE_DIRECTOR',
  ];

account: Account | null = null;
user: any = null;

  constructor(
    protected dataUtils: DataUtils,
    protected eventManager: EventManager,
    protected assignTaskService: AssignTaskService,
    protected assignTaskFormService: AssignTaskFormService,
    protected directorService: DirectorService,
    protected managerialService: ManagerialService,
    protected teamLeadService: TeamLeadService,
    protected employeeService: EmployeeService,
    protected taskService: TaskService,
    protected teamService: TeamService,
    protected activatedRoute: ActivatedRoute,
    private whistleBlowerReportService: WhistleBlowerReportService,
    private accountService: AccountService,
    private cdRef: ChangeDetectorRef,
    private http: HttpClient,
    private router: Router
  ) {}

  compareDirector = (o1: IDirector | null, o2: IDirector | null): boolean => this.directorService.compareDirector(o1, o2);

  compareManagerial = (o1: IManagerial | null, o2: IManagerial | null): boolean => this.managerialService.compareManagerial(o1, o2);

  compareTeamLead = (o1: ITeamLead | null, o2: ITeamLead | null): boolean => this.teamLeadService.compareTeamLead(o1, o2);

  compareEmployee = (o1: IEmployee | null, o2: IEmployee | null): boolean => this.employeeService.compareEmployee(o1, o2);

  compareTask = (o1: ITask | null, o2: ITask | null): boolean => this.taskService.compareTask(o1, o2);

  compareTeam = (o1: ITeam | null, o2: ITeam | null): boolean => this.teamService.compareTeam(o1, o2);

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ assignTask }) => {
      this.assignTask = assignTask;

      if (assignTask) {
        this.updateForm(assignTask);
        this.loadMoreInfo(assignTask);

        // Set whistleBlowerReportId if available
        this.whistleBlowerReportId = assignTask.whistleBlowerReport?.id || null;
        if (this.whistleBlowerReportId) {
          this.loadWhistleBlowerReport(this.whistleBlowerReportId);
        } else {
          console.warn('No whistleblower report linked to this assigned task.');
          this.handleMissingWhistleBlowerReport();
        }
      }

      this.loadRelationshipsOptions(() => {});
    });

    this.activatedRoute.paramMap.subscribe(params => {
      const routeId = params.get('id');
      const routePath = this.activatedRoute.snapshot.routeConfig?.path;

      if (!routeId) {
        return;
      }

      // Case 1: coming from whistle-blower-report/:id/assign
      // In this route, :id represents the whistleBlowerReportId
      if (routePath === ':id/assign' && this.router.url.includes('/whistle-blower-report/')) {
        this.whistleBlowerReportId = routeId;
        this.loadWhistleBlowerReport(routeId);
        return;
      }

      // Case 2: /assign-task/:id/edit or /assign-task/:id/assign
      // Here, :id is the AssignTask ID; normally resolved via route data, but we
      // fall back to an explicit load if needed (e.g. direct navigation).
      if (!this.assignTask && (routePath === ':id/edit' || routePath === ':id/assign')) {
        this.loadAssignTask(routeId);
      }
    });

    this.activatedRoute.queryParams.subscribe(params => {
      const taskId = params['taskId'];
      const whistleBlowerReportId = params['whistleBlowerReportId'] ?? params['whistleblowerReportId'] ?? params['reportId'];

      if (taskId) {
        this.taskService.find(taskId).subscribe(response => {
          const task = response.body;
          if (task) {
            this.editForm.patchValue({ task });
          }
        });
      }

      if (whistleBlowerReportId) {
        // If the selected report was already set by navigation use it; otherwise load from backend
        if (this.selectedReport && this.selectedReport.id === whistleBlowerReportId) {
          this.editForm.patchValue({ whistleBlowerReport: this.selectedReport });
        } else {
          this.loadWhistleBlowerReport(whistleBlowerReportId);
        }
      }
    });
    // Retrieve the selected whistleblower report if available
    this.retrieveSelectedReport();

    // Listen for task selection changes to auto-fill taskEndDate
    this.editForm.get('task')?.valueChanges.subscribe(selectedTask => {
      if (selectedTask && selectedTask.dueDate) {
        // Convert dayjs date to datetime-local format
        const dueDateString = selectedTask.dueDate?.format('YYYY-MM-DDTHH:mm');
        this.editForm.patchValue({ taskEndDate: dueDateString }, { emitEvent: false });
      }
    });

    // Also check if task is already set in the form (edit mode)
    const currentTask = this.editForm.get('task')?.value;
    if (currentTask && currentTask.dueDate) {
      const dueDateString = currentTask.dueDate?.format('YYYY-MM-DDTHH:mm');
      this.editForm.patchValue({ taskEndDate: dueDateString }, { emitEvent: false });
    }
this.accountService.getAuthenticationState().subscribe(acc => {
    this.account = acc;
  });
const endDateControl = this.editForm.get('taskEndDate');
  if (endDateControl) {
    this.canEditEndDate() ? endDateControl.enable() : endDateControl.disable();
  }
this.accountService.identity().subscribe((u: any) => {
  this.user = u;
  this.cdRef.detectChanges();
});

  }

  private handleMissingWhistleBlowerReport(): void {
    console.warn('No whistleblower report is associated with this task.');
    // Optionally show a UI message
    this.editForm.patchValue({
      whistleBlowerReport: null, // Clear any existing whistleBlowerReport reference
    });
  }
  private loadAssignTask(taskId: string): void {
    this.assignTaskService.find(taskId).subscribe({
      next: assignTaskResponse => {
        const assignTask = assignTaskResponse.body;
        if (assignTask) {
          console.info('AssignTask loaded:', assignTask);
          this.assignTask = assignTask;
          this.updateForm(assignTask);

          // Handle whistleblower report if available
          this.whistleBlowerReportId = assignTask.whistleBlowerReport?.id || null;
          if (this.whistleBlowerReportId) {
            this.loadWhistleBlowerReport(this.whistleBlowerReportId);
          }
        } else {
          console.error(`AssignTask with ID ${taskId} not found.`);
        }
      },
      error: err => {
        console.error(`Failed to load AssignTask with ID: ${taskId}`, err);
        // Fallback: treat the route param as a WhistleBlowerReport ID
        this.loadWhistleBlowerReport(taskId);
      },
    });
  }
canEditEndDate(): boolean {
    if (!this.account?.authorities) return true; // default = can edit
    return !this.account.authorities.some(role =>
      this.CANNOT_EDIT_END_DATE_ROLES.includes(role)
    );
  }
  loadWhistleBlowerReport(id: string): void {
    if (!id) {
      console.error('Invalid whistleBlowerReportId provided:', id);
      return;
    }

    this.whistleBlowerReportService.find(id).subscribe({
      next: response => {
        this.selectedReport = response.body;
        if (this.selectedReport) {
          console.info('Whistleblower report loaded:', this.selectedReport);
          this.editForm.patchValue({ whistleBlowerReport: this.selectedReport });
        } else {
          console.warn(`No whistleblower report found for ID: ${id}`);
          this.handleMissingWhistleBlowerReport();
        }
      },
      error: err => {
        console.error(`Failed to load whistleblower report with ID: ${id}`, err);
        this.handleMissingWhistleBlowerReport();
      },
    });
  }

  loadMoreInfo(assignTask: any): void {
    if (assignTask.director?.id) {
      this.getManager(assignTask.director?.id);
    }
    if (assignTask.manager?.id) {
      this.getTeamLead(assignTask.manager?.id);
    }
  }

  assignTaskToTeam(): void {
    const foundTeam = this.teams.find(team => team.id.toString() === this.selectedTeamId.toString());

    if (foundTeam) {
      const employees = foundTeam.employee;

      employees?.forEach(employee => {
        this.sendNotification(Number(employee), 'New task assigned');
      });
    }
  }

  sendNotification(employeeId: number, message: string): void {
    const notification = { employeeId, message };
    this.http.post('/api/notifications', notification).subscribe;
  }
  save(): void {
    this.isSaving = true;
    const assignTask = this.assignTaskFormService.getAssignTask(this.editForm);


    // Explicitly assign whistleBlowerReport to assignTask
    assignTask.whistleBlowerReport = this.selectedReport;

    if (assignTask.id !== null) {
      this.subscribeToSaveResponse(this.assignTaskService.update(assignTask));
    } else {
      this.subscribeToSaveResponse(this.assignTaskService.create(assignTask));
    }
  }

  // identifyUserRole(): void {
  //   this.account = JSON.parse(localStorage.getItem('user') ?? '{}');
  //   if (this.account.authorities.includes(Authority.DIRECTOR)) {
  //     this.role = Authority.DIRECTOR;
  //     this.getDirector();
  //   } else if (this.account.authorities.includes(Authority.MANAGER)) {
  //     this.role = Authority.MANAGER;
  //     this.getManager();
  //   } else if (this.account.authorities.includes(Authority.TEAM_LEADER)) {
  //     this.role = Authority.TEAM_LEADER;
  //     this.getTeamLead();
  //   } else if (this.account.authorities.includes(Authority.AUDITOR)) {
  //     this.role = Authority.AUDITOR;
  //     this.getEmployee();
  //   }
  // }

  // checkAuthority(values: any[]): void {
  //   this.roleId = values.find(t => t.user?.id === this.account.id)?.id;
  // }

  checkAuthority(values: any[]): void {
  // Safely compare by login (the unique identifier in Account)
  this.roleId = values
    .find(t => t.user?.login === this.account?.login)
    ?.id ?? undefined;
}

  loadPreviousTask(): void {
    const assignedTask = localStorage.getItem('assignedTask');
    if (assignedTask) {
      this.assignTask = JSON.parse(assignedTask);
    }
  }

  // handleWhistleBlowerProperty(): void {
  //   if (this.whistleBlowerProperty) {
  //   }
  // }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    this.dataUtils.openFile(base64String, contentType);
  }

  setFileData(event: Event, field: string, isImage: boolean): void {
    try {
      // Clear any previous file data first
      this.editForm.patchValue({
        [field]: null,
        [field + 'ContentType']: null,
      });

      this.dataUtils.loadFileToForm(event, this.editForm, field, isImage).subscribe({
        next: () => {
          console.log('File loaded successfully for field:', field);
          this.cdRef.detectChanges();
        },
        error: (err: FileLoadError) => {
          console.error('File load error for field', field, ':', err);
          // Clear the file input
          const fileInput = event.target as HTMLInputElement;
          if (fileInput) {
            fileInput.value = '';
          }
          this.eventManager.broadcast(new EventWithContent<AlertError>('fraudMgtApp.error', { ...err, key: 'error.file.' + err.key }));
        },
      });
    } catch (error) {
      console.error('Unexpected error in setFileData for field', field, ':', error);
      // Clear the file input
      const fileInput = event.target as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
      this.eventManager.broadcast(new EventWithContent<AlertError>('fraudMgtApp.error', {
        message: 'Unexpected error occurred while processing the file',
        key: 'could.not.extract'
      }));
    }
  }

  previousState(): void {
    window.history.back();
  }
  onTeamSaved(team: ITeam): void {
    if (team) {
      this.teamsSharedCollection.push(team);
      this.editForm.get('team')?.setValue(team); // Optionally set the saved team as the selected value
    }
  }
  protected onAssignTask(assignTask: IAssignTask[]): IAssignTask[] {
    switch (this.role) {
      case Authority.DIRECTOR:
        assignTask = assignTask.filter(t => t.director?.id === this.roleId);
        break;
      case Authority.MANAGER:
        assignTask = assignTask.filter(t => t.manager?.id === this.roleId);
        break;
      case Authority.TEAM_LEADER:
        assignTask = assignTask.filter(t => t.teamLead?.id === this.roleId);
        break;
    }
    return assignTask;
  }

  protected getManager(directorId: string | undefined): void {
    this.managerialService
      .query()
      .pipe(map((res: HttpResponse<IManagerial[]>) => res.body ?? []))
      .pipe(
        map((managers: IManagerial[]) =>
          this.managerialService.addManagerialToCollectionIfMissing<IManagerial>(managers, this.assignTask?.manager)
        )
      )
      .subscribe((managers: IManagerial[]) => (this.managerialsSharedCollection = managers.filter(t => t.directors?.id === directorId)));
  }
  protected getTeamLead(teamLeadId: string | undefined): void {
    this.teamLeadService
      .query()
      .pipe(map((res: HttpResponse<ITeamLead[]>) => res.body ?? []))
      .pipe(
        map((teamLeads: ITeamLead[]) =>
          this.teamLeadService.addTeamLeadToCollectionIfMissing<ITeamLead>(teamLeads, this.assignTask?.teamLead)
        )
      )
      .subscribe((teamLeads: ITeamLead[]) => (this.teamLeadsSharedCollection = teamLeads.filter(t => t.managers?.id === teamLeadId)));
  }

  protected getEmployee(): void {
    this.employeeService
      .query()
      .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
      .subscribe((employees: IEmployee[]) => {
        this.checkAuthority(employees);
      });
  }

  protected subscribeToSaveResponse(result: Observable<HttpResponse<IAssignTask>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: () => this.onSaveSuccess(),
      error: () => this.onSaveError(),
    });
  }

  protected onSaveSuccess(): void {
    this.router.navigate(['/assign-task'], { queryParams: { refresh: Date.now() } });
  }

  protected onSaveError(): void {
    // Api for inheritance.
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(assignTask: IAssignTask): void {
    this.assignTask = assignTask;
    this.assignTaskFormService.resetForm(this.editForm, assignTask);

    this.directorsSharedCollection = this.directorService.addDirectorToCollectionIfMissing<IDirector>(
      this.directorsSharedCollection,
      assignTask.director
    );
    this.managerialsSharedCollection = this.managerialService.addManagerialToCollectionIfMissing<IManagerial>(
      this.managerialsSharedCollection,
      assignTask.manager
    );
    this.teamLeadsSharedCollection = this.teamLeadService.addTeamLeadToCollectionIfMissing<ITeamLead>(
      this.teamLeadsSharedCollection,
      assignTask.teamLead
    );
    this.employeesSharedCollection = this.employeeService.addEmployeeToCollectionIfMissing<IEmployee>(
      this.employeesSharedCollection,
      assignTask.employee
    );
    this.tasksSharedCollection = this.taskService.addTaskToCollectionIfMissing<ITask>(this.tasksSharedCollection, assignTask.task);
    this.teamsSharedCollection = this.teamService.addTeamToCollectionIfMissing<ITeam>(this.teamsSharedCollection, assignTask.team);
  }

  protected loadRelationshipsOptions(callback: () => void): void {
    this.directorService
      .query()
      .pipe(map((res: HttpResponse<IDirector[]>) => res.body ?? []))
      .pipe(
        map((directors: IDirector[]) =>
          this.directorService.addDirectorToCollectionIfMissing<IDirector>(directors, this.assignTask?.director)
        )
      )
      .subscribe((directors: IDirector[]) => (this.directorsSharedCollection = directors));

    this.employeeService
      .query()
      .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
      .pipe(
        map((employees: IEmployee[]) =>
          this.employeeService.addEmployeeToCollectionIfMissing<IEmployee>(employees, this.assignTask?.employee)
        )
      )
      .subscribe((employees: IEmployee[]) => (this.employeesSharedCollection = employees));

    this.taskService
      .query()
      .pipe(map((res: HttpResponse<ITask[]>) => res.body ?? []))
      .pipe(map((tasks: ITask[]) => this.taskService.addTaskToCollectionIfMissing<ITask>(tasks, this.assignTask?.task)))
      .subscribe((tasks: ITask[]) => (this.tasksSharedCollection = tasks));

    this.teamService
      .query()
      .pipe(map((res: HttpResponse<ITeam[]>) => res.body ?? []))
      .pipe(map((teams: ITeam[]) => this.teamService.addTeamToCollectionIfMissing<ITeam>(teams, this.assignTask?.team)))
      .subscribe((teams: ITeam[]) => (this.teamsSharedCollection = teams));

    this.cdRef.detectChanges();

    callback();
  }

  private retrieveSelectedReport(): void {
    this.whistleBlowerReportService.selectedReport$.subscribe(report => {
      if (report) {
        console.info('Selected whistleblower report retrieved from service:', report);
        this.selectedReport = report;
        this.editForm.patchValue({ whistleBlowerReport: report });
      } 
    });
  }
}
