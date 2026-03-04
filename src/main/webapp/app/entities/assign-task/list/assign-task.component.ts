import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { ActivatedRoute, Data, ParamMap, Router } from '@angular/router';
import { combineLatest, filter, finalize, map, Observable, switchMap, tap } from 'rxjs';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { IAssignTask } from '../assign-task.model';

import { ITEMS_PER_PAGE, PAGE_HEADER, TOTAL_COUNT_RESPONSE_HEADER } from 'app/config/pagination.constants';
import { ASC, DESC, SORT, ITEM_DELETED_EVENT, DEFAULT_SORT_DATA } from 'app/config/navigation.constants';
import { EntityArrayResponseType, AssignTaskService } from '../service/assign-task.service';
import { AssignTaskDeleteDialogComponent } from '../delete/assign-task-delete-dialog.component';
import { DataUtils } from 'app/core/util/data-util.service';
import { EmployeeService } from 'app/entities/employee/service/employee.service';
import { DirectorService } from 'app/entities/director/service/director.service';
import { TeamLeadService } from 'app/entities/team-lead/service/team-lead.service';
import { ManagerialService } from 'app/entities/managerial/service/managerial.service';
import { Authority } from 'app/config/authority.constants';
import { AccountService } from 'app/core/auth/account.service';
import { IDirector } from 'app/entities/director/director.model';
import { IManagerial } from 'app/entities/managerial/managerial.model';
import { ITeamLead } from 'app/entities/team-lead/team-lead.model';
import { IEmployee } from 'app/entities/employee/employee.model';
import { IWhistleBlowerReport } from 'app/entities/whistle-blower-report/whistle-blower-report.model';
import { WhistleBlowerReportService } from 'app/entities/whistle-blower-report/service/whistle-blower-report.service';
import { ITask } from 'app/entities/task/task.model';
import { TeamService } from 'app/entities/team/service/team.service';
import { ITeam } from 'app/entities/team/team.model';

@Component({
  selector: 'jhi-assign-task',
  templateUrl: './assign-task.component.html',
})
export class AssignTaskComponent implements OnInit {
  assignTasks?: IAssignTask[];
  isLoading = false;

  predicate = 'id';
  ascending = true;

  itemsPerPage = ITEMS_PER_PAGE;
  totalItems = 0;
  page = 1;
  assignTask: IAssignTask | null = null;
  account: any;
  role?: Authority;
  roleId?: string;
  employeeTeamId?: string | undefined;
  whistleBlowerReport?: IWhistleBlowerReport[];
  assignT?: IAssignTask;

  constructor(
    protected assignTaskService: AssignTaskService,
    protected activatedRoute: ActivatedRoute,
    public router: Router,
    protected dataUtils: DataUtils,
    protected modalService: NgbModal,
    private employeeService: EmployeeService,
    private directorService: DirectorService,
    private managerService: ManagerialService,
    private teamLeadService: TeamLeadService,
    protected whistleBlowerReportService: WhistleBlowerReportService,
    private cdr: ChangeDetectorRef,
    private teamService: TeamService,
    private accountService: AccountService,
  ) { }

  trackId = (_index: number, item: IAssignTask): string => this.assignTaskService.getAssignTaskIdentifier(item);

  ngOnInit(): void {
    /*  const navigation = this.router.getCurrentNavigation();
     if (navigation?.extras?.state) {
       this.whistleBlowerReport = navigation.extras.state.whistleBlowerReport;
     }
     console.log('WhistleBlowerReport ID:', this.whistleBlowerReport?.id); */
    // Subscribe to authenticated account and resolve role/ids once available
    this.accountService.getAuthenticationState().subscribe(account => {
      this.account = account;
      if (this.account) {
        this.identifyUserRole();
      }
    });
    this.load();
  }

  /*     ngOnInit(): void {
        // Subscribe to route parameters
        this.activatedRoute.params.subscribe(params => {
          const assignTaskId = params['id'];
          const whistleBlowerReportId = params['whistleBlowerReportId'];
    
          if (assignTaskId) {
            // Here, you can fetch the assignTask based on the ID if needed
            // this.loadAssignTask(assignTaskId); // Uncomment if fetching from a service
            this.assignTask = { id: assignTaskId } as IAssignTask; // Initialize with an object if you fetch it
          }
    
          if (whistleBlowerReportId) {
            // Assuming you have a way to initialize the whistleBlowerReport
            this.whistleBlowerReport = { id: whistleBlowerReportId } as IWhistleBlowerReport; // Initialize as needed
          }
        });
    
        // Optional: If you have a state from navigation
        const navigation = this.router.getCurrentNavigation();
        if (navigation?.extras?.state) {
          this.whistleBlowerReport = navigation.extras.state.whistleBlowerReport;
        }
    
        console.log('Assign Task ID:', this.assignTask?.id); // Safe access with optional chaining
        console.log('WhistleBlowerReport ID:', this.whistleBlowerReport?.id); // Safe access with optional chaining
        this.identifyUserRole();
        this.load();
      } */


  /*  onAssignButtonClick(assignTask: IAssignTask): void {
     const whistleBlowerReportId = assignTask.whistleBlowerReport?.id;
 
     if (assignTask.id) {
         if (whistleBlowerReportId) {
             // Navigate using the correct endpoint format as per your Swagger documentation
             this.router.navigate(['/assign-tasks', assignTask.id, 'assign', whistleBlowerReportId], {
                 state: { whistleBlowerReport: { id: whistleBlowerReportId } }
             });
         } else {
             console.error("The selected assign task does not have an associated WhistleBlowerReport.");
         }
     } else {
         console.error("AssignTask ID is undefined");
     }
 } */

/*   startInvestigation(assignTask: any): void {
    this.router.navigate(['/assign-task', assignTask.id, 'startInvestigation'], {
      state: {
        task: assignTask.task
      }
    });
  }
  onInvestigateButtonClick(assignTask: IAssignTask): void {
    this.assignTaskService.setSelectedReport(assignTask);
    this.router.navigate(['/assign-task', assignTask.task?.id, 'startInvestigation'], {
      state: { assignTask }
    });
  } */

  identifyUserRole(): void {
    const authorities: string[] = Array.isArray(this.account?.authorities) ? this.account.authorities : [];

    if (authorities.includes(Authority.DIRECTOR)) {
      this.role = Authority.DIRECTOR;
      this.getDirector();
    } else if (authorities.includes(Authority.MANAGER)) {
      this.role = Authority.MANAGER;
      this.getManager();
    // } else if (authorities.includes(Authority.TEAM_LEADER)) {
    //   this.role = Authority.TEAM_LEADER;
    //   this.getTeamLead();
    } else if (authorities.includes(Authority.AUDITOR)) {
      this.role = Authority.AUDITOR;
      this.getEmployee();
    } else {
      this.role = undefined;
    }
  }
  getDirector(): void {
    this.directorService
      .query()
      .pipe(map((res: HttpResponse<IDirector[]>) => res.body ?? []))
      .subscribe((directors: IDirector[]) => {
        this.checkAuthority(directors);
        if (this.roleId) {
          this.load();
        }
      });
  }
  getManager(): void {
    this.managerService
      .query()
      .pipe(map((res: HttpResponse<IManagerial[]>) => res.body ?? []))
      .subscribe((managers: IManagerial[]) => {
        this.checkAuthority(managers);
        if (this.roleId) {
          this.load();
        }
      });
  }
  // getTeamLead(): void {
  //   this.teamLeadService
  //     .query()
  //     .pipe(map((res: HttpResponse<ITeamLead[]>) => res.body ?? []))
  //     .subscribe((teamLeads: ITeamLead[]) => {
  //       this.checkAuthority(teamLeads);
  //     })
  // }
//   getTeamLead(): void {
//   this.teamLeadService
//     .query({ size: 10000, eagerload: true })
//     .pipe(map((res: HttpResponse<ITeamLead[]>) => res.body ?? []))
//     .subscribe((teamLeads: ITeamLead[]) => {
//       this.checkAuthority(teamLeads);
//       if (this.roleId) {
//         this.teamLeadService.find(this.roleId).subscribe(teamLead => {
//           if (teamLead.team?.id) {
//             this.employeeTeamId = teamLead.team.id;
//             this.load(); // Load tasks after setting team ID
//           }
//         });
//       }
//     });
// }
  // getEmployee(): void {
  //   this.employeeService
  //     .query({ size: 10000 })
  //     .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
  //     .subscribe((employees: IEmployee[]) => {
  //       const me = employees.find(
  //         e => e.user?.id === this.account?.id || e.user?.login === this.account?.login
  //       );
  //       this.roleId = me?.id;
  //       this.employeeTeamId = me?.team?.id;

  //       // If team is not on the employee record, resolve via teams that include this employee
  //       if (!this.employeeTeamId && me?.id) {
  //         this.resolveEmployeeTeamId(me.id);
  //       }

  //       if (this.roleId) {
  //         this.load();
  //       }
  //     });
  // }
getEmployee(): void {
  this.employeeService
    .query({ size: 10000 })
    .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
    .subscribe((employees: IEmployee[]) => {
      const me = employees.find(
        e => e.user?.id === this.account?.id || e.user?.login === this.account?.login
      );
      this.roleId = me?.id;
      
      // Safely access team ID with null checks
      this.employeeTeamId = me?.team?.id;

      // If team is not on the employee record, resolve via teams that include this employee
      if (!this.employeeTeamId && me?.id) {
        this.resolveEmployeeTeamId(me.id);
      }

      if (this.roleId) {
        this.load();
      }
    });
}
  checkAuthority(values: any[]): void {
    this.roleId = values.find(t => t.user?.id === this.account?.id || t.user?.login === this.account?.login)?.id;
  }

  private resolveEmployeeTeamId(employeeId: string): void {
    const accountId = this.account?.id;
    const login = this.account?.login;
    this.teamService
      .query({ size: 10000, eagerload: true })
      .pipe(map((res: HttpResponse<ITeam[]>) => res.body ?? []))
      .subscribe((teams: ITeam[]) => {
        const myTeam = teams.find(t =>
          Array.isArray(t.employee) && t.employee.some(e =>
            e && (e.id === employeeId || e.user?.id === accountId || e.user?.login === login)
          )
        );
        const resolvedTeamId = myTeam?.id;
        if (resolvedTeamId && resolvedTeamId !== this.employeeTeamId) {
          this.employeeTeamId = resolvedTeamId;
          // Now that we have the team, reload to apply auditor team filter
          this.load();
        }
      });
  }
  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    return this.dataUtils.openFile(base64String, contentType);
  }

  delete(assignTask: IAssignTask): void {
    const modalRef = this.modalService.open(AssignTaskDeleteDialogComponent, { size: 'lg', backdrop: 'static' });
    modalRef.componentInstance.assignTask = assignTask;
    // unsubscribe not needed because closed completes on modal close
    modalRef.closed
      .pipe(
        filter(reason => reason === ITEM_DELETED_EVENT),
        switchMap(() => this.loadFromBackendWithRouteInformations())
      )
      .subscribe({
        next: (res: EntityArrayResponseType) => {
          this.onResponseSuccess(res);
        },
      });
  }

  load(): void {
    this.loadFromBackendWithRouteInformations().subscribe({
      next: (res: EntityArrayResponseType) => {
        this.onResponseSuccess(res);
      },
    });
  }

  navigateToWithComponentValues(): void {
    this.handleNavigation(this.page, this.predicate, this.ascending);
  }

  navigateToPage(page = this.page): void {
    this.handleNavigation(page, this.predicate, this.ascending);
  }

  protected onAssignTask(assignTask: IAssignTask[]): IAssignTask[] {
     if (!assignTask) return []; 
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
      case Authority.AUDITOR:
        // Show tasks assigned to the auditor's team or directly to the auditor (employee)
        assignTask = assignTask.filter(t => {
          const byTeam = !!(t.team?.id && this.employeeTeamId && t.team.id === this.employeeTeamId);
          const byEmployee = !!(t.employee?.id && this.roleId && t.employee.id === this.roleId);
          return byTeam || byEmployee;
        });
        break;
    }
    return assignTask;
  }

  protected loadFromBackendWithRouteInformations(): Observable<EntityArrayResponseType> {
    return combineLatest([this.activatedRoute.queryParamMap, this.activatedRoute.data]).pipe(
      tap(([params, data]) => this.fillComponentAttributeFromRoute(params, data)),
      switchMap(() => this.queryBackend(this.page, this.predicate, this.ascending))
    );
  }

  protected fillComponentAttributeFromRoute(params: ParamMap, data: Data): void {
    const page = params.get(PAGE_HEADER);
    this.page = +(page ?? 1);
    const sort = (params.get(SORT) ?? data[DEFAULT_SORT_DATA]).split(',');
    this.predicate = sort[0];
    this.ascending = sort[1] === ASC;
  }

  protected onResponseSuccess(response: EntityArrayResponseType): void {
    this.fillComponentAttributesFromResponseHeader(response.headers);
    const dataFromBody = this.fillComponentAttributesFromResponseBody(response.body);
    // Filter according to role and bind to table source
    this.assignTasks = this.onAssignTask(dataFromBody);

    // Mark tasks as seen for the current user to update navbar notification count
    try {
      if (this.account?.id) {
        const lastSeenKey = `assignTask_lastSeen_${this.account.id}`;
        localStorage.setItem(lastSeenKey, new Date().toISOString());
      }
    } catch (_e) {
      // ignore storage errors
    }

    this.isLoading = false;
    this.cdr.detectChanges();
  }

  protected fillComponentAttributesFromResponseBody(data: IAssignTask[] | null): IAssignTask[] {
    return data ?? [];
  }

  protected fillComponentAttributesFromResponseHeader(headers: HttpHeaders): void {
    this.totalItems = Number(headers.get(TOTAL_COUNT_RESPONSE_HEADER));
  }

protected queryBackend(page?: number, predicate?: string, ascending?: boolean): Observable<EntityArrayResponseType> {
  this.isLoading = true;
  const pageToLoad: number = page ?? 1;
  const queryObject: any = {
    page: pageToLoad - 1,
    size: this.itemsPerPage,
    eagerload: true,
    sort: this.getSortQueryParam(predicate, ascending),
  };

  // Add filters based on user role
  if (this.role === Authority.AUDITOR) {
    // For auditors, prefer filtering by team at backend level so tasks assigned only to the team are visible.
    // We avoid combining both teamId and employeeId filters here, because backend treats them with logical AND.
    // Additional per-employee vs per-team filtering is already handled in onAssignTask().
    if (this.employeeTeamId) {
      queryObject['teamId.equals'] = this.employeeTeamId;
    } else if (this.roleId) {
      queryObject['employeeId.equals'] = this.roleId;
    }
  } else if (this.role === Authority.DIRECTOR && this.roleId) {
    queryObject['directorId.equals'] = this.roleId;
  } else if (this.role === Authority.MANAGER && this.roleId) {
    queryObject['managerId.equals'] = this.roleId;
  } else if (this.role === Authority.TEAM_LEADER && this.roleId) {
    queryObject['teamLeadId.equals'] = this.roleId;
  }

  return this.assignTaskService
    .query(queryObject)
    .pipe(finalize(() => (this.isLoading = false)));
}

  protected handleNavigation(page = this.page, predicate?: string, ascending?: boolean): void {
    const queryParamsObj = {
      page,
      size: this.itemsPerPage,
      sort: this.getSortQueryParam(predicate, ascending),
    };

    this.router.navigate(['./'], {
      relativeTo: this.activatedRoute,
      queryParams: queryParamsObj,
    });
  }

  protected getSortQueryParam(predicate = this.predicate, ascending = this.ascending): string[] {
    const ascendingQueryParam = ascending ? ASC : DESC;
    if (predicate === '') {
      return [];
    } else {
      return [predicate + ',' + ascendingQueryParam];
    }
  }
}
