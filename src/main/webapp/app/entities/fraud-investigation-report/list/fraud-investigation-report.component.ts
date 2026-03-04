/* eslint-disable @typescript-eslint/member-ordering */
import { Component, OnInit, ViewChild } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Data, ParamMap, Router } from '@angular/router';
import { combineLatest, filter, Observable, switchMap, tap } from 'rxjs';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { IFraudInvestigationReport } from '../fraud-investigation-report.model';

import { ITEMS_PER_PAGE, PAGE_HEADER, TOTAL_COUNT_RESPONSE_HEADER } from 'app/config/pagination.constants';
import { ASC, DESC, SORT, ITEM_DELETED_EVENT, DEFAULT_SORT_DATA, ITEM_SUBMITTED_EVENT, ITEM_APPROVED_EVENT } from 'app/config/navigation.constants';
import { EntityArrayResponseType, FraudInvestigationReportService } from '../service/fraud-investigation-report.service';
import { FraudInvestigationReportDeleteDialogComponent } from '../delete/fraud-investigation-report-delete-dialog.component';
import { DataUtils } from 'app/core/util/data-util.service';
import { AlertService } from 'app/core/util/alert.service';
import { FraudInvestigationReportSubmitDialogComponent } from '../submit/fraud-investigation-report-submit-dialog.component';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FraudInvestigationReportApprovedDialogComponent } from '../approved/fraud-investigation-report-approved-dialog.component';
import { EmployeeService } from 'app/entities/employee/service/employee.service';

@Component({
  selector: 'jhi-fraud-investigation-report',
  templateUrl: './fraud-investigation-report.component.html',
})
export class FraudInvestigationReportComponent implements OnInit {
  @ViewChild('commentModal') commentModal: any;
  fraudInvestigationReports?: IFraudInvestigationReport[];
  isLoading = false;

  predicate = 'id';
  ascending = true;

  itemsPerPage = ITEMS_PER_PAGE;
  totalItems = 0;
  page = 1;
  reports: IFraudInvestigationReport[] | undefined;
  report?: IFraudInvestigationReport;
  employeesMap: { [id: string]: string } = {};
  viewMode: 'all' | 'submittedToMe' = 'all';

  constructor(
    protected fraudInvestigationReportService: FraudInvestigationReportService,
    protected activatedRoute: ActivatedRoute,
    public router: Router,
    protected dataUtils: DataUtils,
    protected modalService: NgbModal,
    private alertService: AlertService,
    private sanitizer: DomSanitizer,
    private employeeService: EmployeeService
  ) {}

  trackId = (_index: number, item: IFraudInvestigationReport): string =>
    this.fraudInvestigationReportService.getFraudInvestigationReportIdentifier(item);
  ngOnInit(): void {
    this.load();
    this.employeeService.query().subscribe(res => {
      (res.body ?? []).forEach(emp => {
        this.employeesMap[emp.id] = emp.name!;
      });
    });
  }

  getEmployeeNameById(id: string): string {
    return this.employeesMap[id] || id;
  }

  stripHtml(html: string | null | undefined): string {
    return html ? html.replace(/<[^>]+>/g, '') : ''; // Removes HTML tags or returns empty string
  }
  stripHtml1(html: any): string {
    const htmlContent = typeof html === 'object' && html?.text ? html.text : html;

    if (typeof htmlContent !== 'string') return '';

    const div = document.createElement('div');
    div.innerHTML = htmlContent;
    return div.textContent || div.innerText || '';
  }

  getSafeHtml(content: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(content);
  }

  getStrippedAndSlicedContent(content: string, start: number, end: number): SafeHtml {
    const strippedContent = this.stripHtml(content);
    const slicedContent = strippedContent.slice(start, end);
    return this.getSafeHtml(slicedContent);
  }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }
  openCommentModal(): void {
    this.modalService.open(this.commentModal);
  }
  openFile(base64String: string, contentType: string | null | undefined): void {
    return this.dataUtils.openFile(base64String, contentType);
  }

  delete(fraudInvestigationReport: IFraudInvestigationReport): void {
    const modalRef = this.modalService.open(FraudInvestigationReportDeleteDialogComponent, { size: 'lg', backdrop: 'static' });
    modalRef.componentInstance.fraudInvestigationReport = fraudInvestigationReport;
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

  loadSubmittedToMe(): void {
    this.isLoading = true;
    this.viewMode = 'submittedToMe';
    this.fraudInvestigationReportService.getSubmittedToMe().subscribe({
      next: res => {
        this.fraudInvestigationReports = res.body ?? [];
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }

  showAll(): void {
    this.viewMode = 'all';
    this.load();
  }

  navigateToWithComponentValues(): void {
    this.handleNavigation(this.page, this.predicate, this.ascending);
  }

  navigateToPage(page = this.page): void {
    this.handleNavigation(page, this.predicate, this.ascending);
  }

  submitReport(fraudInvestigationReport: IFraudInvestigationReport): void {
    const modalRef = this.modalService.open(FraudInvestigationReportSubmitDialogComponent, { size: 'lg', backdrop: 'static' });
    modalRef.componentInstance.fraudInvestigationReport = fraudInvestigationReport;

    modalRef.closed
      .pipe(
        filter(reason => reason === ITEM_SUBMITTED_EVENT))
      .subscribe(() => {
        this.fraudInvestigationReports = this.fraudInvestigationReports?.filter(
          report => report.id !== fraudInvestigationReport.id
        );
      });
  }

  approvedReport(fraudInvestigationReport: IFraudInvestigationReport): void {
    const modalRef = this.modalService.open(FraudInvestigationReportApprovedDialogComponent, { size: 'lg', backdrop: 'static' });
    modalRef.componentInstance.fraudInvestigationReport = fraudInvestigationReport;

    modalRef.closed
      .pipe(
        filter(reason => reason === ITEM_APPROVED_EVENT),
        switchMap(() => this.loadFromBackendWithRouteInformations())
      )
      .subscribe(() => {
        // Remove the approved item from the list
        this.fraudInvestigationReports = this.fraudInvestigationReports?.filter(
          report => report.id !== fraudInvestigationReport.id
        );
      });
  }

  advanceStage(fraudInvestigationReport: IFraudInvestigationReport): void {
    this.fraudInvestigationReportService
      .confirm('Are you sure you want to advance this report to the next approver?')
      .subscribe(confirmed => {
        if (!confirmed) {
          return;
        }
        this.fraudInvestigationReportService.advanceReport(fraudInvestigationReport.id).subscribe({
          next: () => {
            this.alertService.addAlert({ type: 'success', message: 'Report advanced successfully' });
            this.loadFromBackendWithRouteInformations().subscribe(res => this.onResponseSuccess(res));
          },
          error: () => {
            this.alertService.addAlert({ type: 'danger', message: 'Failed to advance report' });
          },
        });
      });
  }

  reassignReport(fraudInvestigationReport: IFraudInvestigationReport): void {
    const newApprover = window.prompt('Enter the login of the user to reassign this report to:');
    if (!newApprover) {
      return;
    }
    this.fraudInvestigationReportService.reassignReport(fraudInvestigationReport.id, newApprover).subscribe({
      next: () => {
        this.alertService.addAlert({ type: 'success', message: 'Report reassigned successfully' });
        this.loadFromBackendWithRouteInformations().subscribe(res => this.onResponseSuccess(res));
      },
      error: () => {
        this.alertService.addAlert({ type: 'danger', message: 'Failed to reassign report' });
      },
    });
  }

  loadAllReports(): void {
    this.fraudInvestigationReportService.query().subscribe(res => {
      this.fraudInvestigationReports = res.body ?? [];
    });
  }

  // Add this helper method to handle navigation
  private navigateBackToList(): void {
    this.router.navigate(['/fraud-investigation-report']); // Replace with the appropriate route
  }

  loadSubmittedReports(): void {
    this.isLoading = true;
    this.fraudInvestigationReportService.query().subscribe({
      next: (res: EntityArrayResponseType) => {
        this.reports = res.body?.filter(report => report.whistleBlowerReport?.status === 'SUBMITTED') ?? [];
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      },
    });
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

    // safe default
    const defaultSort = data[DEFAULT_SORT_DATA] ?? 'id,asc';
    const sort = (params.get(SORT) ?? defaultSort).split(',');

    this.predicate = sort[0];
    this.ascending = sort[1] === ASC;
  }

  protected onResponseSuccess(response: EntityArrayResponseType): void {
    this.fillComponentAttributesFromResponseHeader(response.headers);
    const dataFromBody = this.fillComponentAttributesFromResponseBody(response.body);
    this.fraudInvestigationReports = dataFromBody;
  }

  protected fillComponentAttributesFromResponseBody(data: IFraudInvestigationReport[] | null): IFraudInvestigationReport[] {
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
      eagerload: true,
      sort: this.getSortQueryParam(predicate, ascending),
    };
    return this.fraudInvestigationReportService.query(queryObject).pipe(tap(() => (this.isLoading = false)));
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

  getApprovalStageLabel(report: IFraudInvestigationReport): string {
    if (!report.approvalStage) {
      return 'Not started';
    }
    switch (report.approvalStage) {
      case 'MANAGER_REVIEW':
        return 'Manager review';
      case 'DIRECTOR_REVIEW':
        return 'Director review';
      case 'VP_REVIEW':
        return 'VP review';
      case 'PRESIDENT_REVIEW':
        return 'President review';
      case 'COMPLETED':
        return 'Completed';
      default:
        return report.approvalStage;
    }
  }

  getApprovalProgress(report: IFraudInvestigationReport): number {
    switch (report.approvalStage) {
      case 'MANAGER_REVIEW':
        return 25;
      case 'DIRECTOR_REVIEW':
        return 50;
      case 'VP_REVIEW':
        return 75;
      case 'PRESIDENT_REVIEW':
      case 'COMPLETED':
        return 100;
      default:
        return 0;
    }
  }
}
