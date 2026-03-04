import { Component, OnInit } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Data, ParamMap, Router } from '@angular/router';
import { combineLatest, filter, Observable, switchMap, tap } from 'rxjs';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { ITask } from '../task.model';

import { ITEMS_PER_PAGE, PAGE_HEADER, TOTAL_COUNT_RESPONSE_HEADER } from 'app/config/pagination.constants';
import { ASC, DESC, SORT, ITEM_DELETED_EVENT, DEFAULT_SORT_DATA } from 'app/config/navigation.constants';
import { EntityArrayResponseType, TaskService } from '../service/task.service';
import { TaskDeleteDialogComponent } from '../delete/task-delete-dialog.component';
import { DataUtils } from 'app/core/util/data-util.service';
import { AlertService } from 'app/core/util/alert.service';
import { AccountService } from 'app/core/auth/account.service';
import { Authority } from 'app/config/authority.constants';
import { ReportStatus } from 'app/entities/enumerations/report-status';

@Component({
  selector: 'jhi-task',
  templateUrl: './task.component.html',
})
export class TaskComponent implements OnInit {
  tasks?: ITask[];
  isLoading = false;

  predicate = 'id';
  ascending = true;

  itemsPerPage = ITEMS_PER_PAGE;
  totalItems = 0;
  page = 1;

  private currentLogin: string | null = null;

  constructor(
    protected taskService: TaskService,
    protected activatedRoute: ActivatedRoute,
    public router: Router,
    protected dataUtils: DataUtils,
    protected modalService: NgbModal,
    protected accountService: AccountService,
    protected alertService: AlertService
  ) {}

  trackId = (_index: number, item: ITask): string => this.taskService.getTaskIdentifier(item);

  ngOnInit(): void {
    this.accountService.getAuthenticationState().subscribe(account => {
      this.currentLogin = account?.login ?? null;
    });
    this.load();
  }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    return this.dataUtils.openFile(base64String, contentType);
  }

  delete(task: ITask): void {
    const modalRef = this.modalService.open(TaskDeleteDialogComponent, { size: 'lg', backdrop: 'static' });
    modalRef.componentInstance.task = task;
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

  // ----- Role and status helpers for template binding -----

  private hasAnyAuthority(authorities: Authority[]): boolean {
    return this.accountService.hasAnyAuthority(authorities);
  }

  isCompleted(task: ITask): boolean {
    return task.status === ReportStatus.CLOSED;
  }

  canEdit(task: ITask): boolean {
    // Allow editing while task is not completed, for core supervisory roles
    if (this.isCompleted(task)) {
      return false;
    }
    return this.hasAnyAuthority([
      Authority.ADMIN,
      Authority.PRESIDENT,
      Authority.VICE_PRESIDENT,
      Authority.DIRECTOR,
      Authority.MANAGER,
      Authority.TEAM_LEADER,
    ]);
  }

  canAssign(task: ITask): boolean {
    // Assignment allowed while task is INITIATED or IN_PROGRESS (ON_PROGRESS) for senior roles
    if (task.status && task.status !== ReportStatus.INITIATED && task.status !== ReportStatus.ON_PROGRESS) {
      return false;
    }
    return this.hasAnyAuthority([
      Authority.PRESIDENT,
      Authority.VICE_PRESIDENT,
      Authority.DIRECTOR,
      Authority.MANAGER,
    ]);
  }

  canDelete(task: ITask): boolean {
    // Deletion is conservative: only when still INITIATED and by ADMIN/PRESIDENT
    if (task.status && task.status !== ReportStatus.INITIATED) {
      return false;
    }
    return this.hasAnyAuthority([Authority.ADMIN, Authority.PRESIDENT]);
  }
 
  /**
   * Whether the current user is allowed to change the lifecycle status of this task.
   * We only allow transitions while the task is not in a terminal state (CLOSED / REJECTED)
   * and only for the appropriate role at each step in the chain.
   */
  canChangeStatus(task: ITask): boolean {
    if (!task.id || !task.status) {
      return false;
    }

    // Never allow changes from terminal states
    if (task.status === ReportStatus.CLOSED || task.status === ReportStatus.REJECTED) {
      return false;
    }

    // Enforce ownership: only the current lifecycle owner (or ADMIN) may change status
    if (task.currentOwnerId && task.currentOwnerId !== this.currentLogin) {
      const isAdmin = this.hasAnyAuthority([Authority.ADMIN]);
      if (!isAdmin) {
        return false;
      }
    }

    // Gate by status and role, following the intended hierarchy.
    switch (task.status) {
      case ReportStatus.INITIATED:
        // Initial movement out of INITIATED is done by VP / President (or admin)
        return this.hasAnyAuthority([Authority.ADMIN, Authority.PRESIDENT, Authority.VICE_PRESIDENT]);

      case ReportStatus.STARTED:
        // Director is responsible once the case is started
        return this.hasAnyAuthority([Authority.ADMIN, Authority.DIRECTOR]);

      case ReportStatus.ON_PROGRESS:
        // Manager (or above) controls movement while work is in progress
        return this.hasAnyAuthority([Authority.ADMIN, Authority.MANAGER, Authority.DIRECTOR, Authority.VICE_PRESIDENT, Authority.PRESIDENT]);

      case ReportStatus.IMPLEMENTED:
        // Final closure/decision is at VP / President level (or admin)
        return this.hasAnyAuthority([Authority.ADMIN, Authority.VICE_PRESIDENT, Authority.PRESIDENT]);

      default:
        // For any other intermediate status (if added later), fall back to senior roles only
        return this.hasAnyAuthority([
          Authority.ADMIN,
          Authority.PRESIDENT,
          Authority.VICE_PRESIDENT,
          Authority.DIRECTOR,
          Authority.MANAGER,
        ]);
    }
  }

  /**
   * Compute the next allowed lifecycle statuses for a given task, respecting
   * the forward-only rule implemented on the backend.
   */
  getNextStatuses(task: ITask): ReportStatus[] {
    switch (task.status) {
      case ReportStatus.INITIATED:
        return [ReportStatus.STARTED, ReportStatus.REJECTED];
      case ReportStatus.STARTED:
        return [ReportStatus.ON_PROGRESS, ReportStatus.REJECTED];
      case ReportStatus.ON_PROGRESS:
        // Frontend enum does not currently model SUBMITTED/APPROVED; we allow
        // moving directly to IMPLEMENTED or REJECTED from ON_PROGRESS.
        return [ReportStatus.IMPLEMENTED, ReportStatus.REJECTED];
      case ReportStatus.IMPLEMENTED:
        return [ReportStatus.CLOSED];
      default:
        return [];
    }
  }

  /**
   * Trigger a status change via the dedicated backend endpoint, then reload the list.
   */
  changeStatus(task: ITask, newStatus: ReportStatus): void {
    if (!task.id) {
      return;
    }
    console.log('Requesting status change', task.id, newStatus);
    this.isLoading = true;
    // Optimistic update: reflect change immediately in the row
    const previousStatus = task.status;
    task.status = newStatus;

    this.taskService.updateStatus(task.id, newStatus).subscribe({
      next: () => {
        this.isLoading = false;
        this.alertService.addAlert({ type: 'success', message: 'Task status updated' });
        this.load();
      },
      error: err => {
        // Revert optimistic update on failure
        task.status = previousStatus;
        this.isLoading = false;
        console.error('Failed to change status', err);
        const message = err?.error?.message ?? 'Failed to update task status';
        this.alertService.addAlert({ type: 'danger', message });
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
    this.tasks = dataFromBody;
  }

  protected fillComponentAttributesFromResponseBody(data: ITask[] | null): ITask[] {
    return data ?? [];
  }

  protected fillComponentAttributesFromResponseHeader(headers: HttpHeaders): void {
    this.totalItems = Number(headers.get(TOTAL_COUNT_RESPONSE_HEADER));
  }

  protected queryBackend(page?: number, predicate?: string, ascending?: boolean): Observable<EntityArrayResponseType> {
    this.isLoading = true;
    const pageToLoad: number = page ?? 1;
    const queryObject = {
      page: pageToLoad - 1,
      size: this.itemsPerPage,
      sort: this.getSortQueryParam(predicate, ascending),
    };
    return this.taskService.query(queryObject).pipe(tap(() => (this.isLoading = false)));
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
