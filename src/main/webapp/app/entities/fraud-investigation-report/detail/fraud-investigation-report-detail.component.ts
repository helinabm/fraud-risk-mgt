import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IFraudInvestigationReport } from '../fraud-investigation-report.model';
import { DataUtils } from 'app/core/util/data-util.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'jhi-fraud-investigation-report-detail',
  templateUrl: './fraud-investigation-report-detail.component.html',
  styleUrls: ['./fraud-investigation-report-detail.component.scss']
})

export class FraudInvestigationReportDetailComponent implements OnInit {
  fraudInvestigationReport: IFraudInvestigationReport | null = null;
  selectedFile: File | null = null;
  versions: any[] = [];

  @ViewChild('reportContent', { static: false }) reportContent!: ElementRef<any>;

  constructor(protected dataUtils: DataUtils, protected activatedRoute: ActivatedRoute, private http: HttpClient) {}

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ fraudInvestigationReport }) => {
      this.fraudInvestigationReport = fraudInvestigationReport;
      const id = this.fraudInvestigationReport?.id;
      if (id) {
        this.http.get<any[]>(`/api/fraud-investigation-reports/${id}/versions`).subscribe(vs => {
          this.versions = vs || [];
        });
      }
    });
  }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  getProperty(obj: any, property: string): any {
    return obj[property];
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    this.dataUtils.openFile(base64String, contentType);
  }

  previousState(): void {
    window.history.back();
  }

  generatePdf(): void {
    const id = this.fraudInvestigationReport?.id;
    if (!id) { return; }
    const ts = Date.now();
    this.http.get(`/api/fraud-investigation-reports/${id}/pdf?ts=${ts}`, { responseType: 'blob' }).subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fraud-investigation-report-${id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    });
  }

  generateDocx(): void {
    const id = this.fraudInvestigationReport?.id;
    if (!id) { return; }
    const ts = Date.now();
    this.http.get(`/api/fraud-investigation-reports/${id}/docx?ts=${ts}`, { responseType: 'blob' }).subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fraud-investigation-report-${id}.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      this.selectedFile = input.files[0];
    }
  }

  uploadVersion(): void {
    const id = this.fraudInvestigationReport?.id;
    if (!id || !this.selectedFile) { return; }
    const fd = new FormData();
    fd.append('file', this.selectedFile, this.selectedFile.name);
    this.http.post(`/api/fraud-investigation-reports/${id}/version`, fd).subscribe({
      next: (res: any) => {
        alert('Version uploaded: v' + res.versionNumber + ' — ' + (res.comments?.length || 0) + ' comments');
        // reload detail (simple refresh)
        window.location.reload();
      },
      error: () => {
        alert('Failed to upload version');
      }
    });
  }
}
