import { Component, OnInit, ViewChild, TemplateRef } from '@angular/core';
import { WhistleBlowerReportService } from '../service/whistle-blower-report.service';
import { HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Data, ParamMap, Router } from '@angular/router';
import { combineLatest, filter, Observable, Subscription, switchMap, tap } from 'rxjs';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';

import { IWhistleBlowerReport } from '../whistle-blower-report.model';

import { ITEMS_PER_PAGE, PAGE_HEADER, TOTAL_COUNT_RESPONSE_HEADER } from 'app/config/pagination.constants';
import { ASC, DESC, SORT, DEFAULT_SORT_DATA, ITEM_REJECTED_EVENT } from 'app/config/navigation.constants';
import { EntityArrayResponseType } from '../service/whistle-blower-report.service';
import { DataUtils } from 'app/core/util/data-util.service';
import { HttpResponse } from '@angular/common/http';
import { WhistleBlowerReportRejectDialogComponent } from '../reject/whistle-blower-report-reject-dialog.component';
import { ReportStatus } from 'app/entities/enumerations/report-status';
import { ChangeDetectorRef } from '@angular/core';
import { IAssignTask } from 'app/entities/assign-task/assign-task.model';
import { AssignTaskService } from 'app/entities/assign-task/service/assign-task.service';
import { ITask } from 'app/entities/task/task.model';

@Component({
  selector: 'app-rejected-report',
  templateUrl: './rejected-report.component.html',
  // styleUrls: ['./rejected-report.component.css']
})
export class RejectedReportComponent implements OnInit {
  whistleBlowerReports?: IWhistleBlowerReport[];
  isLoading = false;
  predicate = 'id';
  ascending = true;

  itemsPerPage = ITEMS_PER_PAGE;
  totalItems = 0;
  page = 1;

  // UI State
  selectedReport?: IWhistleBlowerReport;
  @ViewChild('quickView', { static: true }) quickViewTpl?: TemplateRef<any>;
  showFilters = false;

  // Filters
  nameFilter = '';
  genderFilter = '';
  emailFilter = '';
  phoneFilter = '';
  organizationFilter = '';
  reportTypeFilter = '';
  reportStatusFilter = '';
  descriptionFilter = '';

  filteredNameList: IWhistleBlowerReport[] = [];

  // Enums and Constants
  ReportStatus = ReportStatus;
  private readonly REPORT_NEW_THRESHOLD_HOURS = 24; // Mark reports as new if created within 24 hours

  // Track assignment status for each report
  reportAssignmentStatus: Map<string, { isAssigned: boolean; hasTask: boolean; assignedTo?: string }> = new Map();
  // Track viewed reports by user
  viewedReports: Set<string> = new Set();

  private routeSub?: Subscription;
 

  constructor(
    protected whistleBlowerReportService: WhistleBlowerReportService,
    protected activatedRoute: ActivatedRoute,
    public router: Router,
    protected dataUtils: DataUtils,
    protected modalService: NgbModal,
    private cdr: ChangeDetectorRef,
    private offcanvas: NgbOffcanvas,
    private assignTaskService: AssignTaskService
  ) { }
  trackById = (index: number, item: IWhistleBlowerReport): string | number => {
    return item?.id ?? index;
  };


  ngOnInit(): void {
    this.loadRejectedReports();
  }

  loadRejectedReports(): void {
    this.whistleBlowerReportService.getRejectedReports().subscribe(
      (res: HttpResponse<IWhistleBlowerReport[]>) => {
        this.whistleBlowerReports = res.body || []; // Handle the response body
        this.filteredNameList = [...this.whistleBlowerReports];

        // Check assignment status for each report
        if (this.whistleBlowerReports && this.whistleBlowerReports.length > 0) {
          this.whistleBlowerReports.forEach(report => {
            if (report.id) {
              this.checkAssignmentStatus(report.id);
            }
          });
        }
      },
      error => {
        console.error('Error loading rejected reports', error);
        // Handle error appropriately (e.g., show a message to the user)
      }
    );
  }
  load(): void {
    this.loadFromBackendWithRouteInformations().subscribe({
      next: (res: EntityArrayResponseType) => {
        this.onResponseSuccess(res);
        this.filterResults();
      },
    });
  }
  
  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    return this.dataUtils.openFile(base64String, contentType);
  }

  navigateToWithComponentValues(): void {
    this.handleNavigation(this.page, this.predicate, this.ascending);
  }

  navigateToPage(page = this.page): void {
    this.handleNavigation(page, this.predicate, this.ascending);
  }

  filterResults(): void {
    if (!this.whistleBlowerReports) return;
    this.filteredNameList = this.whistleBlowerReports.filter(
      report =>
        (!this.nameFilter || report.fullName?.toLowerCase().includes(this.nameFilter.toLowerCase())) &&
        (!this.genderFilter || report.genderType?.toLowerCase().includes(this.genderFilter.toLowerCase())) &&
        (!this.emailFilter || report.emailAdress?.toLowerCase().includes(this.emailFilter.toLowerCase())) &&
        (!this.phoneFilter || report.phone?.toString().includes(this.phoneFilter.toLowerCase())) &&
        (!this.organizationFilter || report.organization?.toLowerCase().includes(this.organizationFilter.toLowerCase())) &&
        (!this.reportTypeFilter || report.reportType?.toLowerCase().includes(this.reportTypeFilter.toLowerCase())) &&
        (!this.reportStatusFilter || report.reportStatus?.toLowerCase().includes(this.reportStatusFilter.toLowerCase())) &&
        (!this.descriptionFilter || report.description?.toLowerCase().includes(this.descriptionFilter.toLowerCase()))
    );
  }

  cancelSearch(): void {
    this.nameFilter = '';
    this.genderFilter = '';
    this.emailFilter = '';
    this.phoneFilter = '';
    this.organizationFilter = '';
    this.reportTypeFilter = '';
    this.reportStatusFilter = '';
    this.descriptionFilter = '';

    this.filterResults();
  }

  back(): void{
    window.history.back();
  }

  onAssignButtonClick(whistleBlowerReport: IWhistleBlowerReport): void {
    this.whistleBlowerReportService.setSelectedReport(whistleBlowerReport);
    this.router.navigate(['/whistle-blower-report', whistleBlowerReport.id, 'assign'], {
      state: { whistleBlowerReport },
    });
  }

  openQuickView(report: IWhistleBlowerReport): void {
    const ref = this.offcanvas.open(this.quickViewTpl, { position: 'end', scroll: true });
    this.selectedReport = report;
    // Mark report as viewed
    if (report.id) {
      this.viewedReports.add(report.id);
    }
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { open: report.id },
      queryParamsHandling: 'merge',
    });
    ref.closed.subscribe(() => this.clearQuickView());
    ref.dismissed.subscribe(() => this.clearQuickView());
  }

  clearQuickView(): void {
    this.selectedReport = undefined;
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { open: null },
      queryParamsHandling: 'merge',
    });
  }

  createTaskFromReport(report: IWhistleBlowerReport | undefined): void {
    if (!report?.id) {
      console.warn('Cannot create task: Report or ID is missing');
      return;
    }
    // Set selected report and navigate to the Task create form
    this.clearQuickView();
    this.whistleBlowerReportService.setSelectedReport(report);
    this.router.navigate(['/task', 'new'], {
      queryParams: { whistleBlowerReportId: report.id, assign: true },
    });
  }

  rejectWhistleBlower(whistleBlowerReport: IWhistleBlowerReport): void {
    const modalRef = this.modalService
      .open(WhistleBlowerReportRejectDialogComponent,
        {
          size: 'lg', backdrop: 'static'
        });
    modalRef.componentInstance.whistleBlowerReport = whistleBlowerReport;
    modalRef.closed
      .pipe(
        filter(reason => reason === ITEM_REJECTED_EVENT),
        switchMap(() => this.loadFromBackendWithRouteInformations())
      )
      .subscribe({
        next: (res: EntityArrayResponseType) => {
          this.onResponseSuccess(res);
        },
      });
  }

  requestAdditionalInfo(report: IWhistleBlowerReport): void {
    const requestMessage = prompt("Enter the additional information request for the customer:");
    if (requestMessage) {
      const updatedReport = {
        ...report,
        additionalInfoRequired: true,
        additionalInfo: requestMessage,
      };

      this.whistleBlowerReportService.update(updatedReport).subscribe(
        () => {
          // eslint-disable-next-line no-console
          console.log(`Additional info requested for report ID: ${report.id}`);
        },
        (error: any) => {
          console.error(`Error updating report:`, error);
        }
      );
    }
  }

  /**
   * Check if a report has been assigned or has tasks created
   * @param reportId The ID of the whistleblower report
   */
  private checkAssignmentStatus(reportId: string): void {
    // Check if assignment exists for this report
    this.assignTaskService.query({ 'whistleBlowerReportId.equals': reportId }).subscribe({
      next: (response: { body: IAssignTask[] | null }) => {
        const assignments = response.body || [];
        if (assignments.length > 0) {
          const assignment = assignments[0];
          this.reportAssignmentStatus.set(reportId, {
            isAssigned: true,
            hasTask: !!assignment.task,
            assignedTo: assignment.director?.directorName || assignment.manager?.managerialName || 'Unknown'
          });
        } else {
          this.reportAssignmentStatus.set(reportId, {
            isAssigned: false,
            hasTask: false
          });
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error checking assignment status for report', reportId, err);
        this.reportAssignmentStatus.set(reportId, {
          isAssigned: false,
          hasTask: false
        });
      }
    });
  }

  /**
   * Determine if the assign button should be shown (enabled/disabled)
   * Also returns reason why disabled
   */
  getAssignButtonState(report: IWhistleBlowerReport): { enabled: boolean; reason?: string } {
    if (!report.id) {
      return { enabled: false, reason: 'Invalid report ID' };
    }

    // Check if report is rejected
    if (report.reportStatus === 'REJECTED' || report.status === 'REJECTED') {
      return { enabled: false, reason: 'Report has been rejected' };
    }

    // Check if report is already assigned
    const assignmentStatus = this.reportAssignmentStatus.get(report.id);
    if (assignmentStatus?.isAssigned) {
      return { enabled: false, reason: `Already assigned to ${assignmentStatus.assignedTo}` };
    }

    return { enabled: true };
  }

  /**
   * Determine if the reject button should be shown (enabled/disabled)
   */
  getRejectButtonState(report: IWhistleBlowerReport): { enabled: boolean; reason?: string } {
    if (!report.id) {
      return { enabled: false, reason: 'Invalid report ID' };
    }

    // Can't reject if already assigned
    const assignmentStatus = this.reportAssignmentStatus.get(report.id);
    if (assignmentStatus?.isAssigned) {
      return { enabled: false, reason: 'Cannot reject an already assigned report' };
    }

    // Can't reject if already rejected
    if (report.reportStatus === 'REJECTED' || report.status === 'REJECTED') {
      return { enabled: false, reason: 'Report is already rejected' };
    }

    return { enabled: true };
  }

  /**
   * Check if a report is newly created and hasn't been viewed
   */
  isNewReport(report: IWhistleBlowerReport): boolean {
    if (!report.id || !report.date) {
      return false;
    }

    // Already viewed
    if (this.viewedReports.has(report.id)) {
      return false;
    }

    // Check if created within threshold
    const createdDate = new Date(report.date);
    const now = new Date();
    const hoursDiff = (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60);

    return hoursDiff <= this.REPORT_NEW_THRESHOLD_HOURS;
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
    this.whistleBlowerReports = dataFromBody;
  }

  protected fillComponentAttributesFromResponseBody(data: IWhistleBlowerReport[] | null): IWhistleBlowerReport[] {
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
    return this.whistleBlowerReportService.query(queryObject).pipe(tap(() => (this.isLoading = false)));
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
