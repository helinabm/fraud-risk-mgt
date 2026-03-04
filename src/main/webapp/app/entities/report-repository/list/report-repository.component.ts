import { Component, OnInit } from '@angular/core';
import { HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Data, ParamMap, Router } from '@angular/router';
import { combineLatest, filter, Observable, switchMap, tap } from 'rxjs';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { ITEMS_PER_PAGE, PAGE_HEADER, TOTAL_COUNT_RESPONSE_HEADER } from 'app/config/pagination.constants';
import { ASC, DESC, SORT, ITEM_DELETED_EVENT, DEFAULT_SORT_DATA } from 'app/config/navigation.constants';
import { DataUtils } from 'app/core/util/data-util.service';
import { IReportRepository } from '../report-repository.model';
import { EntityArrayResponseType, ReportRepositoryService } from '../service/report-repository.service';
import { ReportRepositoryDeleteDialogComponent } from '../delete/report-repository-delete-dialog.component';

@Component({
    selector: 'jhi-report-repository',
    templateUrl: './report-repository.component.html',
})
export class ReportRepositoryComponent implements OnInit {
    reportRepository?: IReportRepository[];
    isLoading = false;
  
    predicate = 'id';
    ascending = true;
  
    itemsPerPage = ITEMS_PER_PAGE;
    totalItems = 0;
    page = 1;
  
    constructor(
      protected reportRepositoryService: ReportRepositoryService,
      protected activatedRoute: ActivatedRoute,
      public router: Router,
      protected dataUtils: DataUtils,
      protected modalService: NgbModal
    ) {}
  
    trackId = (_index: number, item: IReportRepository): string => this.reportRepositoryService.getReportRepositoryIdentifier(item);
  
    ngOnInit(): void {
        this.load();
    }
    byteSize(base64String: string): string {
        return this.dataUtils.byteSize(base64String);
      }
    
      openFile(base64String: string, contentType: string | null | undefined): void {
        return this.dataUtils.openFile(base64String, contentType);
      }
    
      delete(reportRepository: IReportRepository): void {
        const modalRef = this.modalService.open(ReportRepositoryDeleteDialogComponent, { size: 'lg', backdrop: 'static' });
        modalRef.componentInstance.reportRepository = reportRepository;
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
exportRepositories(): void {
  if (!this.reportRepository || this.reportRepository.length === 0) {
    alert('No data to export.');
    return;
  }
  // Define the columns to export (excluding attachments)
  const columns = ['reportRepositoryName', 'description'];
  const csvRows = [
    columns.join(','), // header
    ...this.reportRepository.map(repo =>
      // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
      columns.map(col => `"${(repo as any)[col] ?? ''}"`).join(',')
    ),
  ];
  const csvContent = csvRows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'report-repositories.csv';
  a.click();
  window.URL.revokeObjectURL(url);
}

importRepositories(event: Event): void {
  const input = event.target as HTMLInputElement;
  if (!input.files || input.files.length === 0) { return; }
  const file = input.files[0];
  const reader = new FileReader();

  reader.onload = () => {
    try {
      const text = reader.result as string;
      const [headerLine, ...lines] = text.split(/\r?\n/).filter(l => l.trim().length > 0);
      const headers = headerLine.split(',').map(h => h.replace(/"/g, '').trim());

      const parseCSVLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"' && line[i + 1] === '"') {
            current += '"';
            i++;
          } else if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }

        result.push(current.trim());
        return result;
      };

      const imported = lines.map((line, idx) => {
        const values = parseCSVLine(line);
        if (values.length !== headers.length) {
          console.warn(`Skipping row ${idx + 2}: Column count mismatch.`);
          return null;
        }
        const obj: any = {};
        headers.forEach((h, i) => obj[h] = values[i]);
        // eslint-disable-next-line @typescript-eslint/no-unsafe-return
        return obj;
      }).filter((obj): obj is any => obj !== null);

      if (imported.length === 0) {
        alert('No valid data rows found in the CSV.');
        return;
      }

      this.reportRepositoryService.import(imported).subscribe({
        next: () => {
          this.load();
          alert('Import successful!');
        },
        error: () => alert('Import failed!')
      });

    } catch (e) {
      console.error(e);
      alert('Invalid CSV format.');
    }
  
    input.value = ''; // Clear the input value to allow re-uploading the same file
  };

  reader.readAsText(file);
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
        this.reportRepository = dataFromBody;
      }
    
      protected fillComponentAttributesFromResponseBody(data: IReportRepository[] | null): IReportRepository[] {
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
        return this.reportRepositoryService.query(queryObject).pipe(tap(() => (this.isLoading = false)));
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